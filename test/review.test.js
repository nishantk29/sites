import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { runJob } from '../src/job.js';
import { safeEqual } from '../src/review.js';
import { politicians } from '../src/generated/registry.js';
import { FakeKV, basic, nycgovFetch } from './helpers.js';

const app = createApp(politicians);
const req = (path, init = {}) => new Request(`https://promises.example${path}`, init);

async function seeded() {
  const kv = new FakeKV();
  await runJob({ env: { QUEUE: kv }, politicians, fetch: nycgovFetch(), now: new Date('2026-11-23T13:00:00Z') });
  return kv;
}

describe('review queue auth', () => {
  it('responds 503 when REVIEW_TOKEN is not configured (never open)', async () => {
    for (const path of ['/review', '/review.json']) {
      const res = await app.fetch(req(path, { headers: { authorization: basic('anything') } }), { QUEUE: new FakeKV() });
      expect(res.status).toBe(503);
      expect(await res.text()).toBe('review queue not configured');
    }
  });

  it('responds 401 with a challenge for a missing or wrong password', async () => {
    const env = { QUEUE: new FakeKV(), REVIEW_TOKEN: 'correct horse' };
    const none = await app.fetch(req('/review'), env);
    expect(none.status).toBe(401);
    expect(none.headers.get('www-authenticate')).toMatch(/^Basic/);
    const wrong = await app.fetch(req('/review', { headers: { authorization: basic('correct hors') } }), env);
    expect(wrong.status).toBe(401);
    const post = await app.fetch(req('/review/run', { method: 'POST', headers: { authorization: basic('nope') } }), env);
    expect(post.status).toBe(401);
  });

  it('responds 200 with the right password, noindex and no-store', async () => {
    const kv = await seeded();
    const env = { QUEUE: kv, REVIEW_TOKEN: 'correct horse' };
    const res = await app.fetch(req('/review', { headers: { authorization: basic('correct horse') } }), env);
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const html = await res.text();
    expect(html).toContain('<meta name="robots" content="noindex">');
    expect(html).toContain('Close Rikers Island');
    expect(html).toContain('&quot;publisher&quot;: &quot;Office of the Mayor of New York City&quot;');

    const json = await (await app.fetch(req('/review.json', { headers: { authorization: basic('correct horse') } }), env)).json();
    expect(json.candidates.length).toBeGreaterThan(0);
    const dates = json.candidates.map((c) => c.date);
    expect([...dates].sort().reverse()).toEqual(dates); // newest first
    expect(json.runs['zohran-mamdani'].adapters['nyc-council-legistar'].skipped).toBe('skipped: no token');
  });

  it('safeEqual compares correctly regardless of length', async () => {
    expect(await safeEqual('abc', 'abc')).toBe(true);
    expect(await safeEqual('abc', 'abcd')).toBe(false);
    expect(await safeEqual('', 'x')).toBe(false);
  });
});

describe('review actions', () => {
  it('dismisses a candidate (status only) and hides it by default', async () => {
    const kv = await seeded();
    const env = { QUEUE: kv, REVIEW_TOKEN: 't0ken' };
    const auth = { authorization: basic('t0ken') };
    const { candidates } = await (await app.fetch(req('/review.json', { headers: auth }), env)).json();
    const target = candidates[0];

    const form = new URLSearchParams({ key: target.key });
    const res = await app.fetch(req('/review/dismiss', { method: 'POST', headers: { ...auth, 'content-type': 'application/x-www-form-urlencoded', origin: 'https://promises.example' }, body: form }), env);
    expect(res.status).toBe(303);
    const stored = JSON.parse(kv.store.get(target.key));
    expect(stored.status).toBe('dismissed');
    expect(stored.url).toBe(target.url);

    const after = await (await app.fetch(req('/review.json', { headers: auth }), env)).json();
    expect(after.candidates.find((c) => c.key === target.key)).toBeUndefined();
    const all = await (await app.fetch(req('/review.json?show=all', { headers: auth }), env)).json();
    expect(all.candidates.find((c) => c.key === target.key).status).toBe('dismissed');
  });

  it('rejects cross-origin POSTs and malformed keys', async () => {
    const env = { QUEUE: new FakeKV(), REVIEW_TOKEN: 't' };
    const auth = { authorization: basic('t') };
    const cross = await app.fetch(req('/review/dismiss', { method: 'POST', headers: { ...auth, origin: 'https://evil.example', 'content-type': 'application/json' }, body: '{"key":"x"}' }), env);
    expect(cross.status).toBe(403);
    const bad = await app.fetch(req('/review/dismiss', { method: 'POST', headers: { ...auth, 'content-type': 'application/json' }, body: '{"key":"state:zohran-mamdani:x"}' }), env);
    expect(bad.status).toBe(400);
  });

  it('POST /review/run runs the job and returns the run log', async () => {
    const kv = new FakeKV();
    const env = { QUEUE: kv, REVIEW_TOKEN: 't' };
    const realFetch = globalThis.fetch;
    globalThis.fetch = nycgovFetch();
    try {
      const res = await app.fetch(req('/review/run', { method: 'POST', headers: { authorization: basic('t') } }), env);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.runs[0].politicianId).toBe('zohran-mamdani');
      expect(body.runs[0].candidatesWritten).toBeGreaterThan(0);
    } finally {
      globalThis.fetch = realFetch;
    }
  });
});
