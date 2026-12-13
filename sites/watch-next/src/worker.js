// Serves the pages with security headers, and /api/* for live mode. Live mode needs the Worker secret
// TMDB_READ_ACCESS_TOKEN (npx wrangler secret put TMDB_READ_ACCESS_TOKEN); without it the site runs on its sample list
// and /api/status says so. The token stays here: the browser never sees it. Only the three fixed routes below exist,
// each with validated input, so this is not an open proxy to TMDB.
import { normalize, LIVE_ID } from '../public/js/tmdb.js';

const API = 'https://api.themoviedb.org/3';
const HEADERS = {
  'content-security-policy': "default-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; manifest-src 'self'; worker-src 'self'; script-src 'self' 'sha256-LaPaXAXJboHhPNymSWcCLV6DEes6uOAUS3MjhOEK6WE=' https://static.cloudflareinsights.com; connect-src 'self' https://cloudflareinsights.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'strict-transport-security': 'max-age=31536000',
};
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const live = (env) => typeof env.TMDB_READ_ACCESS_TOKEN === 'string' && env.TMDB_READ_ACCESS_TOKEN.length > 10;

async function tmdb(path, params, env, doFetch) {
  const url = new URL(API + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await doFetch(url, { headers: { authorization: `Bearer ${env.TMDB_READ_ACCESS_TOKEN}`, accept: 'application/json' } });
  if (!res.ok) throw new Error(`TMDB answered ${res.status}`);
  return res.json();
}
const results = (data, type) => (data?.results || []).map((r) => normalize(r, type)).filter(Boolean);

export async function handleApi(request, env, doFetch = fetch) {
  const url = new URL(request.url);
  if (request.method !== 'GET') return json({ error: 'GET only' }, 405);
  if (url.pathname === '/api/status') return json({ live: live(env) });
  if (!live(env)) return json({ error: 'Live data is off: no TMDB key is set.', live: false }, 503);
  try {
    if (url.pathname === '/api/search') {
      const q = (url.searchParams.get('q') || '').trim().slice(0, 80);
      const type = url.searchParams.get('type') || 'both';
      if (q.length < 2) return json({ results: [] });
      const kinds = type === 'movie' ? ['movie'] : type === 'show' ? ['show'] : ['movie', 'show'];
      const lists = await Promise.all(kinds.map(async (k) => results(await tmdb(k === 'show' ? '/search/tv' : '/search/movie', { query: q, include_adult: 'false' }, env, doFetch), k).slice(0, 6)));
      const merged = [];
      for (let i = 0; i < 6; i++) for (const l of lists) if (l[i]) merged.push(l[i]);
      return json({ results: merged.slice(0, 8) });
    }
    if (url.pathname === '/api/pool') {
      const ids = (url.searchParams.get('likes') || '').split(',').filter((x) => LIVE_ID.test(x)).slice(0, 5);
      if (!ids.length) return json({ results: [] });
      const lists = await Promise.all(ids.map(async (id) => {
        const kind = id[0] === 's' ? 'show' : 'movie';
        const base = `/${kind === 'show' ? 'tv' : 'movie'}/${id.slice(1)}`;
        const [rec, sim] = await Promise.all([tmdb(`${base}/recommendations`, {}, env, doFetch), tmdb(`${base}/similar`, {}, env, doFetch)]);
        return [...results(rec, kind), ...results(sim, kind)];
      }));
      const seen = new Set();
      return json({ results: lists.flat().filter((t) => !seen.has(t.id) && seen.add(t.id)) });
    }
  } catch {
    return json({ error: 'The live service did not answer. Try again in a moment.' }, 502);
  }
  return json({ error: 'No such route.' }, 404);
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const res = pathname.startsWith('/api/') ? await handleApi(request, env) : await env.ASSETS.fetch(request);
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(HEADERS)) out.headers.set(k, v);
    return out;
  },
};
