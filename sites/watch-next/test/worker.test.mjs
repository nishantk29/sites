import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker, { handleApi } from '../src/worker.js';
import { normalize } from '../public/js/tmdb.js';

const req = (path, method = 'GET') => new Request(`https://watchnext.test${path}`, { method });
const KEY = 'test-token-not-real';
const calls = [];
const fakeFetch = async (url, init) => {
  calls.push({ url: String(url), auth: init.headers.authorization });
  const u = new URL(url);
  if (u.pathname.startsWith('/3/search/')) return Response.json({ results: [{ id: 1, title: 'Heat', name: 'Heat', release_date: '1995-12-15', genre_ids: [80, 18, 53], overview: 'Plain overview.', vote_average: 7.9, vote_count: 9000 }] });
  return Response.json({ results: [{ id: 2, title: 'Casino', release_date: '1995-11-22', genre_ids: [80, 18], vote_average: 7.8, vote_count: 8000 }] });
};

test('status says whether live mode is on', async () => {
  assert.deepEqual(await (await handleApi(req('/api/status'), {})).json(), { live: false });
  assert.deepEqual(await (await handleApi(req('/api/status'), { TMDB_READ_ACCESS_TOKEN: KEY })).json(), { live: true });
});

test('without a key the data routes answer 503 and never call TMDB', async () => {
  calls.length = 0;
  const r = await handleApi(req('/api/search?q=heat'), {}, fakeFetch);
  assert.equal(r.status, 503);
  assert.equal(calls.length, 0);
});

test('search normalizes titles and sends the key only to TMDB', async () => {
  calls.length = 0;
  const r = await handleApi(req('/api/search?q=heat&type=movie'), { TMDB_READ_ACCESS_TOKEN: KEY }, fakeFetch);
  const body = await r.json();
  assert.equal(body.results[0].id, 'm1');
  assert.deepEqual(body.results[0].genres, ['Crime', 'Drama', 'Thriller']);
  assert.equal(body.results[0].year, 1995);
  assert.ok(!JSON.stringify(body).includes(KEY));
  assert.ok(calls.every((c) => c.url.startsWith('https://api.themoviedb.org/3/') && c.auth === `Bearer ${KEY}`));
});

test('pool only accepts well-formed ids, at most five, and merges without repeats', async () => {
  calls.length = 0;
  const r = await handleApi(req('/api/pool?likes=m1,s2,../../x,m3,m4,m5,m6,m7'), { TMDB_READ_ACCESS_TOKEN: KEY }, fakeFetch);
  const body = await r.json();
  assert.equal(calls.length, 10, 'two calls (recommendations and similar) for each of five valid ids');
  assert.ok(calls.every((c) => /\/3\/(movie|tv)\/\d+\/(recommendations|similar)$/.test(new URL(c.url).pathname)));
  assert.equal(new Set(body.results.map((t) => t.id)).size, body.results.length);
});

test('it is not an open proxy: unknown routes, other methods', async () => {
  const env = { TMDB_READ_ACCESS_TOKEN: KEY };
  assert.equal((await handleApi(req('/api/anything'), env, fakeFetch)).status, 404);
  assert.equal((await handleApi(req('/api/search?q=x', 'POST'), env, fakeFetch)).status, 405);
});

test('a TMDB failure is a plain 502, not a leaked error', async () => {
  const r = await handleApi(req('/api/search?q=heat'), { TMDB_READ_ACCESS_TOKEN: KEY }, async () => new Response('no', { status: 500 }));
  assert.equal(r.status, 502);
  assert.ok(!(await r.text()).includes('500'));
});

test('the Worker adds security headers to API and assets', async () => {
  const env = { ASSETS: { fetch: async () => new Response('<p>hi</p>') } };
  for (const p of ['/api/status', '/']) {
    const r = await worker.fetch(req(p), env);
    assert.match(r.headers.get('content-security-policy'), /worker-src 'self'/);
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  }
});

test('normalize handles shows, missing fields and low vote counts', () => {
  const s = normalize({ id: 9, name: 'Dark', first_air_date: '2017-12-01', genre_ids: [10765, 9648], vote_average: 8.4, vote_count: 3 }, 'show');
  assert.equal(s.id, 's9');
  assert.deepEqual(s.genres, ['Science Fiction', 'Fantasy', 'Mystery']);
  assert.equal(s.rating, null);
  assert.equal(normalize({}, 'movie'), null);
});

test('the token is never in the repo files of this site', async () => {
  const { readFileSync } = await import('node:fs');
  for (const f of ['../wrangler.jsonc', '../src/worker.js', '../README.md']) {
    const text = readFileSync(new URL(f, import.meta.url), 'utf8').replace(/TMDB_READ_ACCESS_TOKEN/g, '');
    assert.ok(!/eyJ[A-Za-z0-9_-]{20,}/.test(text));
  }
});
