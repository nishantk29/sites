// Request handling, built from a list of politicians so tests can supply
// their own registry. src/worker.js wires in the generated registry.
import { renderCredits, renderIndex, renderItemPage, renderMethodology, renderNotFound, renderPerson, renderSettings } from './render.js';
import { publicPeople } from './visible.js';
import { handleReview } from './review.js';
import { runJob } from './job.js';
import { AUTORATE_CRON, runAutoRate } from './autorate.js';
import { withOverlays } from './overlays.js';
import { GUIDE_SITE } from './guide/render.js';
import { localize, splitLanguage } from './guide/i18n.js';
import { guideRoute } from './guide/routes.js';
import { servePhoto } from './photos.js';

const SECURITY_HEADERS = {
  'strict-transport-security': 'max-age=31536000',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), payment=(), geolocation=()',
  'x-frame-options': 'DENY',
  'content-security-policy': "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self' 'sha256-d1MPocpW1PMnDwX9h24HDS9G21OBIfItLdjxZWh/iHg=' https://static.cloudflareinsights.com; font-src 'self'; connect-src 'self' https://cloudflareinsights.com; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
};

const html = (body, status = 200, extra = {}) =>
  new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', ...SECURITY_HEADERS, ...extra } });

/**
 * politicians: the full data files (the review queue and the crons work on these).
 * checks: data/checks.json, written by scripts/check-records.mjs. Public pages only ever see publicPeople().
 */
export function createApp(politicians, { checks = { items: {} }, guide = null, today = () => new Date().toISOString().slice(0, 10) } = {}) {
  const overlayIds = politicians.map((p) => p.id);
  const notFound = () => html(renderNotFound(guide ? GUIDE_SITE : {}), 404);
  const redirect = (to, url) => Response.redirect(new URL(to, url).toString(), 301);
  const PAGES = { '/methodology': renderMethodology, '/credits': renderCredits, '/settings': renderSettings };
  const MOVED = { '/about-the-score': '/methodology/#score', '/about-the-score/': '/methodology/#score', '/help': '/methodology/', '/help/': '/methodology/' };

  async function fetch(request, env = {}) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === '/review' || path === '/review.json' || path.startsWith('/review/')) {
      const res = await handleReview(request, env, politicians, url);
      for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.headers.set(k, v);
      return res;
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });
    }
    const photoMatch = /^\/photo\/([a-z0-9-]+)$/.exec(path);
    if (photoMatch) {
      const photo = await servePhoto(env.QUEUE, photoMatch[1]);
      if (photo) return photo;
      return notFound();
    }
    // With a guide, the city guide is the public site and the promise pages only forward to it.
    const other = guide ? splitLanguage(path) : null;
    const code = other?.code ?? 'en';
    const asked = other?.path ?? path;
    const route = guide ? guideRoute(guide, asked) : null;
    if (route) {
      if (!route.to) return html(localize(route.body, asked, code));
      // A moved address keeps its language.
      return Response.redirect(new URL(other && route.to.startsWith('/') ? `/${code}${route.to}` : route.to, url).toString(), 302);
    }
    // Approved overlays (src/overlays.js) are merged per request; the public view is cut from the result.
    const people = publicPeople(await withOverlays(politicians, env, overlayIds), checks, today());
    const byId = new Map(people.map((p) => [p.id, p]));

    if (path === '/') return html(renderIndex(people));
    if (MOVED[path]) return redirect(MOVED[path], url);
    const bare = path.replace(/\/$/, '');
    if (PAGES[bare]) return path.endsWith('/') ? html(PAGES[bare](people)) : redirect(`${bare}/`, url);

    const m = /^\/([a-z0-9-]+)(\/(?:data\.json)?)?$/.exec(path);
    const person = m ? byId.get(m[1]) : null;
    if (person) {
      if (!m[2]) return redirect(`/${person.id}/${url.search}`, url);
      if (m[2] === '/data.json') {
        return new Response(JSON.stringify(person, null, 2), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300', 'access-control-allow-origin': '*', ...SECURITY_HEADERS } });
      }
      return html(renderPerson(person));
    }

    const itemPath = /^\/([a-z0-9-]+)\/([A-Za-z0-9-]+)(\/?)$/.exec(path);
    const owner = itemPath ? byId.get(itemPath[1]) : null;
    const item = owner ? owner.items.find((i) => i.id === itemPath[2]) : null;
    if (item) return itemPath[3] ? html(renderItemPage(owner, item)) : redirect(`/${owner.id}/${item.id}/`, url);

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
