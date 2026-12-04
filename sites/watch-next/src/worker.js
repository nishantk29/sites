// Serves the static page with security headers, and a narrow TMDB proxy under /api/.
// The TMDB token only lives in env.TMDB_READ_ACCESS_TOKEN and is sent upstream, never to the browser.
import { normalizeTitle } from '../public/js/normalize.js';

export const TMDB = 'https://api.themoviedb.org/3';
const KINDS = new Set(['movie', 'tv']);
const HEADERS = {
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' https://image.tmdb.org; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'strict-transport-security': 'max-age=31536000',
};

// Genre names change rarely, so one successful lookup is kept for the life of the isolate.
let genreCache = null;

class Upstream extends Error {}

async function tmdb(env, path, params = {}) {
  const url = new URL(TMDB + path);
  for (const [k, v] of Object.entries({ language: 'en-US', ...params })) url.searchParams.set(k, String(v));
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${env.TMDB_READ_ACCESS_TOKEN}`, Accept: 'application/json' },
  });
  if (!res.ok) throw new Upstream(`TMDB ${res.status}`);
  return res.json();
}

async function genres(env) {
  if (genreCache) return genreCache;
  const [movie, tv] = await Promise.all([tmdb(env, '/genre/movie/list'), tmdb(env, '/genre/tv/list')]);
  genreCache = new Map([...movie.genres, ...tv.genres].map((g) => [g.id, g.name]));
  return genreCache;
}

function json(body, status = 200, cache = 'no-store') {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...HEADERS, 'content-type': 'application/json; charset=utf-8', 'cache-control': cache },
  });
}

async function search(env, q) {
  const [data, byId] = await Promise.all([tmdb(env, '/search/multi', { query: q, include_adult: false, page: 1 }), genres(env)]);
  const results = data.results
    .filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
    .map((r) => normalizeTitle(r, r.media_type, byId))
    .filter(Boolean);
  return json({ results }, 200, 'private, max-age=300');
}

async function pool(env, kind) {
  const [data, byId] = await Promise.all([
    tmdb(env, `/discover/${kind}`, { sort_by: 'vote_average.desc', 'vote_count.gte': 1000, include_adult: false, page: 1 }),
    genres(env),
  ]);
  const results = data.results.map((r) => normalizeTitle(r, kind, byId)).filter(Boolean);
  return json({ results }, 200, 'public, max-age=3600');
}

async function handleApi(url, env) {
  const configured = Boolean(env.TMDB_READ_ACCESS_TOKEN);
  if (url.pathname === '/api/status') return json({ configured }, 200, 'public, max-age=60');
  if (!configured) return json({ error: 'not_configured' }, 503);

  try {
    if (url.pathname === '/api/search') {
      const q = (url.searchParams.get('q') ?? '').trim();
      if (q.length < 2 || q.length > 80) return json({ error: 'bad_query' }, 400);
      return await search(env, q);
    }
    if (url.pathname === '/api/pool') {
      const kind = url.searchParams.get('type');
      if (!KINDS.has(kind)) return json({ error: 'bad_type' }, 400);
      return await pool(env, kind);
    }
  } catch (err) {
    if (err instanceof Upstream) return json({ error: 'upstream' }, 502);
    throw err;
  }
  return json({ error: 'not_found' }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405);
      return handleApi(url, env);
    }
    const res = await env.ASSETS.fetch(request);
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(HEADERS)) out.headers.set(k, v);
    return out;
  },
};
