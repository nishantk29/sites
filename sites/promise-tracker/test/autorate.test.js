import { beforeAll, describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fetchText, fillTemplate } from '../src/adapters/http.js';
import nycgovPage, { parseOrderPage } from '../src/adapters/metric-nycgov-page.js';
import socrata, { parseUpdated, parseValue, queryUrl } from '../src/adapters/metric-socrata.js';
import checkbook, { buildRequest, parseResponse } from '../src/adapters/metric-checkbook.js';
import { parseBill } from '../src/adapters/metric-congress-bill.js';
import { DISABLED } from '../src/adapters/metric-disabled.js';
import { EVIDENCE_HOSTS, metricSources } from '../src/adapters/metric-index.js';
import { criteriaErrors, scoreItem } from '../src/autorate-score.js';
import { AUTORATE_CRON, AUTORATE_FLAG, AUTORATE_RUN_KEY, autorateKey, decide, runAutoRate } from '../src/autorate.js';
import { OVERLAY_FLAG, overlayKey } from '../src/overlays.js';
import { createApp } from '../src/app.js';
import { politicians } from '../src/generated/registry.js';
import { DATA_DIR, validatePolitician } from '../scripts/validate.mjs';
import { FakeKV, ROOT, accessEnv, accessHeaders, fixture, fixtureJson, makeTestAccessKey, signAccessJwt } from './helpers.js';

const TODAY = '2026-12-09';
const NOW = new Date(`${TODAY}T11:30:00Z`);
const noSleep = async () => {};
const ctx = (fetch, env = {}) => ({ fetch, env, cache: new Map(), sleep: noSleep, today: TODAY });
const respond = (body, status = 200, url) => {
  const r = new Response(body, { status });
  if (url) Object.defineProperty(r, 'url', { value: url });
  return r;
};

const EXISTS = {
  metric: 'order-exists',
  source: 'nycgov-page',
  kind: 'exists',
  params: { phrase: 'Executive Order 03' },
  evidenceUrl: 'https://www.nyc.gov/mayors-office/news/2026/01/executive-order-03',
  cadence: 'yearly',
};
const THRESHOLD = {
  metric: 'units-financed',
  source: 'nyc-open-data',
  kind: 'threshold',
  params: { dataset: 'abcd-1234', select: 'sum(units) as value' },
  threshold: 1000,
  comparator: 'gte',
  evidenceUrl: 'https://data.cityofnewyork.us/d/{dataset}',
  cadence: 'monthly',
};

describe('auto-rating: fetch wrapper', () => {
  it('retries a 503, then succeeds, and caches the answer', async () => {
    const calls = [];
    const fetch = async (url) => { calls.push(url); return calls.length === 1 ? respond('busy', 503) : respond('ok'); };
    const cache = new Map();
    const first = await fetchText(fetch, 'https://data.ny.gov/x', { sleep: noSleep, cache });
    const second = await fetchText(fetch, 'https://data.ny.gov/x', { sleep: noSleep, cache });
    expect(first.text).toBe('ok');
    expect(second).toBe(first);
    expect(calls).toHaveLength(2);
  });

  it('gives up after the last retry and fails at once on other errors', async () => {
    let n = 0;
    const busy = async () => { n++; return respond('busy', 503); };
    await expect(fetchText(busy, 'https://data.ny.gov/x', { sleep: noSleep, retries: 2 })).rejects.toThrow(/HTTP 503 after 3 tries/);
    expect(n).toBe(3);
    n = 0;
    const missing = async () => { n++; return respond('no', 404); };
    await expect(fetchText(missing, 'https://data.ny.gov/x', { sleep: noSleep })).rejects.toThrow('HTTP 404');
    expect(n).toBe(1);
  });

  it('fills placeholders and leaves unknown ones for validation to catch', () => {
    expect(fillTemplate('https://data.cityofnewyork.us/d/{dataset}', { dataset: 'abcd-1234' })).toBe('https://data.cityofnewyork.us/d/abcd-1234');
    expect(fillTemplate('https://x.test/{missing}', {})).toBe('https://x.test/{missing}');
  });
});

describe('auto-rating: source parsers', () => {
  it('nyc.gov page: finds the order title in visible text, not in scripts', () => {
    const html = fixture('autorate/eo-page.html');
    expect(parseOrderPage(html, 'Executive Order 03').exists).toBe(true);
    expect(parseOrderPage(html, 'Executive Order 99').exists).toBe(false);
    expect(parseOrderPage(html, '').exists).toBe(false);
  });

  it('nyc.gov page: refuses other hosts and treats a redirect off nyc.gov as ambiguous', async () => {
    const off = await nycgovPage({ ...EXISTS, evidenceUrl: 'https://example.com/eo' }, ctx(async () => respond('x')));
    expect(off.ok).toBe(false);
    const moved = await nycgovPage(EXISTS, ctx(async () => respond('x', 200, 'https://example.com/landing')));
    expect(moved.ambiguous).toBe(true);
    const found = await nycgovPage(EXISTS, ctx(async () => respond(fixture('autorate/eo-page.html'))));
    expect(found).toMatchObject({ ok: true, exists: true, sourceUpdated: TODAY });
  });

  it('Socrata: one numeric row or ambiguous; update date from rowsUpdatedAt', () => {
    expect(parseValue(fixtureJson('autorate/socrata-rows.json'))).toEqual({ value: 1250 });
    expect(parseValue([]).ambiguous).toBe(true);
    expect(parseValue([{ value: 1 }, { value: 2 }]).ambiguous).toBe(true);
    expect(parseValue([{ value: 'n/a' }]).ambiguous).toBe(true);
    expect(parseUpdated(fixtureJson('autorate/socrata-meta.json'))).toBe('2025-12-01');
    expect(parseUpdated({})).toBeNull();
    expect(queryUrl('data.cityofnewyork.us', { dataset: 'abcd-1234', select: 'count(*) as value' }))
      .toBe('https://data.cityofnewyork.us/resource/abcd-1234.json?%24select=count%28*%29+as+value');
  });

  it('Socrata: sends the app token from env and checks the dataset id', async () => {
    const seen = [];
    const fetch = async (url, init) => {
      seen.push({ url, token: init.headers['x-app-token'] });
      return respond(url.includes('/api/views/') ? fixture('autorate/socrata-meta.json') : fixture('autorate/socrata-rows.json'));
    };
    const obs = await socrata(THRESHOLD, ctx(fetch, { SOCRATA_APP_TOKEN: 'tok' }));
    expect(obs).toMatchObject({ ok: true, value: 1250, sourceUpdated: '2025-12-01', evidenceUrl: 'https://data.cityofnewyork.us/d/abcd-1234' });
    expect(seen.every((s) => s.token === 'tok')).toBe(true);
    const bad = await socrata({ ...THRESHOLD, params: { ...THRESHOLD.params, dataset: '../x' } }, ctx(fetch));
    expect(bad.ok).toBe(false);
  });

  it('Checkbook: escapes the request and sums the answer', () => {
    const body = buildRequest({ typeOfData: 'Spending', criteria: { agency_code: '<806>', 'bad name': 'x' }, column: 'check_amount' });
    expect(body).toContain('<value>&lt;806&gt;</value>');
    expect(body).not.toContain('bad name');
    expect(parseResponse(fixture('autorate/checkbook-response.xml'), 'check_amount')).toEqual({ value: 1250, records: 2 });
    expect(parseResponse(fixture('autorate/checkbook-response.xml').replace('<record_count>2', '<record_count>5'), 'check_amount').ambiguous).toBe(true);
    expect(parseResponse('<response><status><result>failure</result></status></response>', 'check_amount').ambiguous).toBe(true);
  });

  it('Checkbook: the adapter posts XML and reports the value as of the check', async () => {
    const obs = await checkbook({ ...THRESHOLD, source: 'checkbook-nyc', params: { typeOfData: 'Spending', column: 'check_amount' }, evidenceUrl: 'https://www.checkbooknyc.com/spending_landing' },
      ctx(async (url, init) => (init.method === 'POST' ? respond(fixture('autorate/checkbook-response.xml')) : respond('no', 405))));
    expect(obs).toMatchObject({ ok: true, value: 1250, sourceUpdated: TODAY });
  });

  it('Congress.gov: a bill is law only when it lists laws', () => {
    const bill = fixtureJson('congress/bill-detail.json');
    const open = parseBill(bill);
    expect(open.exists).toBe(false);
    expect(open.sourceUpdated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const law = parseBill({ bill: { ...bill.bill, laws: [{ type: 'Public Law', number: '119-1' }], updateDate: '2025-07-04T12:00:00Z' } });
    expect(law).toMatchObject({ exists: true, sourceUpdated: '2025-07-04' });
    expect(parseBill({}).ambiguous).toBe(true);
  });

  it('sources that cannot be used yet are switched off with a reason', async () => {
    for (const name of Object.keys(DISABLED)) {
      const obs = await metricSources[name]({ source: name }, ctx(async () => { throw new Error('must not fetch'); }));
      expect(obs).toMatchObject({ ok: false, skipped: true });
      expect(obs.reason).toMatch(/turned off/);
    }
  });
});

describe('auto-rating: scorer', () => {
  it('an order found on the record is kept, high confidence, eligible to publish', () => {
    const s = scoreItem({ criteria: EXISTS, observation: { ok: true, exists: true, sourceUpdated: TODAY, evidenceUrl: EXISTS.evidenceUrl }, today: TODAY });
    expect(s).toMatchObject({ rated: true, proposedStatus: 'kept', confidenceLabel: 'high', autoPublishEligible: true });
  });

  it('not found yet leaves the item unrated; after the deadline it suggests broken for a person to check', () => {
    const obs = { ok: true, exists: false, sourceUpdated: TODAY };
    expect(scoreItem({ criteria: EXISTS, observation: obs, today: TODAY }).rated).toBe(false);
    const late = scoreItem({ criteria: { ...EXISTS, deadline: '2026-06-30' }, observation: obs, today: TODAY });
    expect(late).toMatchObject({ proposedStatus: 'broken', confidenceLabel: 'low', needsHuman: true, autoPublishEligible: false });
  });

  it('missing, failed, ambiguous, stale or future-dated data stays unrated', () => {
    const cases = [
      undefined,
      { ok: false, reason: 'HTTP 503 after 3 tries' },
      { ok: true, ambiguous: true, reason: 'expected 1 row, got 3' },
      { ok: true, value: 2000, sourceUpdated: '2026-01-02' },
      { ok: true, value: 2000 },
      { ok: true, value: 2000, sourceUpdated: '2027-01-01' },
      { ok: true, value: NaN, sourceUpdated: TODAY },
    ];
    for (const observation of cases) expect(scoreItem({ criteria: THRESHOLD, observation, today: TODAY }).rated).toBe(false);
    expect(scoreItem({ criteria: THRESHOLD, observation: cases[3], today: TODAY }).reason).toMatch(/^stale/);
  });

  it('thresholds: met is kept but needs a person; partway is working on it', () => {
    const met = scoreItem({ criteria: THRESHOLD, observation: { ok: true, value: 1250, sourceUpdated: '2026-12-01' }, today: TODAY });
    expect(met).toMatchObject({ proposedStatus: 'kept', confidenceLabel: 'medium', needsHuman: true, autoPublishEligible: false });
    const part = scoreItem({ criteria: { ...THRESHOLD, baseline: 200 }, observation: { ok: true, value: 600, sourceUpdated: '2026-12-01' }, today: TODAY });
    expect(part).toMatchObject({ proposedStatus: 'in_progress', needsHuman: true });
    expect(part.rationale).toContain('50% of the way');
    const flat = scoreItem({ criteria: { ...THRESHOLD, baseline: 600 }, observation: { ok: true, value: 600, sourceUpdated: '2026-12-01' }, today: TODAY });
    expect(flat.rated).toBe(false);
    const down = scoreItem({ criteria: { ...THRESHOLD, threshold: 50, comparator: 'lte', baseline: 100 }, observation: { ok: true, value: 40, sourceUpdated: '2026-12-01' }, today: TODAY });
    expect(down.proposedStatus).toBe('kept');
  });

  it('criteria checks catch a wrong kind, missing params, open placeholders and a bad baseline', () => {
    expect(criteriaErrors(EXISTS)).toEqual([]);
    expect(criteriaErrors(THRESHOLD)).toEqual([]);
    expect(criteriaErrors({ ...EXISTS, kind: 'threshold', threshold: 1, comparator: 'gte' }).join()).toMatch(/supports kind/);
    expect(criteriaErrors({ ...EXISTS, params: {} }).join()).toMatch(/params.phrase/);
    expect(criteriaErrors({ ...THRESHOLD, evidenceUrl: 'https://data.cityofnewyork.us/d/{other}' }).join()).toMatch(/placeholder/);
    expect(criteriaErrors({ ...THRESHOLD, baseline: 2000 }).join()).toMatch(/baseline/);
    expect(criteriaErrors({ ...EXISTS, deadline: '2026-02-31' }).join()).toMatch(/deadline/);
  });
});

describe('auto-rating: criteria in the data', () => {
  const files = readdirSync(DATA_DIR).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(DATA_DIR, f), 'utf8')));
  const without = (obj, k) => Object.fromEntries(Object.entries(obj).filter(([key]) => key !== k));

  it('every data file stays valid against the schema', () => {
    for (const p of files) expect(validatePolitician(p, `${p.id}.json`)).toEqual([]);
  });

  it('the schema refuses criteria with missing or contradictory fields', () => {
    const [p] = files.filter((x) => x.items.some((i) => i.criteria));
    const withCriteria = (criteria) => ({ ...p, items: p.items.map((i, n) => (n === 0 ? { ...i, criteria } : i)) });
    expect(validatePolitician(withCriteria(without(THRESHOLD, 'threshold')))).not.toEqual([]);
    expect(validatePolitician(withCriteria({ ...EXISTS, threshold: 3 }))).not.toEqual([]);
    expect(validatePolitician(withCriteria({ ...EXISTS, source: 'twitter' }))).not.toEqual([]);
    expect(validatePolitician(withCriteria({ ...EXISTS, extra: true }))).not.toEqual([]);
  });

  it('each criteria entry passes the scorer checks and cites one of the item\'s own official sources', () => {
    // Every entry costs one call to its source on every daily run, so each source
    // has its own budget. Congress.gov's shared DEMO_KEY allows about 30 calls an
    // hour and 50 a day; 25 leaves room for retries until CONGRESS_GOV_API_KEY is set.
    const BUDGET = { 'congress-gov-bill': 25 };
    const perSource = {};
    let count = 0;
    for (const p of files) {
      for (const item of p.items.filter((i) => i.criteria)) {
        count++;
        perSource[item.criteria.source] = (perSource[item.criteria.source] || 0) + 1;
        expect(criteriaErrors(item.criteria), item.id).toEqual([]);
        const url = fillTemplate(item.criteria.evidenceUrl, item.criteria.params);
        expect(EVIDENCE_HOSTS).toContain(new URL(url).hostname);
        expect(item.sources.map((s) => s.url), item.id).toContain(url);
      }
    }
    expect(count).toBeGreaterThan(0);
    for (const [source, n] of Object.entries(perSource)) expect(n, source).toBeLessThanOrEqual(BUDGET[source] ?? 10);
  });
});

const person = () => ({
  id: 'test-person',
  name: 'Test Person',
  termStart: '2026-01-01',
  termEnd: '2029-12-31',
  items: [
    { id: 'order-a', title: 'Order A', status: 'in_progress', criteria: EXISTS },
    { id: 'order-b', title: 'Order B', status: 'kept', criteria: { ...EXISTS, params: { phrase: 'Executive Order 04' } } },
    { id: 'units', title: 'Units', status: 'in_progress', criteria: THRESHOLD },
    { id: 'late', title: 'Late', status: 'in_progress', criteria: { ...EXISTS, params: { phrase: 'Executive Order 77' }, deadline: '2026-06-30' } },
    { id: 'plain', title: 'No criteria', status: 'not_started' },
  ],
});

const fakeSources = (calls = []) => ({
  'nycgov-page': async (c) => { calls.push(c.params.phrase); return { ok: true, exists: c.params.phrase !== 'Executive Order 77', sourceUpdated: TODAY, evidenceUrl: c.evidenceUrl }; },
  'nyc-open-data': async (c) => { calls.push(c.metric); return { ok: true, value: 1250, sourceUpdated: '2026-12-01', evidenceUrl: 'https://data.cityofnewyork.us/d/abcd-1234', numbers: { value: 1250 } }; },
});

describe('auto-rating: daily check', () => {
  it('publishes only a high-confidence order found on the record, and proposes the rest', async () => {
    const kv = new FakeKV();
    const log = await runAutoRate({ env: { QUEUE: kv }, politicians: [person()], sources: fakeSources(), now: NOW });
    expect(log).toMatchObject({ checked: 4, published: 1, proposed: 2 });
    const overlays = await kv.get(overlayKey('test-person'), 'json');
    expect(overlays).toHaveLength(1);
    expect(overlays[0]).toMatchObject({ itemId: 'order-a', status: 'kept', approvedBy: 'auto-rating', date: TODAY });
    expect([...kv.store.keys()].some((k) => k.startsWith('audit:'))).toBe(true);
    expect((await kv.get(autorateKey('test-person', 'order-a'), 'json')).state).toBe('published');
    expect(await kv.get(autorateKey('test-person', 'order-b'), 'json')).toBeNull();
    expect(await kv.get(autorateKey('test-person', 'units'), 'json')).toMatchObject({ state: 'proposed', proposedStatus: 'kept', needsHuman: true });
    expect(await kv.get(autorateKey('test-person', 'late'), 'json')).toMatchObject({ state: 'proposed', proposedStatus: 'broken' });
    expect(await kv.get(AUTORATE_RUN_KEY, 'json')).toMatchObject({ checked: 4 });
  });

  it('never publishes broken, whatever the confidence', () => {
    const item = { id: 'x', status: 'in_progress' };
    const score = { rated: true, proposedStatus: 'broken', confidence: 0.99, autoPublishEligible: true };
    expect(decide({ item, score, overlays: [], overlaysOff: false }).action).toBe('propose');
  });

  it('is idempotent: a second run on the same data writes only the run log', async () => {
    const kv = new FakeKV();
    await runAutoRate({ env: { QUEUE: kv }, politicians: [person()], sources: fakeSources(), now: NOW });
    const before = kv.writes.length;
    const again = await runAutoRate({ env: { QUEUE: kv }, politicians: [person()], sources: fakeSources(), now: new Date('2026-12-10T11:30:00Z') });
    expect(kv.writes.slice(before)).toEqual([AUTORATE_RUN_KEY]);
    expect(again.published).toBe(0);
    expect(await kv.get(overlayKey('test-person'), 'json')).toHaveLength(1);
  });

  it('a dismissed suggestion is not raised again while the data is the same', async () => {
    const kv = new FakeKV();
    await runAutoRate({ env: { QUEUE: kv }, politicians: [person()], sources: fakeSources(), now: NOW });
    const key = autorateKey('test-person', 'units');
    await kv.put(key, JSON.stringify({ ...(await kv.get(key, 'json')), state: 'dismissed' }));
    await runAutoRate({ env: { QUEUE: kv }, politicians: [person()], sources: fakeSources(), now: NOW });
    expect((await kv.get(key, 'json')).state).toBe('dismissed');
  });

  it('flag:autorate-off stops everything: no reads from sources, no writes', async () => {
    const kv = new FakeKV();
    await kv.put(AUTORATE_FLAG, '1');
    const calls = [];
    const log = await runAutoRate({ env: { QUEUE: kv }, politicians: [person()], sources: fakeSources(calls), now: NOW });
    expect(log.off).toBe(true);
    expect(calls).toEqual([]);
    expect(kv.writes).toEqual([AUTORATE_FLAG]);
  });

  it('flag:overlays-off keeps suggestions coming but publishes nothing', async () => {
    const kv = new FakeKV();
    await kv.put(OVERLAY_FLAG, '1');
    const log = await runAutoRate({ env: { QUEUE: kv }, politicians: [person()], sources: fakeSources(), now: NOW });
    expect(log.published).toBe(0);
    expect(await kv.get(overlayKey('test-person'), 'json')).toBeNull();
    expect((await kv.get(autorateKey('test-person', 'order-a'), 'json')).state).toBe('proposed');
  });

  it('never overrides a status a person approved: it flags a conflict instead', async () => {
    const kv = new FakeKV();
    await kv.put(overlayKey('test-person'), JSON.stringify([{ itemId: 'order-a', status: 'stalled', date: '2026-11-01', approvedAt: '2026-11-01T00:00:00Z', source: { url: 'https://www.nyc.gov/x' } }]));
    const log = await runAutoRate({ env: { QUEUE: kv }, politicians: [person()], sources: fakeSources(), now: NOW });
    expect(log.published).toBe(0);
    expect(log.conflicts).toBeGreaterThan(0);
    expect(await kv.get(overlayKey('test-person'), 'json')).toHaveLength(1);
    expect(await kv.get(autorateKey('test-person', 'order-a'), 'json')).toMatchObject({ state: 'proposed', conflict: true, currentStatus: 'stalled' });
  });

  it('a failing source leaves the item unrated and the run goes on', async () => {
    const kv = new FakeKV();
    const sources = { ...fakeSources(), 'nycgov-page': async () => { throw new Error('HTTP 503 after 3 tries'); } };
    const log = await runAutoRate({ env: { QUEUE: kv }, politicians: [person()], sources, now: NOW });
    expect(log.unrated).toBe(3);
    expect(log.items['test-person/order-a'].reason).toMatch(/source error/);
    expect(await kv.get(autorateKey('test-person', 'units'), 'json')).toMatchObject({ state: 'proposed' });
  });

  it('stops writing at the cap', async () => {
    const kv = new FakeKV();
    const log = await runAutoRate({ env: { QUEUE: kv }, politicians: [person()], sources: fakeSources(), now: NOW, maxWrites: 1 });
    expect(log.capped).toBe(true);
    expect(log.writes).toBe(1);
    expect(await kv.get(overlayKey('test-person'), 'json')).toBeNull();
  });

  it('the daily cron runs the check; the weekly cron still runs the job', async () => {
    expect(readFileSync(join(ROOT, 'wrangler.jsonc'), 'utf8')).toContain(`"${AUTORATE_CRON}"`);
    const app = createApp(politicians);
    const realFetch = globalThis.fetch;
    globalThis.fetch = async () => respond(fixture('autorate/eo-page.html'));
    const kv = new FakeKV();
    const waits = [];
    try {
      await app.scheduled({ cron: AUTORATE_CRON }, { QUEUE: kv }, { waitUntil: (p) => waits.push(p) });
      await Promise.all(waits);
    } finally {
      globalThis.fetch = realFetch;
    }
    const expected = politicians.reduce((n, p) => n + p.items.filter((i) => i.criteria).length, 0);
    expect((await kv.get(AUTORATE_RUN_KEY, 'json')).checked).toBe(expected);
    expect([...kv.store.keys()].some((k) => k.startsWith('cand:'))).toBe(false);
  });
});

describe('auto-rating: review queue', () => {
  let key;
  beforeAll(async () => { key = await makeTestAccessKey(); });
  const app = createApp(politicians);
  const req = (path, init = {}) => new Request(`https://promises.example${path}`, init);
  const pid = politicians.find((p) => p.items.some((i) => i.criteria)).id;
  const item = politicians.find((p) => p.id === pid).items.find((i) => i.criteria);
  const recKey = autorateKey(pid, item.id);

  async function withProposal(extra = {}) {
    const kv = new FakeKV();
    await kv.put(recKey, JSON.stringify({
      politicianId: pid, itemId: item.id, itemTitle: item.title, metric: 'order-exists', source: 'nycgov-page', kind: 'exists',
      evidenceTitle: item.criteria.params.phrase, currentStatus: 'in_progress', rated: true, proposedStatus: 'kept', confidence: 0.95,
      confidenceLabel: 'high', rationale: 'Found on the official record.', numbers: { phraseFound: 1 }, evidenceUrl: item.criteria.evidenceUrl,
      sourceUpdated: '2026-11-20', state: 'proposed', fingerprint: 'abc', createdAt: '2026-12-09T11:30:00Z', ...extra,
    }));
    return kv;
  }
  const post = async (kv, path, fields) => {
    const jwt = await signAccessJwt(key);
    return app.fetch(req(path, { method: 'POST', headers: accessHeaders(jwt), body: new URLSearchParams(fields) }), accessEnv({ QUEUE: kv, __testJwks: key.jwks }));
  };

  it('lists suggestions on /review and in /review.json', async () => {
    const kv = await withProposal();
    const jwt = await signAccessJwt(key);
    const page = await app.fetch(req('/review', { headers: accessHeaders(jwt) }), accessEnv({ QUEUE: kv, __testJwks: key.jwks }));
    const html = await page.text();
    expect(html).toContain('Auto-rating suggestions');
    expect(html).toContain('/review/autorate/approve');
    const json = await (await app.fetch(req('/review.json', { headers: accessHeaders(jwt) }), accessEnv({ QUEUE: kv, __testJwks: key.jwks }))).json();
    expect(json.autorate.proposals.map((p) => p.key)).toEqual([recKey]);
  });

  it('approving publishes an overlay with the stored evidence link and closes the suggestion', async () => {
    const kv = await withProposal();
    const res = await post(kv, '/review/autorate/approve', { key: recKey, status: 'kept', date: '2026-11-20', rationale: 'Signed and on the record.' });
    expect(res.status).toBe(303);
    const overlays = await kv.get(overlayKey(pid), 'json');
    expect(overlays.at(-1)).toMatchObject({ itemId: item.id, status: 'kept', date: '2026-11-20', approvedBy: 'review', source: { url: item.criteria.evidenceUrl } });
    expect((await kv.get(recKey, 'json')).state).toBe('approved');
    expect((await post(kv, '/review/autorate/approve', { key: recKey, status: 'kept', date: '2026-11-20', rationale: 'x' })).status).toBe(409);
  });

  it('refuses a bad key, a future date, a date outside the term and a non-official host', async () => {
    expect((await post(await withProposal(), '/review/autorate/approve', { key: 'cand:x', status: 'kept', date: '2026-11-20', rationale: 'x' })).status).toBe(400);
    expect((await post(await withProposal(), '/review/autorate/approve', { key: recKey, status: 'kept', date: '2099-01-01', rationale: 'x' })).status).toBe(422);
    expect((await post(await withProposal(), '/review/autorate/approve', { key: recKey, status: 'kept', date: '2020-01-01', rationale: 'x' })).status).toBe(422);
    expect((await post(await withProposal(), '/review/autorate/approve', { key: recKey, status: 'done', date: '2026-11-20', rationale: 'x' })).status).toBe(422);
    const foreign = await withProposal({ evidenceUrl: 'https://example.com/fake' });
    expect((await post(foreign, '/review/autorate/approve', { key: recKey, status: 'kept', date: '2026-11-20', rationale: 'x' })).status).toBe(422);
    expect(await foreign.get(overlayKey(pid), 'json')).toBeNull();
  });

  it('dismissing closes the suggestion without touching the public page', async () => {
    const kv = await withProposal();
    const res = await post(kv, '/review/autorate/dismiss', { key: recKey });
    expect(res.status).toBe(303);
    expect((await kv.get(recKey, 'json')).state).toBe('dismissed');
    expect(await kv.get(overlayKey(pid), 'json')).toBeNull();
  });
});
