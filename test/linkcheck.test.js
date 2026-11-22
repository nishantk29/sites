import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { runJob } from '../src/job.js';
import { CURSOR_KEY, checkUrl, deadLinkKey, linkTargets, runLinkCheck } from '../src/linkcheck.js';
import { FakeKV, accessEnv, accessHeaders, makeTestAccessKey, signAccessJwt } from './helpers.js';

const pol = (nSources = 20) => ({
  id: 'test-person',
  name: 'Test Person',
  office: 'Test office',
  termStartSource: 'https://example.org/oath',
  channels: [
    { kind: 'X, office', label: '@test', url: 'https://x.example/test', verifiedBy: 'https://example.org/' },
    { kind: 'Contact', label: 'Form', url: 'https://example.org/gone', verifiedBy: 'https://example.org/' },
  ],
  topics: [],
  items: Array.from({ length: nSources }, (_, i) => ({ id: `item-${i}`, section: 'platform', title: 't', status: 'kept', topics: [], dates: { lastUpdated: '2026-01-01' }, sources: [{ url: `https://example.org/s/${i}`, title: 's', publisher: 'p' }, { url: 'https://example.org/oath', title: 'dup', publisher: 'p' }] })),
});

/** Mock fetch: /gone is 404 on GET (405 on HEAD), dns.invalid fails DNS, slow hangs, everything else 200. */
function mockFetch() {
  const calls = [];
  const fn = (url, init = {}) => {
    calls.push(`${init.method} ${url}`);
    const u = new URL(url);
    if (u.hostname === 'dns.invalid') { const e = new TypeError('fetch failed'); e.cause = { code: 'ENOTFOUND' }; return Promise.reject(e); }
    if (u.pathname === '/slow') return new Promise((_, rej) => init.signal.addEventListener('abort', () => rej(new Error('aborted'))));
    if (u.pathname === '/gone') return Promise.resolve(new Response(null, { status: init.method === 'HEAD' ? 405 : 404 }));
    if (u.pathname === '/410') return Promise.resolve(new Response(null, { status: 410 }));
    if (u.pathname === '/forbidden') return Promise.resolve(new Response(null, { status: 403 }));
    return Promise.resolve(new Response('ok', { status: 200 }));
  };
  fn.calls = calls;
  return fn;
}

describe('linkTargets', () => {
  it('collects channels and sources once per URL, with where each is used', () => {
    const t = linkTargets([pol(3)]);
    expect(t.map((x) => x.url)).toEqual(['https://x.example/test', 'https://example.org/gone', 'https://example.org/oath', 'https://example.org/s/0', 'https://example.org/s/1', 'https://example.org/s/2']);
    expect(t.find((x) => x.url === 'https://example.org/oath').where).toEqual(['Term start source', 'Source for item item-0', 'Source for item item-1', 'Source for item item-2']);
  });
});

describe('checkUrl', () => {
  const fetch = mockFetch();
  it('HEAD 200 is alive with one request', async () => {
    expect(await checkUrl('https://example.org/ok', { fetch })).toEqual({ status: 200, error: null, dead: false });
  });
  it('falls back to GET when HEAD is refused; 404 and 410 are dead', async () => {
    expect((await checkUrl('https://example.org/gone', { fetch })).dead).toBe(true);
    expect(fetch.calls.slice(-2)).toEqual(['HEAD https://example.org/gone', 'GET https://example.org/gone']);
    expect(await checkUrl('https://example.org/410', { fetch })).toMatchObject({ status: 410, dead: true });
  });
  it('DNS failure is dead; timeouts and 403 bot walls are not', async () => {
    expect(await checkUrl('https://dns.invalid/', { fetch })).toMatchObject({ error: 'dns', dead: true });
    expect(await checkUrl('https://example.org/slow', { fetch, timeoutMs: 20 })).toMatchObject({ error: 'timeout', dead: false });
    expect(await checkUrl('https://example.org/forbidden', { fetch })).toMatchObject({ status: 403, dead: false });
  });
});

describe('runLinkCheck', () => {
  it('checks a capped rotating slice, queues dead links once, never edits data', async () => {
    const kv = new FakeKV();
    const p = pol(20);
    const before = JSON.stringify(p);
    const fetch = mockFetch();
    const total = linkTargets([p]).length;
    const r1 = await runLinkCheck({ env: { QUEUE: kv }, politicians: [p], fetch, now: new Date('2026-11-23T13:00:00Z') });
    expect(r1.checked).toHaveLength(12);
    expect(r1.queued).toBe(1);
    expect((await kv.get(CURSOR_KEY, 'json')).offset).toBe(12);
    const key = await deadLinkKey('test-person', 'https://example.org/gone');
    const rec = await kv.get(key, 'json');
    expect(rec).toMatchObject({ kind: 'dead-link', url: 'https://example.org/gone', where: ['Official channels: Contact'], httpStatus: 404, checkedAt: '2026-11-23T13:00:00.000Z', status: 'new' });
    expect(kv.writes.length).toBeLessThanOrEqual(12 + 2);

    const r2 = await runLinkCheck({ env: { QUEUE: kv }, politicians: [p], fetch });
    expect(r2.checked[0].url).toBe(linkTargets([p])[12].url);
    expect(r2.checked).toHaveLength(12); // wraps around
    expect((await kv.get(CURSOR_KEY, 'json')).offset).toBe(24 % total);
    expect(r2.queued).toBe(0);
    // third run reaches the dead link again: it is already queued, so nothing new is written
    const r3 = await runLinkCheck({ env: { QUEUE: kv }, politicians: [p], fetch });
    expect(r3.checked.some((c) => c.url === 'https://example.org/gone' && c.dead)).toBe(true);
    expect(r3.queued).toBe(0);
    expect(JSON.stringify(p)).toBe(before);
  });

  it('runs inside the weekly job and survives a missing politician list', async () => {
    const kv = new FakeKV();
    const res = await runJob({ env: { QUEUE: kv }, politicians: [pol(2)], fetch: mockFetch(), adapters: {} });
    expect(res.linkCheck.queued).toBe(1);
    const empty = await runLinkCheck({ env: { QUEUE: new FakeKV() }, politicians: [] });
    expect(empty.total).toBe(0);
  });
});

describe('dead links in /review', () => {
  let key;
  beforeAll(async () => { key = await makeTestAccessKey(); });
  it('lists dead-link entries with where they are used, and lets them be dismissed', async () => {
    const kv = new FakeKV();
    const p = { ...pol(2), sourceAdapters: [], topics: [] };
    await runLinkCheck({ env: { QUEUE: kv }, politicians: [p], fetch: mockFetch() });
    const app = createApp([p]);
    const jwt = await signAccessJwt(key);
    const env = accessEnv({ QUEUE: kv, __testJwks: key.jwks });
    const html = await (await app.fetch(new Request('https://promises.example/review', { headers: accessHeaders(jwt) }), env)).text();
    expect(html).toContain('data-kind="dead-link"');
    expect(html).toContain('https://example.org/gone');
    expect(html).toContain('Used in: Official channels: Contact.');
    expect(html).toContain('HTTP 404');
    const k = await deadLinkKey('test-person', 'https://example.org/gone');
    const res = await app.fetch(new Request('https://promises.example/review/dismiss', { method: 'POST', headers: accessHeaders(jwt, { 'content-type': 'application/json' }), body: JSON.stringify({ key: k }) }), env);
    expect(res.status).toBe(200);
    expect((await kv.get(k, 'json')).status).toBe('dismissed');
  });
});
