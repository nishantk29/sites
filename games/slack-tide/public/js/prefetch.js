// Hover and touch prefetch for same-origin pages (docs/design-standard.md, "Speed"). Source of truth: packages/game-kit/prefetch.js.
// `npm run sync-kit` copies it to each template game's public/js/prefetch.js; never edit a copy. play.js imports it, so every
// game that loads the play helpers gets this with no page change. Progressive: it adds <link rel="prefetch"> hints only, so a
// browser without support, or with data saver on, just navigates as before.
//
// Only a plain GET page link is prefetched: same origin, no query string, not /api/, not an add/remove/action link, not a
// download, not a new-tab link, not a hash on the current page, and not opted out with data-no-prefetch.

// Returns true when the anchor's href is a plain same-origin page worth prefetching. Pure, so node can test it.
export function prefetchTarget(href, { origin, here = origin, attrs = {} } = {}) {
  if (!href || attrs.download != null || attrs.target || attrs['data-no-prefetch'] != null || attrs['data-action']) return null;
  let url;
  try { url = new URL(href, here); } catch { return null; }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  if (url.origin !== origin) return null;
  if (url.search) return null;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/ws/')) return null;
  if (/(^|\/)(add|remove|delete|join|leave|logout|signout)(\/|$)/i.test(url.pathname)) return null;
  if (url.pathname === new URL(here).pathname && url.hash) return null;
  if (/\.(png|jpe?g|gif|webp|svg|css|js|json|xml|pdf|zip|woff2?)$/i.test(url.pathname)) return null;
  return url.origin + url.pathname;
}

// Wires the hover / touch listener once per document. Returns a teardown for tests.
export function linkHints(doc = globalThis.document, win = globalThis) {
  if (!doc || !win) return () => {};
  const conn = win.navigator?.connection;
  if (conn?.saveData || /(^|-)2g$/.test(conn?.effectiveType || '')) return () => {};
  const done = new Set();
  const origin = win.location.origin;
  const here = win.location.href;
  const onIntent = (event) => {
    const a = event.target?.closest?.('a[href]');
    if (!a) return;
    const attrs = {};
    for (const name of ['download', 'target', 'data-no-prefetch', 'data-action']) if (a.hasAttribute(name)) attrs[name] = a.getAttribute(name);
    const target = prefetchTarget(a.getAttribute('href'), { origin, here, attrs });
    if (!target || done.has(target)) return;
    done.add(target);
    const link = doc.createElement('link');
    link.rel = 'prefetch';
    link.as = 'document';
    link.href = target;
    doc.head.appendChild(link);
  };
  const opts = { passive: true, capture: true };
  doc.addEventListener('pointerenter', onIntent, opts);
  doc.addEventListener('touchstart', onIntent, opts);
  return () => {
    doc.removeEventListener('pointerenter', onIntent, opts);
    doc.removeEventListener('touchstart', onIntent, opts);
  };
}

if (typeof document !== 'undefined' && typeof window !== 'undefined') linkHints(document, window);
