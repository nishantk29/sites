import { beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { runJob } from '../src/job.js';
import { safeEqual } from '../src/review.js';
import { politicians } from '../src/generated/registry.js';
import { ACCESS, FakeKV, accessEnv, accessHeaders, makeTestAccessKey, nycgovFetch, signAccessJwt } from './helpers.js';

const app = createApp(politicians);
const req = (path, init = {}) => new Request(`https://promises.example${path}`, init);

async function seeded() {
  const kv = new FakeKV();
  await runJob({ env: { QUEUE: kv }, politicians, fetch: nycgovFetch(), now: new Date('2026-11-23T13:00:00Z') });
  return kv;
}

describe('review queue auth', () => {
  let key;
  beforeAll(async () => {
    key = await makeTestAccessKey();
  });

  const envFor = (kv, extra = {}) => accessEnv({ QUEUE: kv, __testJwks: key.jwks, ...extra });

  it('responds 503 when Access vars are not configured (never open)', async () => {
    const jwt = await signAccessJwt(key);
    for (const path of ['/review', '/review.json']) {
      const res = await app.fetch(req(path, { headers: accessHeaders(jwt) }), { QUEUE: new FakeKV() });
      expect(res.status).toBe(503);
      expect(await res.text()).toBe('review queue not configured');
    }
    const missingAud = await app.fetch(req('/review', { headers: accessHeaders(jwt) }), accessEnv({ QUEUE: new FakeKV(), ACCESS_AUD: '', __testJwks: key.jwks }));
    expect(missingAud.status).toBe(503);
  });

  it('responds 401 for a missing, malformed, or invalid-signature token', async () => {
    const env = envFor(new FakeKV());
    const none = await app.fetch(req('/review'), env);
    expect(none.status).toBe(401);
    expect(none.headers.get('www-authenticate')).toBeNull();

    const garbage = await app.fetch(req('/review', { headers: accessHeaders('not-a-jwt') }), env);
    expect(garbage.status).toBe(401);

    const valid = await signAccessJwt(key);
    const tampered = valid.replace(/\.[A-Za-z0-9_-]+$/, '.AAAA');
    const badSig = await app.fetch(req('/review', { headers: accessHeaders(tampered) }), env);
    expect(badSig.status).toBe(401);

    const post = await app.fetch(req('/review/run', { method: 'POST', headers: accessHeaders('nope') }), env);
    expect(post.status).toBe(401);
  });

  it('responds 401 for expired, not-yet-valid, or wrong-aud tokens', async () => {
    const env = envFor(new FakeKV());
    const now = Math.floor(Date.now() / 1000);
    const expired = await signAccessJwt(key, { exp: now - 120, nbf: now - 240, iat: now - 240 });
    expect((await app.fetch(req('/review', { headers: accessHeaders(expired) }), env)).status).toBe(401);

    const early = await signAccessJwt(key, { nbf: now + 300, exp: now + 3600, iat: now });
    expect((await app.fetch(req('/review', { headers: accessHeaders(early) }), env)).status).toBe(401);

    const wrongAud = await signAccessJwt(key, { aud: ['some-other-app'] });
    expect((await app.fetch(req('/review', { headers: accessHeaders(wrongAud) }), env)).status).toBe(401);

    const wrongIss = await signAccessJwt(key, { iss: 'https://other.cloudflareaccess.com' });
    expect((await app.fetch(req('/review', { headers: accessHeaders(wrongIss) }), env)).status).toBe(401);
  });

  it('responds 403 for a valid token whose email is not allowlisted', async () => {
    const env = envFor(new FakeKV());
    const jwt = await signAccessJwt(key, { email: 'stranger@example.com', sub: 'stranger@example.com' });
    const res = await app.fetch(req('/review', { headers: accessHeaders(jwt) }), env);
    expect(res.status).toBe(403);
    expect(await res.text()).toBe('forbidden');
  });

  it('responds 200 with a valid token, noindex and no-store', async () => {
    const kv = await seeded();
    const env = envFor(kv);
    const jwt = await signAccessJwt(key);
    const res = await app.fetch(req('/review', { headers: accessHeaders(jwt) }), env);
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const html = await res.text();
    expect(html).toContain('<meta name="robots" content="noindex">');
    expect(html).toContain('Close Rikers Island');
    expect(html).toContain('&quot;publisher&quot;: &quot;Office of the Mayor of New York City&quot;');

    const other = await signAccessJwt(key, { email: 'nishantpk29@gmail.com', sub: 'nishantpk29@gmail.com', aud: ACCESS.aud });
    const json = await (await app.fetch(req('/review.json', { headers: accessHeaders(other) }), env)).json();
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
  let key;
  beforeAll(async () => {
    key = await makeTestAccessKey();
  });

  async function authed(kv) {
    const jwt = await signAccessJwt(key);
    return {
      env: accessEnv({ QUEUE: kv, __testJwks: key.jwks }),
      headers: accessHeaders(jwt),
    };
  }

  it('dismisses a candidate (status only) and hides it by default', async () => {
    const kv = await seeded();
    const { env, headers } = await authed(kv);
    const { candidates } = await (await app.fetch(req('/review.json', { headers }), env)).json();
    const target = candidates[0];

    const form = new URLSearchParams({ key: target.key });
    const res = await app.fetch(req('/review/dismiss', { method: 'POST', headers: { ...headers, 'content-type': 'application/x-www-form-urlencoded', origin: 'https://promises.example' }, body: form }), env);
    expect(res.status).toBe(303);
    const stored = JSON.parse(kv.store.get(target.key));
    expect(stored.status).toBe('dismissed');
    expect(stored.url).toBe(target.url);

    const after = await (await app.fetch(req('/review.json', { headers }), env)).json();
    expect(after.candidates.find((c) => c.key === target.key)).toBeUndefined();
    const all = await (await app.fetch(req('/review.json?show=all', { headers }), env)).json();
    expect(all.candidates.find((c) => c.key === target.key).status).toBe('dismissed');
  });

  it('rejects cross-origin POSTs and malformed keys', async () => {
    const { env, headers } = await authed(new FakeKV());
    const cross = await app.fetch(req('/review/dismiss', { method: 'POST', headers: { ...headers, origin: 'https://evil.example', 'content-type': 'application/json' }, body: '{"key":"x"}' }), env);
    expect(cross.status).toBe(403);
    const bad = await app.fetch(req('/review/dismiss', { method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: '{"key":"state:zohran-mamdani:x"}' }), env);
    expect(bad.status).toBe(400);
  });

  it('POST /review/run runs the job and returns the run log', async () => {
    // The route uses the real clock; pin it to the fixture's week so its documents fall inside the lookback.
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-11-23T13:00:00Z') });
    const kv = new FakeKV();
    const { env, headers } = await authed(kv);
    const realFetch = globalThis.fetch;
    globalThis.fetch = nycgovFetch();
    try {
      const res = await app.fetch(req('/review/run', { method: 'POST', headers }), env);
      expect(res.status).toBe(200);
      const body = await res.json();
      const ids = body.runs.map((r) => r.politicianId);
      expect(ids).toEqual(expect.arrayContaining(['zohran-mamdani', 'eric-adams', 'bill-de-blasio']));
      expect(body.runs.find((r) => r.politicianId === 'zohran-mamdani').candidatesWritten).toBeGreaterThan(0);
    } finally {
      vi.useRealTimers();
      globalThis.fetch = realFetch;
    }
  });
});
