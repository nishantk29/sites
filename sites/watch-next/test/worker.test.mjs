import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker, { handleApi, handleAuth, seal, unseal } from '../src/worker.js';

const ENV = { TRAKT_CLIENT_ID: 'test-client-id-123', TRAKT_CLIENT_SECRET: 'test-client-secret-456' };
const req = (path, { method = 'GET', cookie = '', origin } = {}) => new Request(`https://watchnext.test${path}`, { method, headers: { ...(cookie ? { cookie } : {}), ...(origin ? { origin } : {}) } });
const movie = (n, title, genres = ['crime']) => ({ title, year: 1995, overview: 'Plain overview.', genres, rating: 7.9, votes: 9000, ids: { trakt: n } });
const calls = [];
const trakt = async (url, init = {}) => {
  const u = new URL(url);
  calls.push({ url: String(url), method: init.method || 'GET', headers: init.headers || {}, body: init.body });
  const p = u.pathname;
  if (p === '/oauth/token') {
    const b = JSON.parse(init.body);
    if (b.grant_type === 'authorization_code' && b.code !== 'good') return new Response('no', { status: 400 });
    return Response.json({ access_token: 'access-1', refresh_token: 'refresh-1', created_at: Math.floor(Date.now() / 1000), expires_in: 7200 });
  }
  if (p === '/users/settings') return Response.json({ user: { username: 'sam' } });
  if (p === '/search/movie,show') return Response.json([{ type: 'movie', score: 90, movie: movie(1, 'Heat') }, { type: 'show', score: 50, show: movie(2, 'Heat Show') }]);
  if (p.endsWith('/trending')) return Response.json([{ watchers: 5, [p.includes('movies') ? 'movie' : 'show']: movie(p.includes('movies') ? 10 : 20, 'Trend') }]);
  if (p.endsWith('/related')) return Response.json([movie(Number(p.split('/')[2]) + 100, 'Related')]);
  if (p.startsWith('/recommendations/')) return init.method === 'DELETE' ? new Response(null, { status: 204 }) : Response.json([movie(p.includes('movies') ? 31 : 32, 'Rec')]);
  if (p === '/sync/ratings/movies') return Response.json([{ rating: 9, rated_at: '2026-01-02', movie: movie(1, 'Heat') }, { rating: 5, rated_at: '2026-01-03', movie: movie(2, 'Meh') }]);
  if (p === '/sync/ratings/shows') return Response.json([]);
  if (p === '/sync/watched/movies') return Response.json([{ movie: { ids: { trakt: 1 } } }]);
  if (p === '/sync/watched/shows') return Response.json([]);
  if (p.startsWith('/sync/watchlist/')) return Response.json([{ movie: movie(77, 'Later') }]);
  return new Response('?', { status: 404 });
};
const signedIn = async (extra = {}) => `wn_session=${await seal({ a: 'access-1', r: 'refresh-1', e: Math.floor(Date.now() / 1000) + 3600, u: 'sam', ...extra }, ENV)}`;

test('without keys: status says not configured, data routes answer 503, sign-in goes home', async () => {
  assert.deepEqual(await (await handleApi(req('/api/status'), {})).json(), { configured: false, signedIn: false });
  assert.equal((await handleApi(req('/api/search?q=heat'), {}, trakt)).status, 503);
  const r = await handleAuth(req('/auth/login'), {});
  assert.equal(r.headers.get('location'), '/?signin=off');
});

test('login redirects to Trakt with the client id, our callback and a state that is also set as a cookie', async () => {
  const r = await handleAuth(req('/auth/login'), ENV);
  const to = new URL(r.headers.get('location'));
  assert.equal(to.origin + to.pathname, 'https://trakt.tv/oauth/authorize');
  assert.equal(to.searchParams.get('client_id'), ENV.TRAKT_CLIENT_ID);
  assert.equal(to.searchParams.get('redirect_uri'), 'https://watchnext.test/auth/callback');
  const cookie = r.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly/);
  assert.ok(cookie.includes(`wn_state=${to.searchParams.get('state')}`));
  assert.ok(!to.toString().includes(ENV.TRAKT_CLIENT_SECRET));
});

test('callback checks the state, swaps the code, and stores an encrypted HttpOnly session', async () => {
  calls.length = 0;
  const bad = await handleAuth(req('/auth/callback?code=good&state=x', { cookie: 'wn_state=y' }), ENV, trakt);
  assert.equal(bad.headers.get('location'), '/?signin=failed');
  assert.equal(calls.length, 0, 'no token call on a state mismatch');
  const ok = await handleAuth(req('/auth/callback?code=good&state=abc', { cookie: 'wn_state=abc' }), ENV, trakt);
  assert.equal(ok.headers.get('location'), '/');
  const cookies = ok.headers.getSetCookie();
  const session = cookies.find((c) => c.startsWith('wn_session='));
  assert.match(session, /HttpOnly/);
  assert.ok(!session.includes('access-1') && !session.includes('refresh-1'), 'tokens are not readable in the cookie');
  const value = session.split(';')[0].split('=')[1];
  assert.equal((await unseal(value, ENV)).u, 'sam');
  assert.equal(await unseal(value, { TRAKT_CLIENT_SECRET: 'another-secret-value' }), null, 'a different key cannot read it');
  const rejected = await handleAuth(req('/auth/callback?code=nope&state=abc', { cookie: 'wn_state=abc' }), ENV, trakt);
  assert.equal(rejected.headers.get('location'), '/?signin=failed');
});

test('requests to Trakt carry the version and key headers, and the user token only on user calls', async () => {
  calls.length = 0;
  await handleApi(req('/api/search?q=heat'), ENV, trakt);
  const pub = calls[0];
  assert.equal(pub.headers['trakt-api-version'], '2');
  assert.equal(pub.headers['trakt-api-key'], ENV.TRAKT_CLIENT_ID);
  assert.equal(pub.headers.authorization, undefined);
  calls.length = 0;
  await handleApi(req('/api/me', { cookie: await signedIn() }), ENV, trakt);
  const userCalls = calls.filter((c) => /^\/(sync|recommendations)\//.test(new URL(c.url).pathname));
  assert.equal(userCalls.length, 8);
  assert.ok(userCalls.every((c) => c.headers.authorization === 'Bearer access-1'));
  assert.ok(calls.filter((c) => c.url.includes('/related')).every((c) => !c.headers.authorization), 'related lists are public, so they can be cached');
});

test('search, trending and related give normalized titles', async () => {
  const s = await (await handleApi(req('/api/search?q=heat'), ENV, trakt)).json();
  assert.deepEqual(s.results.map((t) => t.id), ['m1', 's2']);
  assert.deepEqual(s.results[0].genres, ['Crime']);
  const t = await (await handleApi(req('/api/trending'), ENV, trakt)).json();
  assert.deepEqual(t.results.map((x) => x.id), ['m10', 's20']);
  calls.length = 0;
  const r = await (await handleApi(req('/api/related?ids=m1,s2,../x,m3,m4,m5,m6,m7'), ENV, trakt)).json();
  assert.equal(r.lists.length, 5, 'only valid ids, at most five');
  assert.equal(r.lists[0].items[0].id, 'm101');
  assert.ok(calls.every((c) => /^\/(movies|shows)\/\d+\/related$/.test(new URL(c.url).pathname)));
});

test('/api/me needs a session; with one it returns likes, watched, watchlist, recommendations and related', async () => {
  assert.equal((await handleApi(req('/api/me'), ENV, trakt)).status, 401);
  const me = await (await handleApi(req('/api/me', { cookie: await signedIn() }), ENV, trakt)).json();
  assert.equal(me.user, 'sam');
  assert.deepEqual(me.likes.map((l) => l.id), ['m1'], 'only ratings of 8 or more');
  assert.deepEqual(me.watched, ['m1']);
  assert.deepEqual(me.watchlist.map((t) => t.id), ['m77']);
  assert.deepEqual(me.recommended.map((t) => t.id), ['m31', 's32']);
  assert.equal(me.related[0].like.id, 'm1');
});

test('an expiring session is refreshed and the new cookie is sent back', async () => {
  calls.length = 0;
  const r = await handleApi(req('/api/status', { cookie: await signedIn({ e: Math.floor(Date.now() / 1000) + 10 }) }), ENV, trakt);
  assert.equal((await r.json()).signedIn, true);
  assert.ok(calls.some((c) => c.url.endsWith('/oauth/token') && JSON.parse(c.body).grant_type === 'refresh_token'));
  assert.match(r.headers.get('set-cookie'), /wn_session=/);
});

test('hide asks Trakt to hide the recommendation, same-origin POST only, valid ids only', async () => {
  const cookie = await signedIn();
  const post = (body, origin = 'https://watchnext.test') => new Request('https://watchnext.test/api/hide', { method: 'POST', headers: { cookie, origin }, body: JSON.stringify(body) });
  calls.length = 0;
  assert.equal((await handleApi(post({ id: 'm31' }), ENV, trakt)).status, 200);
  assert.deepEqual([calls[0].method, new URL(calls[0].url).pathname], ['DELETE', '/recommendations/movies/31']);
  assert.equal((await handleApi(post({ id: 'm31' }, 'https://evil.test'), ENV, trakt)).status, 405);
  assert.equal((await handleApi(post({ id: '../x' }), ENV, trakt)).status, 400);
  assert.equal((await handleApi(new Request('https://watchnext.test/api/hide', { method: 'POST', headers: { origin: 'https://watchnext.test' }, body: '{}' }), ENV, trakt)).status, 401);
});

test('logout clears the cookie, POST from this site only', async () => {
  const r = await handleAuth(req('/auth/logout', { method: 'POST', origin: 'https://watchnext.test' }), ENV);
  assert.match(r.headers.get('set-cookie'), /Max-Age=0/);
  assert.equal((await handleAuth(req('/auth/logout'), ENV)).status, 405);
});

test('rate limits pass through, other failures are a plain 502, and it is not an open proxy', async () => {
  const limited = await handleApi(req('/api/trending'), ENV, async () => new Response('slow', { status: 429, headers: { 'retry-after': '30' } }));
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get('retry-after'), '30');
  const down = await handleApi(req('/api/search?q=heat'), ENV, async () => new Response('x', { status: 500 }));
  assert.equal(down.status, 502);
  assert.ok(!(await down.text()).includes('500'));
  assert.equal((await handleApi(req('/api/anything'), ENV, trakt)).status, 404);
  assert.equal((await handleApi(req('/api/search?q=heat', { method: 'POST' }), ENV, trakt)).status, 405);
});

test('the Worker adds security headers to API, auth and assets', async () => {
  const env = { ASSETS: { fetch: async () => new Response('<p>hi</p>') } };
  for (const p of ['/api/status', '/auth/login', '/']) {
    const r = await worker.fetch(req(p), env);
    assert.match(r.headers.get('content-security-policy'), /worker-src 'self'/);
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  }
});

test('no secret or token is written in this site\'s files', async () => {
  const { readFileSync } = await import('node:fs');
  for (const f of ['../wrangler.jsonc', '../src/worker.js', '../README.md', '../app.json']) {
    const text = readFileSync(new URL(f, import.meta.url), 'utf8').replace(/TRAKT_CLIENT_(ID|SECRET)/g, '');
    assert.ok(!/[0-9a-f]{64}/.test(text), `${f} holds something shaped like a Trakt key`);
  }
});
