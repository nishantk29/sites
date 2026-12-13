// Manuals: search the catalog and download official PDFs under a proper file name.
// The only route that touches another site is /dl/<brand>/<model>/<doc>. It is keyed on the catalog,
// never on a URL from the request, so it cannot be used as an open proxy.
import catalog from './generated/catalog.js';
import { prepare, search, suggest } from './lib/search.js';
import { contentDisposition } from './lib/names.js';
import { fetchPdf } from './lib/pdf.js';
import { findElsewhere } from './lib/notice.js';
import * as pages from './render.js';

const prepared = prepare(catalog);
const byKey = new Map(catalog.map((e) => [`${e.brandSlug}/${e.modelSlug}`, e]));
const brands = [...catalog.reduce((m, e) => m.set(e.brandSlug, { slug: e.brandSlug, name: e.brand, count: (m.get(e.brandSlug)?.count ?? 0) + 1 }), new Map()).values()]
  .sort((a, b) => a.name.localeCompare(b.name));

const SECURITY = {
  'content-security-policy': "default-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; script-src 'self' 'sha256-LaPaXAXJboHhPNymSWcCLV6DEes6uOAUS3MjhOEK6WE=' https://static.cloudflareinsights.com; connect-src 'self' https://cloudflareinsights.com; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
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

function html(markup, status = 200) {
  return secure(new Response(markup, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } }));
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
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });
    }
    const url = new URL(request.url);
    const parts = segments(url.pathname);
    if (!parts) return html(pages.notFound(), 404);
    const [a, b, c, d] = parts;

    if (!a) return html(pages.home({ entries: catalog, brands }));
    if (a === 'search' && parts.length === 1) {
      const q = (url.searchParams.get('q') ?? '').trim().slice(0, 100);
      const hits = search(prepared, q);
      const elsewhere = hits.length ? [] : await findElsewhere(q);
      return html(pages.results({ q, hits, suggestions: hits.length ? [] : suggest(prepared, q), elsewhere }));
    }
    if (a === 'help' && parts.length === 1) return html(pages.help());
    if (a === 'brands' && parts.length === 1) return html(pages.brandsPage({ brands }));
    if (a === 'b' && b && parts.length === 2) {
      const models = catalog.filter((e) => e.brandSlug === b);
      return models.length ? html(pages.brandPage({ name: models[0].brand, slug: b, models })) : html(pages.notFound(), 404);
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
  },
};
