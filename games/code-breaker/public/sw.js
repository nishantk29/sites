// Service worker. Edit this file, then run `node scripts/stamp-sw.mjs` (it rewrites VERSION and PRECACHE).
// - CSS and JS: network-first (cache only offline). Fonts, icons, images: cache-first from a versioned cache.
// - Navigations: network-first, falling back to the cached app shell, so the game works offline.
// VERSION is a content hash of every precached file, so it changes whenever a file does.
const VERSION = 'c9e3ecac8d';
const PREFIX = 'code-breaker-';
const CACHE = PREFIX + VERSION;

const SHELL = '/';
const PRECACHE = [
  '/credits.html',
  '/family.css',
  '/fonts/LICENSE-geist.txt',
  '/fonts/LICENSE-instrument-serif.txt',
  '/fonts/geist-var.woff2',
  '/fonts/instrument-serif-400.woff2',
  '/help.html',
  '/icons/apple-touch-icon.png',
  '/icons/favicon-32.png',
  '/icons/favicon-dark.svg',
  '/icons/favicon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/',
  '/js/app.js',
  '/js/dossiers.js',
  '/js/egg.js',
  '/js/engine.js',
  '/js/faq.js',
  '/js/home.js',
  '/js/pegs.js',
  '/js/play.js',
  '/js/prefetch.js',
  '/manifest.webmanifest',
  '/signature.css',
  '/styles.css',
];

// A redirected response cannot answer a navigation, so only plain 200s are stored.
const storable = (res) => res && res.ok && res.status === 200 && !res.redirected && res.type === 'basic';

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // One file at a time, so a single missing file never blocks the install.
    await Promise.allSettled(PRECACHE.map(async (path) => {
      const res = await fetch(path, { cache: 'reload' });
      if (storable(res)) await cache.put(path, res);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        return await fetch(req);
      } catch {
        const cache = await caches.open(CACHE);
        return (await cache.match(SHELL)) || new Response('Offline', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } });
      }
    })());
    return;
  }

  // CSS and JS: network-first (revalidated), cache only when offline, so a deploy's HTML, CSS and JS always arrive as one
  // build. Cache-first here painted new HTML with the previous build's CSS/JS until the new worker took over.
  if (/\.(css|js|mjs|webmanifest)$/.test(url.pathname)) {
    event.respondWith((async () => {
      try {
        const res = await fetch(req, { cache: 'no-cache' });
        if (storable(res)) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(url.pathname, copy)); }
        return res;
      } catch {
        return (await caches.match(url.pathname)) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req);
    if (hit) return hit;
    const res = await fetch(req);
    if (storable(res)) cache.put(req, res.clone());
    return res;
  })());
});
