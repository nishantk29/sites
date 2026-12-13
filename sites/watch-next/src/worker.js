// Serves the pages with security headers, the Trakt sign-in, and /api/* for the page.
// Trakt API v2 (https://trakt.docs.apiary.io). Setup the owner does, once:
//   1. Create an app at https://trakt.tv/oauth/applications with the redirect URI https://watchnext.hatethespurs.com/auth/callback
//   2. In sites/watch-next: npx wrangler secret put TRAKT_CLIENT_ID, then npx wrangler secret put TRAKT_CLIENT_SECRET
// Without both secrets the page runs in demo mode and /api/status says so. The secret and the tokens never reach the page:
// the session lives in an HttpOnly cookie, encrypted (AES-GCM) with a key made from the client secret.
// The routes are fixed and their input is checked, so this is not an open proxy to Trakt.
import { normalize, LIVE_ID } from '../public/js/picks.js';

const API = 'https://api.trakt.tv';
const AUTHORIZE = 'https://trakt.tv/oauth/authorize';
const SESSION = 'wn_session', STATE = 'wn_state';
const HEADERS = {
  'content-security-policy': "default-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; manifest-src 'self'; worker-src 'self'; script-src 'self' 'sha256-LaPaXAXJboHhPNymSWcCLV6DEes6uOAUS3MjhOEK6WE=' https://static.cloudflareinsights.com; connect-src 'self' https://cloudflareinsights.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'strict-transport-security': 'max-age=31536000',
};
const json = (body, status = 200, extra = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });
const configured = (env) => typeof env.TRAKT_CLIENT_ID === 'string' && env.TRAKT_CLIENT_ID.length > 8 && typeof env.TRAKT_CLIENT_SECRET === 'string' && env.TRAKT_CLIENT_SECRET.length > 8;

// ---- cookies: encrypted with AES-GCM, key from the client secret ----
const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function aesKey(env) {
  const raw = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`watchnext-session:${env.TRAKT_CLIENT_SECRET}`));
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
export async function seal(obj, env) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(env), new TextEncoder().encode(JSON.stringify(obj))));
  return `${b64(iv)}.${b64(ct)}`;
}
export async function unseal(text, env) {
  try {
    const [iv, ct] = text.split('.');
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, await aesKey(env), unb64(ct));
    return JSON.parse(new TextDecoder().decode(plain));
  } catch { return null; }
}
const readCookie = (request, name) => new RegExp(`(?:^|; )${name}=([^;]+)`).exec(request.headers.get('cookie') || '')?.[1] || '';
const setCookie = (request, name, value, { maxAge, path = '/' }) =>
  `${name}=${value}; Path=${path}; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`;

// ---- Trakt calls ----
class TraktError extends Error { constructor(status, retryAfter) { super(`Trakt answered ${status}`); this.status = status; this.retryAfter = retryAfter; } }
async function trakt(path, env, doFetch, { token, method = 'GET', params = {}, body } = {}) {
  const url = new URL(API + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const headers = { 'content-type': 'application/json', 'trakt-api-version': '2', 'trakt-api-key': env.TRAKT_CLIENT_ID };
  if (token) headers.authorization = `Bearer ${token}`;
  // Public lists are cached at the edge for ten minutes, so repeat visitors do not spend Trakt's rate limit. User data is never cached.
  const init = { method, headers, body: body ? JSON.stringify(body) : undefined, ...(method === 'GET' && !token ? { cf: { cacheTtl: 600, cacheEverything: true } } : {}) };
  const res = await doFetch(url, init);
  if (!res.ok) throw new TraktError(res.status, res.headers.get('retry-after'));
  return res.status === 204 ? null : res.json();
}
const FULL = { extended: 'full' };
// Trakt wraps some lists ({ movie: {...} }, { show: {...} }) and returns others bare.
const unwrap = (rows, type) => (Array.isArray(rows) ? rows : []).map((r) => normalize(r?.[type] || r, type)).filter(Boolean);
const idOf = (id) => ({ type: id[0] === 's' ? 'show' : 'movie', path: id[0] === 's' ? 'shows' : 'movies', num: id.slice(1) });

async function refreshIfNeeded(session, env, doFetch, redirectUri) {
  if (session.e - Date.now() / 1000 > 120) return { session, changed: false };
  const res = await doFetch(`${API}/oauth/token`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ refresh_token: session.r, client_id: env.TRAKT_CLIENT_ID, client_secret: env.TRAKT_CLIENT_SECRET, redirect_uri: redirectUri, grant_type: 'refresh_token' }) });
  if (!res.ok) return { session: null, changed: true };
  const t = await res.json();
  return { session: { a: t.access_token, r: t.refresh_token, e: t.created_at + t.expires_in, u: session.u }, changed: true };
}

async function withSession(request, env, doFetch) {
  const raw = readCookie(request, SESSION);
  const session = raw ? await unseal(raw, env) : null;
  if (!session?.a) return { session: null };
  const r = await refreshIfNeeded(session, env, doFetch, `${new URL(request.url).origin}/auth/callback`);
  const cookie = r.changed ? (r.session ? setCookie(request, SESSION, await seal(r.session, env), { maxAge: 7776000 }) : setCookie(request, SESSION, '', { maxAge: 0 })) : null;
  return { session: r.session, cookie };
}

const sameOrigin = (request) => { const o = request.headers.get('origin'); return !o || o === new URL(request.url).origin; };
const redirect = (location, cookies = []) => { const h = new Headers({ location, 'cache-control': 'no-store' }); for (const c of cookies) h.append('set-cookie', c); return new Response(null, { status: 302, headers: h }); };

// ---- /auth/* ----
export async function handleAuth(request, env, doFetch = fetch) {
  const url = new URL(request.url);
  const redirectUri = `${url.origin}/auth/callback`;
  if (!configured(env)) return redirect('/?signin=off');
  if (url.pathname === '/auth/login') {
    const state = b64(crypto.getRandomValues(new Uint8Array(18)));
    const to = new URL(AUTHORIZE);
    to.search = new URLSearchParams({ response_type: 'code', client_id: env.TRAKT_CLIENT_ID, redirect_uri: redirectUri, state }).toString();
    return redirect(to.toString(), [setCookie(request, STATE, state, { maxAge: 600, path: '/auth' })]);
  }
  if (url.pathname === '/auth/callback') {
    const state = url.searchParams.get('state') || '', code = url.searchParams.get('code') || '';
    const clearState = setCookie(request, STATE, '', { maxAge: 0, path: '/auth' });
    if (!code || !state || state !== readCookie(request, STATE)) return redirect('/?signin=failed', [clearState]);
    const res = await doFetch(`${API}/oauth/token`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code, client_id: env.TRAKT_CLIENT_ID, client_secret: env.TRAKT_CLIENT_SECRET, redirect_uri: redirectUri, grant_type: 'authorization_code' }) });
    if (!res.ok) return redirect('/?signin=failed', [clearState]);
    const t = await res.json();
    let name = '';
    try { const me = await trakt('/users/settings', env, doFetch, { token: t.access_token }); name = String(me?.user?.username || '').slice(0, 60); } catch { /* the name is only a label */ }
    const session = { a: t.access_token, r: t.refresh_token, e: t.created_at + t.expires_in, u: name };
    return redirect('/', [clearState, setCookie(request, SESSION, await seal(session, env), { maxAge: 7776000 })]);
  }
  if (url.pathname === '/auth/logout') {
    if (request.method !== 'POST' || !sameOrigin(request)) return json({ error: 'POST from this site only.' }, 405);
    return json({ ok: true }, 200, { 'set-cookie': setCookie(request, SESSION, '', { maxAge: 0 }) });
  }
  return json({ error: 'No such route.' }, 404);
}

// ---- /api/* ----
export async function handleApi(request, env, doFetch = fetch) {
  const url = new URL(request.url);
  if (!configured(env)) return url.pathname === '/api/status' ? json({ configured: false, signedIn: false }) : json({ error: 'Trakt is not set up on this site yet.', configured: false }, 503);
  try {
    if (url.pathname === '/api/status') {
      const { session, cookie } = await withSession(request, env, doFetch);
      return json({ configured: true, signedIn: !!session, user: session?.u || '' }, 200, cookie ? { 'set-cookie': cookie } : {});
    }
    if (url.pathname === '/api/hide') {
      if (request.method !== 'POST' || !sameOrigin(request)) return json({ error: 'POST from this site only.' }, 405);
      const { session, cookie } = await withSession(request, env, doFetch);
      if (!session) return json({ error: 'Sign in with Trakt first.' }, 401);
      const id = (await request.json().catch(() => ({}))).id;
      if (!LIVE_ID.test(id || '')) return json({ error: 'Not a title id.' }, 400);
      const t = idOf(id);
      await trakt(`/recommendations/${t.path}/${t.num}`, env, doFetch, { token: session.a, method: 'DELETE' });
      return json({ ok: true }, 200, cookie ? { 'set-cookie': cookie } : {});
    }
    if (request.method !== 'GET') return json({ error: 'GET only' }, 405);
    if (url.pathname === '/api/search') {
      const q = (url.searchParams.get('q') || '').trim().slice(0, 80);
      if (q.length < 2) return json({ results: [] });
      const rows = await trakt('/search/movie,show', env, doFetch, { params: { query: q, limit: '8', ...FULL } });
      return json({ results: (rows || []).map((r) => normalize(r[r.type], r.type)).filter(Boolean) });
    }
    if (url.pathname === '/api/trending') {
      const [m, s] = await Promise.all([trakt('/movies/trending', env, doFetch, { params: { limit: '20', ...FULL } }), trakt('/shows/trending', env, doFetch, { params: { limit: '20', ...FULL } })]);
      return json({ results: [...unwrap(m, 'movie'), ...unwrap(s, 'show')] });
    }
    if (url.pathname === '/api/related') {
      const ids = (url.searchParams.get('ids') || '').split(',').filter((x) => LIVE_ID.test(x)).slice(0, 5);
      const lists = await Promise.all(ids.map(async (id) => { const t = idOf(id); return { from: id, items: unwrap(await trakt(`/${t.path}/${t.num}/related`, env, doFetch, { params: { limit: '20', ...FULL } }), t.type) }; }));
      return json({ lists });
    }
    if (url.pathname === '/api/me') {
      const { session, cookie } = await withSession(request, env, doFetch);
      if (!session) return json({ error: 'Sign in with Trakt first.' }, 401);
      const o = { token: session.a };
      const [recM, recS, rateM, rateS, watM, watS, listM, listS] = await Promise.all([
        trakt('/recommendations/movies', env, doFetch, { ...o, params: { limit: '30', ignore_collected: 'true', ignore_watchlisted: 'false', ...FULL } }),
        trakt('/recommendations/shows', env, doFetch, { ...o, params: { limit: '30', ignore_collected: 'true', ignore_watchlisted: 'false', ...FULL } }),
        trakt('/sync/ratings/movies', env, doFetch, o), trakt('/sync/ratings/shows', env, doFetch, o),
        trakt('/sync/watched/movies', env, doFetch, o), trakt('/sync/watched/shows', env, doFetch, o),
        trakt('/sync/watchlist/movies', env, doFetch, { ...o, params: FULL }), trakt('/sync/watchlist/shows', env, doFetch, { ...o, params: FULL }),
      ]);
      const rated = [...(rateM || []).map((r) => ({ ...r, kind: 'movie' })), ...(rateS || []).map((r) => ({ ...r, kind: 'show' }))]
        .filter((r) => r.rating >= 8).sort((a, b) => String(b.rated_at).localeCompare(String(a.rated_at))).slice(0, 8)
        .map((r) => normalize(r[r.kind], r.kind)).filter(Boolean);
      const watched = [...(watM || []).map((r) => `m${r.movie?.ids?.trakt}`), ...(watS || []).map((r) => `s${r.show?.ids?.trakt}`)].filter((id) => LIVE_ID.test(id));
      const watchlist = [...unwrap(listM, 'movie'), ...unwrap(listS, 'show')];
      // "Because you rated X highly": Trakt's related list for your three most recent top ratings.
      const related = await Promise.all(rated.slice(0, 3).map(async (l) => { const t = idOf(l.id); return { like: l, items: unwrap(await trakt(`/${t.path}/${t.num}/related`, env, doFetch, { params: { limit: '20', ...FULL } }), t.type) }; }));
      return json({ user: session.u, likes: rated, watched, watchlist, recommended: [...unwrap(recM, 'movie'), ...unwrap(recS, 'show')], related }, 200, cookie ? { 'set-cookie': cookie } : {});
    }
  } catch (e) {
    if (e instanceof TraktError && e.status === 429) return json({ error: 'Trakt asked us to slow down. Try again in a minute.', retryAfter: e.retryAfter }, 429, e.retryAfter ? { 'retry-after': e.retryAfter } : {});
    if (e instanceof TraktError && e.status === 401) return json({ error: 'Your Trakt sign-in ended. Sign in again.' }, 401);
    return json({ error: 'Trakt did not answer. Try again in a moment.' }, 502);
  }
  return json({ error: 'No such route.' }, 404);
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const res = pathname.startsWith('/api/') ? await handleApi(request, env) : pathname.startsWith('/auth/') ? await handleAuth(request, env) : await env.ASSETS.fetch(request);
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(HEADERS)) out.headers.set(k, v);
    return out;
  },
};
