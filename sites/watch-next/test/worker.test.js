import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

const assets = { fetch: async () => new Response('<!doctype html>', { headers: { 'content-type': 'text/html' } }) };
const live = { TMDB_READ_ACCESS_TOKEN: 'test-token', ASSETS: assets };
const off = { ASSETS: assets };

// Routes fake TMDB answers by path, and records the auth header so tests can check it is sent upstream only.
function fakeTmdb(seen) {
  globalThis.fetch = async (url, init) => {
    const u = new URL(url);
    seen.push({ path: u.pathname, auth: init?.headers?.Authorization, query: Object.fromEntries(u.searchParams) });
    if (u.pathname === '/3/genre/movie/list') return Response.json({ genres: [{ id: 80, name: 'Crime' }] });
    if (u.pathname === '/3/genre/tv/list') return Response.json({ genres: [{ id: 18, name: 'Drama' }] });
    if (u.pathname === '/3/search/multi') {
      return Response.json({ results: [
        { media_type: 'movie', id: 949, title: 'Heat', release_date: '1995-12-15', genre_ids: [80], vote_average: 8.2, poster_path: '/h.jpg' },
        { media_type: 'person', id: 1, name: 'Someone' },
      ] });
    }
    if (u.pathname === '/3/discover/movie') return Response.json({ results: [{ id: 2, title: 'Pool', genre_ids: [18] }] });
    return new Response('nope', { status: 404 });
  };
}

const api = (path, env, method = 'GET') => worker.fetch(new Request(`https://example.test${path}`, { method }), env);

test('status says whether the token is set, without revealing it', async () => {
  const on = await api('/api/status', live);
  assert.deepEqual(await on.json(), { configured: true });
  const body = await (await api('/api/status', off)).text();
  assert.deepEqual(JSON.parse(body), { configured: false });
  assert.ok(!body.includes('test-token'));
});

test('search answers 503 when no token is set, so the page can fall back', async () => {
  const res = await api('/api/search?q=heat', off);
  assert.equal(res.status, 503);
  assert.equal((await res.json()).error, 'not_configured');
});

test('search returns normalized movies and shows, sends the token upstream only', async () => {
  const seen = [];
  fakeTmdb(seen);
  const res = await api('/api/search?q=%20heat%20', live);
  assert.equal(res.status, 200);
  const { results } = await res.json();
  assert.deepEqual(results.map((r) => r.id), ['movie:949']);
  assert.deepEqual(results[0].genres, ['Crime']);
  const search = seen.find((s) => s.path === '/3/search/multi');
  assert.equal(search.query.query, 'heat');
  assert.equal(search.auth, 'Bearer test-token');
});

test('search rejects queries that are too short or too long', async () => {
  assert.equal((await api('/api/search?q=a', live)).status, 400);
  assert.equal((await api(`/api/search?q=${'x'.repeat(81)}`, live)).status, 400);
});

test('pool only accepts movie or tv', async () => {
  const seen = [];
  fakeTmdb(seen);
  assert.equal((await api('/api/pool?type=person', live)).status, 400);
  const res = await api('/api/pool?type=movie', live);
  assert.equal((await res.json()).results[0].genres[0], 'Drama');
  assert.equal(seen.find((s) => s.path === '/3/discover/movie').query['vote_count.gte'], '1000');
});

test('the API is GET only and unknown API paths are 404', async () => {
  assert.equal((await api('/api/search?q=heat', live, 'POST')).status, 405);
  assert.equal((await api('/api/nothing', live)).status, 404);
});

test('an upstream failure becomes a 502 with no detail leaked', async () => {
  globalThis.fetch = async () => new Response('bad', { status: 500 });
  const res = await api('/api/search?q=heat', live);
  assert.equal(res.status, 502);
  assert.equal((await res.json()).error, 'upstream');
});

test('static pages keep the security headers', async () => {
  const res = await api('/', off);
  assert.match(res.headers.get('content-security-policy'), /script-src 'self'/);
  assert.match(res.headers.get('content-security-policy'), /img-src 'self' https:\/\/image\.tmdb\.org/);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('x-frame-options'), null);
});
