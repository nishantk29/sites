// Offline cache so passing the phone works with no signal. VERSION is a content hash of public/ (npm run stamp).
// Rooms need the network: /api/* and /ws/* never touch the cache. Pages and scripts are network-first, cached copy offline.
const VERSION = '28290e9499';
const CACHE = `odd-one-out-${VERSION}`;
const FILES = ['/', '/styles.css', '/family.css', '/fonts/geist-var.woff2', '/icons/favicon.svg', '/manifest.webmanifest', '/pwa-install.js',
  '/js/app.js', '/js/dom.js', '/js/engine.js', '/js/net.js', '/js/online.js', '/js/puzzles.js', '/js/room.js', '/js/store.js', '/js/table.js', '/js/ui.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('odd-one-out-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/') || url.pathname.startsWith('/ws/')) return;
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request).then((hit) => hit || caches.match('/')))
  );
});
