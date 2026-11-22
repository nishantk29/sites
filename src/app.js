// Request handling, built from a list of politicians so tests can supply
// their own registry. src/worker.js wires in the generated registry.
import { renderAboutScore, renderIndex, renderMethodology, renderNotFound, renderTracker } from './render.js';
import { readFilters } from './filters.js';
import { handleReview } from './review.js';
import { runJob } from './job.js';
import { handleIngest } from './ingest.js';

const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-frame-options': 'DENY',
  'content-security-policy': "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self' https://static.cloudflareinsights.com; font-src 'self'; connect-src 'self' https://cloudflareinsights.com; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
};

const html = (body, status = 200, extra = {}) =>
  new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300', ...SECURITY_HEADERS, ...extra } });

/**
 * politicians: data files. seats: data/seats files (for the comparison).
 * zips + boroughs: NYC geo data for the home page lookup and map.
 */
export function createApp(politicians, { seats = [], zips = [], boroughs = null } = {}) {
  const byId = new Map(politicians.map((p) => [p.id, p]));
  const notFound = () => html(renderNotFound(politicians), 404, { 'cache-control': 'no-cache' });

  async function fetch(request, env = {}) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === '/review' || path === '/review.json' || path.startsWith('/review/')) {
      const res = await handleReview(request, env, politicians, url);
      for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.headers.set(k, v);
      return res;
    }
    if (path === '/ingest' || path.startsWith('/ingest/')) {
      const res = await handleIngest(request, env);
      for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.headers.set(k, v);
      return res;
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });
    }
    if (path === '/') {
      const sp = url.searchParams;
      return html(renderIndex(politicians, { q: sp.get('q') || '', zip: sp.get('zip') || '', address: sp.get('address') || '', zips, boroughs }));
    }
    if (path === '/about-the-score/') return html(renderAboutScore(politicians));
    if (path === '/about-the-score') return Response.redirect(new URL('/about-the-score/', url).toString(), 301);
    if (path === '/methodology/') return html(renderMethodology(politicians));
    if (path === '/methodology') return Response.redirect(new URL('/methodology/', url).toString(), 301);

    const m = /^\/([a-z0-9-]+)(\/(?:data\.json)?)?$/.exec(path);
    if (m && byId.has(m[1])) {
      const p = byId.get(m[1]);
      if (!m[2]) return Response.redirect(new URL(`/${p.id}/${url.search}`, url).toString(), 301);
      if (m[2] === '/data.json') {
        return new Response(JSON.stringify(p, null, 2), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300', 'access-control-allow-origin': '*', ...SECURITY_HEADERS } });
      }
      return html(renderTracker(p, readFilters(url.searchParams, p), { seats, politicians }));
    }

    if (env.ASSETS && /\.[a-z0-9]+$/i.test(path)) {
      const res = await env.ASSETS.fetch(request);
      if (res.status !== 404) return res;
    }
    return notFound();
  }

  async function scheduled(_event, env, ctx) {
    const job = runJob({ env, politicians });
    if (ctx?.waitUntil) ctx.waitUntil(job);
    return job;
  }

  return { fetch, scheduled };
}
