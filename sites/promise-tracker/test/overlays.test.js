import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { runJob } from '../src/job.js';
import { politicians } from '../src/generated/registry.js';
import { applyOverlays, forgetOverlayCache, htmlToText, normaliseForQuote, OVERLAY_FLAG, validateApproval, verifyQuote, withOverlays } from '../src/overlays.js';
import { stagedScore } from '../src/score.js';
import { ACCESS, FakeKV, accessEnv, accessHeaders, makeTestAccessKey, nycgovFetch, signAccessJwt } from './helpers.js';

import checks from '../data/checks.json';

const app = createApp(politicians, { checks });
const req = (path, init = {}) => new Request(`https://promises.example${path}`, init);
const mayor = politicians.find((p) => p.id === 'zohran-mamdani');
const NOW = new Date('2026-11-23T13:00:00Z');
const TODAY = '2026-12-03';

const candidate = (over = {}) => ({
  politicianId: 'zohran-mamdani',
  url: 'https://www.nyc.gov/mayors-office/news/2026/11/example-release',
  title: 'Mayor announces a citywide plan & timeline',
  publisher: 'NYC Mayor\'s Office',
  status: 'new',
  ...over,
});

const goodInput = (over = {}) => ({
  itemId: mayor.items[0].id,
  status: 'kept',
  stage: 'in_effect',
  date: '2026-11-20',
  rationale: 'The official release confirms the plan is in effect.',
  ...over,
});

describe('validateApproval', () => {
  const ctx = { person: mayor, candidate: candidate(), today: TODAY };

  it('accepts a well-formed approval and fills the quote and source from the candidate', () => {
    const res = validateApproval(goodInput(), ctx);
    expect(res.ok).toBe(true);
    expect(res.value.quote).toBe('Mayor announces a citywide plan & timeline');
    expect(res.value.source.url).toBe(candidate().url);
  });

  it('refuses a status or stage outside the allowed values', () => {
    expect(validateApproval(goodInput({ status: 'done' }), ctx).ok).toBe(false);
    expect(validateApproval(goodInput({ stage: 'launched' }), ctx).ok).toBe(false);
  });

  it('refuses a future date, a malformed date, an unknown item and an empty rationale', () => {
    expect(validateApproval(goodInput({ date: '2026-12-04' }), ctx).error).toMatch(/future/);
    expect(validateApproval(goodInput({ date: '2026-02-31' }), ctx).ok).toBe(false);
    expect(validateApproval(goodInput({ itemId: 'no-such-item' }), ctx).error).toBe('unknown item');
    expect(validateApproval(goodInput({ rationale: '   ' }), ctx).ok).toBe(false);
  });

  it('refuses sources that are not https or not on the approved hosts', () => {
    expect(validateApproval(goodInput(), { ...ctx, candidate: candidate({ url: 'http://www.nyc.gov/x' }) }).ok).toBe(false);
    expect(validateApproval(goodInput(), { ...ctx, candidate: candidate({ url: 'https://example.com/x' }) }).error).toMatch(/approved list/);
  });

  it('accepts approvals for former officials, but only inside their term', () => {
    const dB = politicians.find((p) => p.id === 'bill-de-blasio');
    const ok = { person: dB, candidate: candidate({ politicianId: dB.id }), today: TODAY };
    const inside = validateApproval({ ...goodInput({ itemId: dB.items[0].id }), date: '2019-05-01' }, ok);
    expect(inside.ok).toBe(true);
    expect(validateApproval({ ...goodInput({ itemId: dB.items[0].id }), date: '2013-06-01' }, ok).error).toMatch(/before the term/);
    expect(validateApproval({ ...goodInput({ itemId: dB.items[0].id }), date: '2022-03-01' }, ok).error).toMatch(/after the term/);
  });

  it('refuses a politician who is not in the registry', () => {
    const res = validateApproval(goodInput(), { person: { id: 'nobody' }, candidate: candidate({ politicianId: 'nobody' }), today: TODAY });
    expect(res.error).toBe('unknown politician');
  });
});

describe('quote check', () => {
  it('reads visible text, decoding entities and dropping scripts', () => {
    const text = htmlToText('<h1>Mayor&rsquo;s &amp; plan</h1><script>var x="hidden"</script><p>Done&nbsp;now</p>');
    expect(normaliseForQuote(text)).toBe('mayor\'s & plan done now');
  });

  it('passes when the headline appears word for word, ignoring case and spacing', async () => {
    const fetchFn = async () => new Response('<h1>Mayor&#39;s  Citywide\n plan &amp; timeline</h1>', { status: 200 });
    expect(await verifyQuote('https://www.nyc.gov/x', "Mayor's Citywide plan & timeline", fetchFn)).toEqual({ ok: true });
  });

  it('refuses when the quote is missing, the page is an error, or the fetch fails', async () => {
    expect((await verifyQuote('https://www.nyc.gov/x', 'Other words', async () => new Response('<p>Something else</p>'))).ok).toBe(false);
    expect((await verifyQuote('https://www.nyc.gov/x', 'Other words', async () => new Response('down', { status: 503 }))).reason).toMatch(/503/);
    expect((await verifyQuote('https://www.nyc.gov/x', 'Other words', async () => { throw new Error('network'); })).ok).toBe(false);
  });
});

describe('applyOverlays', () => {
  const approval = {
    politicianId: 'zohran-mamdani',
    itemId: null,
    status: 'kept',
    stage: 'in_effect',
    date: '2026-11-20',
    rationale: 'Confirmed by the official release.',
    quote: 'x',
    source: { url: 'https://www.nyc.gov/x', title: 'Release', publisher: 'NYC' },
    approvedAt: '2026-11-23T13:00:00.000Z',
  };

  it('changes the item, appends history and a source, and moves the checked-through date', () => {
    const target = mayor.items.find((i) => i.status === 'in_progress') || mayor.items[0];
    const before = JSON.stringify(mayor);
    const after = applyOverlays(mayor, [{ ...approval, itemId: target.id }]);
    expect(JSON.stringify(mayor)).toBe(before); // input is never changed
    const changed = after.items.find((i) => i.id === target.id);
    expect(changed.status).toBe('kept');
    expect(changed.stage).toBe('in_effect');
    expect(changed.dates.lastUpdated).toBe('2026-11-20');
    expect(changed.history.at(-1)).toMatchObject({ date: '2026-11-20', status: 'kept', source: 'https://www.nyc.gov/x' });
    expect(changed.sources.some((s) => s.url === 'https://www.nyc.gov/x')).toBe(true);
    expect(after.reviewedThrough >= mayor.reviewedThrough).toBe(true);
  });

  it('recalculates the score on the next page load: a kept item raises the numerator', () => {
    const target = mayor.items.find((i) => i.status === 'in_progress') || mayor.items[0];
    const before = stagedScore(mayor, { asOf: '2026-11-23' });
    const after = stagedScore(applyOverlays(mayor, [{ ...approval, itemId: target.id, date: '2026-11-23' }]), { asOf: '2026-11-23' });
    expect(after.num).toBeGreaterThan(before.num);
  });

  it('applies approvals in date order, so the latest one wins', () => {
    const id = mayor.items[0].id;
    const after = applyOverlays(mayor, [
      { ...approval, itemId: id, status: 'stalled', stage: 'announced', date: '2026-11-22', approvedAt: '2026-11-23T14:00:00Z' },
      { ...approval, itemId: id, status: 'kept', stage: 'in_effect', date: '2026-11-21', approvedAt: '2026-11-23T13:00:00Z' },
    ]);
    expect(after.items[0].status).toBe('stalled');
  });
});

describe('approval flow through the app', () => {
  let key;
  beforeAll(async () => {
    key = await makeTestAccessKey();
  });
  const envFor = (kv, extra = {}) => accessEnv({ QUEUE: kv, __testJwks: key.jwks, ...extra });

  async function seededKv() {
    const kv = new FakeKV();
    await runJob({ env: { QUEUE: kv }, politicians, fetch: nycgovFetch(), now: NOW });
    return kv;
  }
  const firstCandidate = (kv) => [...kv.store.entries()].filter(([k]) => k.startsWith('cand:zohran-mamdani:')).map(([k, v]) => ({ key: k, ...JSON.parse(v) }))[0];
  const pageFor = (title) => async () => new Response(`<h1>${title}</h1>`, { status: 200 });

  async function approve(kv, fields, { fetchFn } = {}) {
    const jwt = await signAccessJwt(key);
    const body = new FormData();
    for (const [k, v] of Object.entries(fields)) body.set(k, v);
    return app.fetch(req('/review/approve', { method: 'POST', headers: accessHeaders(jwt), body }), envFor(kv, fetchFn ? { __overlayFetch: fetchFn } : {}));
  }

  it('publishes an approved change on the next page load, with no redeploy', async () => {
    const kv = await seededKv();
    const cand = firstCandidate(kv);
    // The public pages show only items with a written rule, so the approval is made on one of those.
    const item = mayor.items.find((i) => i.criteria);
    const res = await approve(kv, { key: cand.key, itemId: item.id, status: 'kept', stage: 'in_effect', date: '2026-11-20', rationale: 'Official release confirms it.' }, { fetchFn: pageFor(cand.title) });
    expect(res.status).toBe(303);

    const live = await app.fetch(req('/zohran-mamdani/data.json'), { QUEUE: kv });
    const data = await live.json();
    expect(data.items.find((i) => i.id === item.id).rationale).toBe('Official release confirms it.');

    const audit = [...kv.store.keys()].filter((k) => k.startsWith('audit:'));
    expect(audit).toHaveLength(1);
    expect(JSON.parse(kv.store.get(audit[0])).action).toBe('approve');
    expect(JSON.parse(kv.store.get(cand.key)).status).toBe('approved');
  });

  it('refuses an approval whose quote is not on the source page, and writes nothing', async () => {
    const kv = await seededKv();
    const cand = firstCandidate(kv);
    const res = await approve(kv, { key: cand.key, itemId: mayor.items[0].id, status: 'kept', stage: 'in_effect', date: '2026-11-20', rationale: 'x' }, { fetchFn: pageFor('Something else entirely') });
    expect(res.status).toBe(422);
    expect(kv.store.has('overlay:zohran-mamdani')).toBe(false);
    expect(JSON.parse(kv.store.get(cand.key)).status).toBe('new');
  });

  it('does not approve the same candidate twice', async () => {
    const kv = await seededKv();
    const cand = firstCandidate(kv);
    const fields = { key: cand.key, itemId: mayor.items[0].id, status: 'kept', stage: 'in_effect', date: '2026-11-20', rationale: 'x' };
    expect((await approve(kv, fields, { fetchFn: pageFor(cand.title) })).status).toBe(303);
    expect((await approve(kv, fields, { fetchFn: pageFor(cand.title) })).status).toBe(409);
  });

  it('keeps approved candidates off the review queue', async () => {
    const kv = await seededKv();
    const cand = firstCandidate(kv);
    await approve(kv, { key: cand.key, itemId: mayor.items[0].id, status: 'kept', stage: 'in_effect', date: '2026-11-20', rationale: 'x' }, { fetchFn: pageFor(cand.title) });
    const jwt = await signAccessJwt(key);
    const queue = await (await app.fetch(req('/review.json', { headers: accessHeaders(jwt) }), envFor(kv))).json();
    expect(queue.candidates.some((c) => c.key === cand.key)).toBe(false);
  });

  it('shows the bundled data again when the kill switch is on', async () => {
    const kv = await seededKv();
    const cand = firstCandidate(kv);
    const item = mayor.items.find((i) => i.criteria);
    await approve(kv, { key: cand.key, itemId: item.id, status: 'kept', stage: 'in_effect', date: '2026-11-20', rationale: 'x' }, { fetchFn: pageFor(cand.title) });
    kv.store.set(OVERLAY_FLAG, '1');
    forgetOverlayCache(kv);
    const data = await (await app.fetch(req('/zohran-mamdani/data.json'), { QUEUE: kv })).json();
    expect(data.items.find((i) => i.id === item.id).rationale).toBe(item.rationale);
  });

  it('requires Access: no approval without a valid token', async () => {
    const kv = await seededKv();
    const body = new FormData();
    body.set('key', firstCandidate(kv).key);
    const res = await app.fetch(req('/review/approve', { method: 'POST', body }), envFor(kv));
    expect(res.status).toBe(401);
    expect(kv.store.has('overlay:zohran-mamdani')).toBe(false);
  });

  it('saves approvals for a former official, whose record is no longer on the site', async () => {
    const kv = await seededKv();
    const dB = politicians.find((p) => p.id === 'bill-de-blasio');
    const title = 'Mayor de Blasio announces a test release';
    const key = 'cand:bill-de-blasio:0123456789abcdef';
    kv.store.set(key, JSON.stringify({ politicianId: 'bill-de-blasio', url: 'https://www.nyc.gov/mayors-office/news/2019/05/test-release', title, publisher: 'NYC', status: 'new' }));
    const res = await approve(kv, { key, itemId: dB.items[0].id, status: 'kept', stage: 'in_effect', date: '2019-05-01', rationale: 'Official release confirms it.' }, { fetchFn: pageFor(title) });
    expect(res.status).toBe(303);
    // Past mayors were dropped from the site on 2026-12-21, so the approval is saved on the record and no page shows it.
    const people = await withOverlays(politicians, { QUEUE: kv });
    expect(people.find((p) => p.id === dB.id).items.find((i) => i.id === dB.items[0].id).status).toBe('kept');
    expect((await app.fetch(req('/bill-de-blasio/data.json'), { QUEUE: kv })).status).toBe(404);
  });

  it('leaves pages unchanged when no KV is bound', async () => {
    const people = await withOverlays(politicians, {});
    expect(people).toBe(politicians);
    expect(ACCESS.team).toBeTruthy();
  });
});
