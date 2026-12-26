// Manuals: search the catalog and download official PDFs under a proper file name.
// The only route that touches another site is /dl/<brand>/<model>/<doc>. It is keyed on the catalog,
// never on a URL from the request, so it cannot be used as an open proxy.
import catalog from './generated/catalog.js';
import { prepare, search, suggest, exactModel, matchBrands } from './lib/search.js';
import { contentDisposition } from './lib/names.js';
import { fetchPdf } from './lib/pdf.js';
import { findElsewhere } from './lib/notice.js';
import * as pages from './render.js';
import { howBySlug, howTitle } from './how.js';
import { libraryResults, readPage } from './library-pages.js';
import { findInLibrary, brandDocs, brandJumps } from './lib/library.js';
import { kindQuery } from './lib/kind-query.js';
import { kindBySlug, kindOfCategory } from './lib/kinds.js';
import { libraryDirectory, mergeBrands, typeSummary, kindSummary } from './lib/directory.js';
import { bestPlace } from './lib/elsewhere.js';
import { GROUPS, LETTERS, groupOf, letterOf } from './groups.js';
import { themeCookie, THEME_COOKIE, THEME_DOMAIN } from '../../../packages/foundation/theme.mjs';
import { footballPage, isFootball } from './football.js';
import { inLanguage, WORDS, PAGES } from './i18n.js';

const prepared = prepare(catalog);
const byKey = new Map(catalog.map((e) => [`${e.brandSlug}/${e.modelSlug}`, e]));
const brands = [...catalog.reduce((m, e) => m.set(e.brandSlug, { slug: e.brandSlug, name: e.brand, count: (m.get(e.brandSlug)?.count ?? 0) + 1 }), new Map()).values()]
  .sort((a, b) => a.name.localeCompare(b.name));

const brandsOf = (entries) => brands.filter((b) => entries.some((e) => e.brandSlug === b.slug))
  .map((b) => ({ ...b, count: entries.filter((e) => e.brandSlug === b.slug).length }));
const PAGE_SIZE = 40;

// The explainer that goes with a kind of device, when there is one ("How a dishwasher works").
const HOW_OF_KIND = { laundry: 'washing-machine', refrigerators: 'refrigerator', dishwashers: 'dishwasher', televisions: 'television', 'espresso-machine': 'espresso-machine', vacuums: 'vacuum-cleaner', cameras: 'camera', computers: 'laptop', phones: 'smartphone', watches: 'smartwatch', 'air-conditioners': 'air-conditioner', printers: 'inkjet-printer', network: 'wifi-router', cooking: 'oven', 'portable-audio': 'headphones', consoles: 'game-console', 'video-players': 'disc-player' };
const howLink = (kind) => { const h = howBySlug(HOW_OF_KIND[kind]); return h ? { href: `/how/${h.slug}`, title: `${howTitle(h)} →` } : null; };

// The type and brand filters on a result list, and which page of it to show.
function narrow(hits, params) {
  const type = params.get('type') ?? '', brand = params.get('brand') ?? '';
  const kept = hits.filter((e) => (!type || groupOf(e).slug === type) && (!brand || e.brandSlug === brand));
  const count = (list, value) => list.filter(value).length;
  const types = GROUPS.map((g) => ({ value: g.slug, name: g.name, count: count(kept, (e) => groupOf(e) === g) })).filter((o) => o.count);
  const byBrand = brandsOf(kept).map((b) => ({ value: b.slug, name: b.name, count: b.count })).slice(0, 12);
  const total = kept.length;
  const last = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(last, Math.max(1, Math.trunc(Number(params.get('page'))) || 1));
  return { hits: kept.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), total, page, pages: last, filters: { types, brands: byBrand }, chosen: { type, brand } };
}

const SECURITY = {
  'content-security-policy': "default-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; script-src 'self' https://static.cloudflareinsights.com; connect-src 'self' https://cloudflareinsights.com; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'strict-transport-security': 'max-age=31536000',
};

function secure(res) {
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(SECURITY)) if (!out.headers.has(k)) out.headers.set(k, v);
  return out;
}

// The light/dark choice is the family's `theme` cookie (packages/foundation/theme.mjs). This site has no header button
// and no inline script: the Worker reads the cookie and writes data-theme on <html>, so there is no flash and no CSP hash.
function themeOf(request) {
  return /(?:^|;\s*)theme=(light|dark)(?:;|$)/.exec(request.headers.get('cookie') ?? '')?.[1] ?? null;
}

// The Set-Cookie value for a choice: light or dark for a year, or (automatic) the cookie removed. On the live host it is
// the cookie every hatethespurs site shares; anywhere else it belongs to that host alone.
function themeSetCookie(value, url) {
  const secureFlag = url.protocol === 'https:';
  if (value === 'light' || value === 'dark') return themeCookie(value, url.hostname, secureFlag);
  const dom = /(^|\.)hatethespurs\.com$/.test(url.hostname) ? `; Domain=${THEME_DOMAIN}` : '';
  return `${THEME_COOKIE}=${dom}; Path=/; Max-Age=0; SameSite=Lax${secureFlag ? '; Secure' : ''}`;
}

// The family's Text size choice is a `text` cookie, shared the same way. "standard" removes it.
function textOf(request) {
  return /(?:^|;\s*)text=(large|largest)(?:;|$)/.exec(request.headers.get('cookie') ?? '')?.[1] ?? null;
}

function textSetCookie(value, url) {
  const dom = /(^|\.)hatethespurs\.com$/.test(url.hostname) ? `; Domain=${THEME_DOMAIN}` : '';
  const big = value === 'large' || value === 'largest';
  return `text=${big ? value : ''}${dom}; Path=/; Max-Age=${big ? 31536000 : 0}; SameSite=Lax${url.protocol === 'https:' ? '; Secure' : ''}`;
}

// One place puts the size on <html>, whichever page it is.
async function sized(response, text) {
  if (!text || !response.headers.get('content-type')?.startsWith('text/html')) return response;
  return new Response((await response.text()).replace('<html ', `<html data-text="${text}" `), response);
}

// Old brand slug -> the slug it is filed under now. Add a line whenever a brand in data/catalog is renamed.
const MOVED_BRANDS = { rekordbox: 'alphatheta' };

function redirect(location, headers = {}) {
  return secure(new Response(null, { status: 303, headers: { location, 'cache-control': 'no-store', ...headers } }));
}

async function saveSettings(request, url) {
  let choice = '', text = null;
  try {
    const form = await request.formData();
    choice = String(form.get('theme') ?? '');
    text = form.get('text');
  } catch {
    // Not a form: fall through to the 400 below.
  }
  if (!['auto', 'light', 'dark'].includes(choice)) return new Response('Pick Automatic, Light or Dark.', { status: 400 });
  const response = redirect('/settings?saved=1', { 'set-cookie': themeSetCookie(choice, url) });
  if (text !== null) response.headers.append('set-cookie', textSetCookie(text, url));
  return response;
}

function segments(pathname) {
  try {
    return pathname.split('/').filter(Boolean).map(decodeURIComponent);
  } catch {
    return null;
  }
}

async function serve(request, entry, doc, inline) {
  const result = await fetchPdf(doc.url);
  if (!result.ok) {
    // The maker's server said no (or sent something that isn't a PDF). Send the visitor to the maker's file instead of showing an error.
    return new Response(null, { status: 302, headers: { location: doc.url, 'cache-control': 'no-store', 'x-manuals-fallback': result.reason } });
  }
  const filename = pages.fileNameFor(entry, doc);
  const headers = {
    'content-type': 'application/pdf',
    'content-disposition': contentDisposition(filename, inline),
    'cache-control': 'public, max-age=3600',
    'x-content-type-options': 'nosniff',
  };
  if (result.length) headers['content-length'] = String(result.length);
  const head = request.method === 'HEAD';
  if (head) result.body.cancel().catch(() => {});
  return new Response(head ? null : result.body, { status: 200, headers });
}

export default {
  async fetch(request, env) {
    return sized(await respond(request, env), textOf(request));
  },
};

async function respond(request, env) {
  const url = new URL(request.url);
  if (request.method === 'POST' && url.pathname === '/settings') return saveSettings(request, url);
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });
  }
  const theme = themeOf(request);
  // Pages differ by the theme cookie, so a shared cache must not hand one visitor's theme to another.
  const html = (spec, status = 200) => secure(new Response(pages.page(spec, theme), { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', vary: 'Cookie' } }));
  const parts = segments(url.pathname);
  if (!parts) return html(pages.notFound(), 404);
  // A language code in front of the front page or the help page: the same page in that language.
  const code = Object.hasOwn(WORDS, parts[0] ?? '') ? parts[0] : 'en';
  const fixed = `/${parts.slice(code === 'en' ? 0 : 1).join('/')}`;
  const [a, b, c, d] = parts;

  if (a === 'count.json' && parts.length === 1) {
    const hit = await globalThis.caches?.default.match(request).catch(() => null);
    if (hit) return secure(hit);
  }
  // One directory: the catalog and the library's index, joined (src/lib/directory.js).
  const lib = await libraryDirectory(env.DB);
  const everyBrand = mergeBrands(brands, lib);

  if (PAGES.includes(fixed)) {
    const spec = fixed === '/' ? pages.home({ entries: catalog, brands: everyBrand, library: lib.total ? lib : null, types: typeSummary(GROUPS, catalog, groupOf, lib) }) : pages.help();
    return secure(new Response(inLanguage(pages.page(spec, theme), fixed, code), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', vary: 'Cookie' } }));
  }
  // The size of the collection, for the hub's front page to show. Public numbers, so any page may read them.
  // Kept at the edge for an hour so the hub's every visit does not cost the database a read.
  if (a === 'count.json' && parts.length === 1) {
    if (!lib.total) return secure(new Response(null, { status: 503, headers: { 'cache-control': 'no-store' } }));
    const res = new Response(JSON.stringify({ words: pages.sizeWords(lib, catalog, everyBrand) }), { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=3600', 'access-control-allow-origin': '*' } });
    try { await globalThis.caches?.default.put(request, res.clone()); } catch {}
    return secure(res);
  }
  if (a === 'search' && parts.length === 1) {
    const q = (url.searchParams.get('q') ?? '').trim().slice(0, 100);
    if (isFootball(q) && url.searchParams.get('only') !== 'manuals') return html(footballPage());
    // A query that is exactly one model, or exactly one brand, goes straight to its page.
    const one = exactModel(prepared, q);
    if (one) return redirect(`/m/${one.brandSlug}/${one.modelSlug}`);
    const named = matchBrands(everyBrand, q);
    if (named.length === 1 && named[0].exact) return redirect(`/b/${named[0].slug}`);
    const wanted = kindQuery(everyBrand, q);
    if (wanted) {
      const group = kindBySlug(wanted.kind).group;
      const here = kindSummary(group, catalog, groupOf, lib, (e) => kindOfCategory(e.category)).find((k) => k.slug === wanted.kind);
      if (wanted.brand && here?.brands.has(wanted.brand)) return redirect(`/b/${wanted.brand}?kind=${wanted.kind}`);
      if (!wanted.brand && here) return redirect(`/t/${group}/${wanted.kind}`);
    }
    const hits = search(prepared, q);
    // No catalog model: the imported library (once its database is bound), or the right place for a car and the like.
    if (q && !hits.length && (env.DB || bestPlace(q))) return secure(await libraryResults(q, { db: env.DB, theme }));
    // A catalog model also shows the library's files for it.
    const library = q && hits.length && env.DB ? await findInLibrary(env.DB, q).catch(() => []) : [];
    const found = hits.length || named.length;
    const elsewhere = found ? [] : await findElsewhere(q);
    const list = narrow(hits, url.searchParams);
    const filtered = list.chosen.type || list.chosen.brand;
    return html(pages.results({ q, ...list, brands: filtered ? [] : named, suggestions: found ? [] : suggest(prepared, q), elsewhere, library }));
  }
  if (a === 'read' && b && parts.length === 2) {
    const res = await readPage(b, { db: env.DB, theme });
    return res ? secure(res) : html(pages.notFound(), 404);
  }
  // The library's own brand list moved into the one directory: old /library/<brand> links go to /b/<brand>.
  if (a === 'library' && b && parts.length === 2) {
    return secure(new Response(null, { status: 301, headers: { location: `/b/${encodeURIComponent(b)}${url.search}` } }));
  }
  if (a === 'how' && parts.length === 1) return html(pages.howIndex());
  if (a === 'how' && parts.length === 2) {
    const how = howBySlug(b);
    return how ? html(pages.how(how, catalog.filter((e) => how.categories.includes(e.category)))) : html(pages.notFound(), 404);
  }
  if (a === 'settings' && parts.length === 1) return html(pages.settings({ theme, text: textOf(request), saved: url.searchParams.has('saved') }));
  if (a === 'brands' && parts.length === 1) return html(pages.brandsPage({ brands: everyBrand }));
  if (a === 'brands' && parts.length === 2 && LETTERS.includes(b) && everyBrand.some((x) => letterOf(x.name) === b)) return html(pages.brandsPage({ brands: everyBrand, letter: b }));
  if (a === 't' && (parts.length === 2 || parts.length === 3)) {
    const group = GROUPS.find((g) => g.slug === b);
    const summary = group ? typeSummary(GROUPS, catalog, groupOf, lib).get(group.slug) : null;
    if (!summary?.count) return html(pages.notFound(), 404);
    const kinds = kindSummary(group.slug, catalog, groupOf, lib, (e) => kindOfCategory(e.category)).map((k) => ({ ...k, label: kindBySlug(k.slug)?.label ?? 'Other' }));
    if (parts.length === 2) {
      const entries = catalog.filter((e) => groupOf(e) === group);
      const inType = [...summary.brands.values()].sort((x, y) => x.name.localeCompare(y.name));
      return html(pages.typePage({ group, kinds, entries, brands: inType, count: summary.count }));
    }
    // /t/<group>/<kind>; "other" is the part of the group not yet sorted into a kind.
    const want = c === 'other' ? '' : c;
    const kind = kinds.find((k) => k.slug === want);
    if (!kind || (want && !kindBySlug(want))) return html(pages.notFound(), 404);
    const entries = catalog.filter((e) => groupOf(e) === group && (kindOfCategory(e.category) ?? '') === want);
    const brandsHere = [...kind.brands.values()].sort((x, y) => x.name.localeCompare(y.name));
    const info = want ? kindBySlug(want) : { slug: 'other', label: `Other ${group.name.toLowerCase()}`, tip: '' };
    return html(pages.kindPage({ group, kind: { ...info, slug: want ? want : 'other' }, brands: brandsHere, entries, count: kind.count, how: howLink(want) }));
  }
  // A brand that was renamed keeps its old links: brand, model, download and view paths all move for good.
  if (['b', 'm', 'dl', 'v'].includes(a) && MOVED_BRANDS[b]) {
    return secure(new Response(null, { status: 301, headers: { location: `/${[a, MOVED_BRANDS[b], ...parts.slice(2)].join('/')}${url.search}` } }));
  }
  if (a === 'b' && b && parts.length === 2) {
    const mine = lib.brands.find((x) => x.slug === b);
    const asked = String(url.searchParams.get('kind') ?? '').slice(0, 40);
    const want = asked === 'other' ? '' : asked;
    const kindInfo = asked && (asked === 'other' || kindBySlug(asked)) ? { slug: asked, label: asked === 'other' ? 'Not sorted into a kind yet' : kindBySlug(asked).label } : null;
    const models = catalog.filter((e) => e.brandSlug === b && (!kindInfo || (kindOfCategory(e.category) ?? '') === want));
    const after = String(url.searchParams.get('after') ?? '').slice(0, 200);
    const library = mine && env.DB ? await brandDocs(env.DB, b, after, 50, kindInfo ? want : null).catch(() => null) : null;
    if (!models.length && !library?.rows.length && !kindInfo) return html(pages.notFound(), 404);
    if (!models.length && !library?.rows.length && !catalog.some((e) => e.brandSlug === b) && !mine) return html(pages.notFound(), 404);
    // The kinds this brand makes: library rows by their stored kind, catalog models by their category.
    const tally = new Map();
    for (const r of lib.brandKinds.get(b) ?? []) tally.set(r.device, (tally.get(r.device) ?? 0) + r.n);
    for (const e of catalog.filter((x) => x.brandSlug === b)) { const k = kindOfCategory(e.category) ?? ''; tally.set(k, (tally.get(k) ?? 0) + 1); }
    const kinds = [...tally].map(([slug, count]) => ({ slug, count, label: kindBySlug(slug)?.label ?? 'Not sorted into a kind yet' })).sort((x, y) => (x.slug === '') - (y.slug === '') || y.count - x.count);
    const jumps = mine && env.DB && (kindInfo ? (tally.get(want) ?? 0) : mine.n) > 50 ? await brandJumps(env.DB, b, kindInfo ? want : null).catch(() => []) : [];
    const shown = kindInfo ? (tally.get(want) ?? 0) : (models.length + (mine?.n ?? 0));
    return html(pages.brandPage({ name: catalog.find((e) => e.brandSlug === b)?.brand ?? mine.name, slug: b, models: after ? [] : models, library: library && { ...library, after }, docs: kindInfo ? Math.max(0, shown - models.length) : (mine?.n ?? 0), kinds, kind: kindInfo, jumps, all: catalog.filter((e) => e.brandSlug === b).length + (mine?.n ?? 0) }));
  }
  if (a === 'm' && b && c && parts.length === 3) {
    const entry = byKey.get(`${b}/${c}`);
    return entry ? html(pages.model(entry)) : html(pages.notFound(), 404);
  }
  if ((a === 'dl' || a === 'v') && parts.length === 4) {
    // /v/ opens the PDF in the browser's own viewer; /dl/ saves it. Same file, same name, same catalog-only rule.
    const entry = byKey.get(`${b}/${c}`);
    const doc = entry?.docs.find((x) => x.slug === d);
    return doc ? secure(await serve(request, entry, doc, a === 'v')) : html(pages.notFound(), 404);
  }

  const asset = await env.ASSETS.fetch(request);
  if (asset.status === 404) return html(pages.notFound(), 404);
  return secure(asset);
}
