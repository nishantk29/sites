// Request handling, built from a list of politicians so tests can supply
// their own registry. src/worker.js wires in the generated registry.
import { parseHomeQuery, renderAboutScore, renderIndex, renderMethodology, renderNotFound, renderTracker } from './render.js';
import { renderCredits, renderIosItem, renderIosTracker, usesIosChrome } from './render-ios.js';
import { canonicalPersonId } from './member-page.js';
import { votesForMember } from './roster-data.js';
import { readFilters } from './filters.js';
import { handleReview } from './review.js';
import { runJob } from './job.js';
import { AUTORATE_CRON, runAutoRate } from './autorate.js';
import { handleIngest } from './ingest.js';
import { handleTestRun } from './test-run.js';
import { withOverlays } from './overlays.js';
import { servePhoto } from './photos.js';

const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-frame-options': 'DENY',
  'content-security-policy': "default-src 'self'; img-src 'self' data: https://unitedstates.github.io; style-src 'self'; script-src 'self' https://static.cloudflareinsights.com; font-src 'self'; connect-src 'self' https://cloudflareinsights.com; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
};

const html = (body, status = 200, extra = {}) =>
  new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300', ...SECURITY_HEADERS, ...extra } });

/**
 * politicians: data files. seats: data/seats files (for the comparison).
 * zips + zctaCd: NYC ZIP list and ZCTA -> House district for the home ZIP lookup.
 */
export function createApp(politicians, { seats = [], zips = [], rosterPeople = [], rosterSeats = [], zctaCd = null, pageData = null } = {}) {
  const basePeople = rosterPeople.length ? rosterPeople : politicians;
  const overlayIds = politicians.map((p) => p.id);
  const people = basePeople;
  const byId = new Map(people.map((p) => [p.id, p]));
  const seatsById = new Map();
  for (const s of rosterSeats) if (s?.id) seatsById.set(s.id, s);
  for (const s of seats) if (s?.id) seatsById.set(s.id, s);
  const allSeats = [...seatsById.values()];
  const notFound = () => html(renderNotFound(people), 404, { 'cache-control': 'no-cache' });

  async function loadAsset(pathname, request, env) {
    if (!env?.ASSETS || !request) return null;
    const u = new URL(request.url);
    u.pathname = pathname;
    u.search = '';
    const res = await env.ASSETS.fetch(new Request(u, { method: 'GET' }));
    if (!res.ok) return null;
    return res.json();
  }

  let votesCache = null;
  async function pagePayload(id, request, env) {
    if (pageData && pageData[id]) return pageData[id];
    const [pos, bills] = await Promise.all([
      loadAsset(`/data/congress/votes-by-member/${id}.json`, request, env),
      loadAsset(`/data/congress/bills-for-member/${id}.json`, request, env),
    ]);
    if (!votesCache) votesCache = await loadAsset('/data/congress/votes.json', request, env);
    const votes = pos && votesCache ? votesForMember(votesCache, { [id]: pos }, id) : [];
    return { votes, bills: bills || null };
  }

  async function fetch(request, env = {}) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === '/review' || path === '/review.json' || path.startsWith('/review/')) {
      const res = await handleReview(request, env, politicians, url);
      for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.headers.set(k, v);
      return res;
    }
    if (path === '/ingest/test-run') {
      const res = await handleTestRun(request, env, politicians);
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
    // Approved overlays (src/overlays.js) are merged per request, so every page reflects them.
    const people = await withOverlays(basePeople, env, overlayIds);
    const byId = new Map(people.map((p) => [p.id, p]));
    const photoMatch = /^\/photo\/([a-z0-9-]+)$/.exec(path);
    if (photoMatch) {
      const photo = await servePhoto(env.QUEUE, photoMatch[1]);
      if (photo) return photo;
      return notFound();
    }
    if (path === '/') {
      return html(renderIndex(people, { ...parseHomeQuery(url.searchParams), zips, zctaCd, isRoster: rosterPeople.length > 0 }));
    }
    if (path === '/about-the-score/') return html(renderAboutScore(people));
    if (path === '/about-the-score') return Response.redirect(new URL('/about-the-score/', url).toString(), 301);
    if (path === '/methodology/') return html(renderMethodology(people));
    if (path === '/methodology') return Response.redirect(new URL('/methodology/', url).toString(), 301);
    if (path === '/credits/') return html(renderCredits(people));
    if (path === '/credits') return Response.redirect(new URL('/credits/', url).toString(), 301);

    const m = /^\/([A-Za-z0-9-]+)(\/(?:data\.json)?)?$/.exec(path);
    const canonical = m ? canonicalPersonId(people, m[1]) : null;
    if (m && canonical) {
      const person = byId.get(canonical);
      if (m[1] !== canonical || !m[2]) return Response.redirect(new URL(`/${person.id}/${url.search}`, url).toString(), 301);
      const extra = await pagePayload(person.id, request, env);
      if (m[2] === '/data.json') {
        const body = { ...person, votes: extra.votes || [], bills: extra.bills || null };
        return new Response(JSON.stringify(body, null, 2), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300', 'access-control-allow-origin': '*', ...SECURITY_HEADERS } });
      }
      if (usesIosChrome(person)) return html(renderIosTracker(person, { seats: allSeats, politicians: people }));
      return html(renderTracker(person, readFilters(url.searchParams, person), { seats: allSeats, politicians: people, votes: extra.votes || [], bills: extra.bills || null }));
    }

    const itemPath = /^\/([A-Za-z0-9-]+)\/([A-Za-z0-9-]+)\/?$/.exec(path);
    if (itemPath) {
      const canonicalItem = canonicalPersonId(people, itemPath[1]);
      if (canonicalItem) {
        const person = byId.get(canonicalItem);
        const item = (person.items || []).find((i) => i.id === itemPath[2]);
        if (item) {
          if (itemPath[1] !== canonicalItem || !path.endsWith('/')) {
            return Response.redirect(new URL(`/${person.id}/${item.id}/`, url).toString(), 301);
          }
          return html(renderIosItem(person, item));
        }
      }
    }

    if (env.ASSETS && /\.[a-z0-9]+$/i.test(path)) {
      const res = await env.ASSETS.fetch(request);
      if (res.status !== 404) return res;
    }
    return notFound();
  }

  // Two crons (wrangler.jsonc): the daily one runs the auto-rating check, any other runs the weekly job.
  async function scheduled(event, env, ctx) {
    const job = event?.cron === AUTORATE_CRON ? runAutoRate({ env, politicians }) : runJob({ env, politicians });
    if (ctx?.waitUntil) ctx.waitUntil(job);
    return job;
  }

  return { fetch, scheduled };
}
