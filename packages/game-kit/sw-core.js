// Shared service-worker logic. Not loaded on its own: scripts/sync-sw.mjs pastes it under each app's
// VERSION / PREFIX / CACHE / SHELL / PRECACHE constants, so every app's public/sw.js runs the same code.
// Edit it here, run `npm run sync-sw`, commit the copies (scripts/sw-sync.test.mjs fails when a copy drifts).
//
// Policy (owner goal: playable on a very slow or absent connection, Nishant 2026-12-17):
// - A cached page, stylesheet or script is answered from the cache at once, whatever the network is doing, then
//   revalidated in the background (at most every 2 s per path). The refreshed copy is used on the next visit.
// - Anything not cached goes to the network, capped at NET_CAP ms for the response to start. Past the cap a
//   navigation gets the cached home page (or a plain offline page) and anything else a network error.
// - A new build installs in the background and takes over at the next launch. It never reloads an open window,
//   so a round in progress is never interrupted.
// - /api/* and /ws/* are live and never touch the cache.
const NET_CAP = 3000;
const OFFLINE_HTML = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline</title><body style="font:16px system-ui;padding:2rem"><h1>You are offline</h1><p>Open this page once with a connection and it will work offline.</p>';

const isLive = (url) => url.pathname.startsWith('/api/') || url.pathname.startsWith('/ws/');
// A redirected response cannot answer a navigation, so only plain 200s are stored.
const storable = (res) => res && res.ok && res.status === 200 && !res.redirected && res.type === 'basic';
// Pages may be listed as /help.html or /help, and /index.html is /.
const keysFor = (p) => {
  const ks = [p];
  if (p === '/index.html') ks.push('/');
  else if (p.endsWith('.html')) ks.push(p.slice(0, -5));
  else if (p !== '/' && !/\.[a-z0-9]+$/i.test(p)) ks.push(p + '.html');
  return ks;
};
async function lookup(path) {
  const cache = await caches.open(CACHE);
  for (const k of keysFor(path)) { const hit = await cache.match(k); if (hit) return hit; }
  return null;
}
const save = (key, res) => { if (storable(res)) caches.open(CACHE).then((c) => c.put(key, res)).catch(() => {}); };
// `target` is a Request or a path. The cap is for the response to start; once headers arrive the body streams as slowly as it must.
function timed(target, init, ms) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  return fetch(target, { ...init, signal: ac.signal }).finally(() => clearTimeout(t));
}

self.addEventListener('install', (event) => {
  // No skipWaiting: a new build waits and takes over at the next launch, never under an open round.
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // One file at a time, so a single missing file never blocks the install. A /x.html entry is fetched as /x
    // first, because the asset server redirects /x.html to /x and a redirected response is never stored.
    await Promise.allSettled(PRECACHE.map(async (p) => {
      const tries = p.endsWith('.html') && p !== '/index.html' ? [p.slice(0, -5), p] : [p];
      for (const t of tries) {
        try { const res = await fetch(t, { cache: 'reload' }); if (storable(res)) { await cache.put(p, res); return; } } catch { /* try the next */ }
      }
    }));
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // Each app has its own origin, so every other cache here is an older build's (some were named without PREFIX).
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'skip-waiting') self.skipWaiting(); // only if a page asks, e.g. from an update prompt
});

const lastCheck = new Map(); // path -> ms; one background check per path per 2 s, so a burst of loads is one request each
const REVALIDATE = /(^\/$|\.(?:html|css|m?js|json|webmanifest)$|^\/[^.]*$)/;
function revalidate(path) {
  if (!REVALIDATE.test(path) || Date.now() - (lastCheck.get(path) || 0) < 2000) return Promise.resolve();
  lastCheck.set(path, Date.now());
  return timed(path, { cache: 'no-cache' }, 20000).then((res) => save(path, res)).catch(() => lastCheck.delete(path));
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || isLive(url)) return; // network only
  const path = url.pathname === '/index.html' ? '/' : url.pathname;
  event.respondWith((async () => {
    const hit = await lookup(path);
    if (hit) { event.waitUntil(revalidate(path)); return hit; }
    try {
      const res = await timed(req, {}, NET_CAP);
      save(path, res.clone());
      return res;
    } catch {
      if (req.mode !== 'navigate') return Response.error();
      return (await lookup(SHELL)) || new Response(OFFLINE_HTML, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } });
    }
  })());
});
