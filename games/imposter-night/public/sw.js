// Offline cache so the pass-the-phone game works with no signal. VERSION stays 'dev' here: the deploy build (scripts/stamp-assets.mjs) stamps a content hash into dist/public/sw.js.
// Rooms need the network: /api/* and /ws/* never touch the cache. Pages and scripts are network-first, cached copy offline.
const VERSION = 'dev';
const CACHE = `imposter-night-${VERSION}`;
const FILES = ['/', '/styles.css', '/family.css', '/fonts/geist-var.woff2', '/icons/favicon.svg', '/icons/favicon-dark.svg', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png', '/404.html', '/manifest.webmanifest', '/help.html', '/credits.html', '/signature.css', '/fonts/instrument-serif-400.woff2',
  '/js/app.js', '/js/board.js', '/js/dom.js', '/js/engine.js', '/js/home.js', '/js/play.js', '/js/prefetch.js', '/js/egg.js', '/js/mascot.js', '/js/room.js', '/js/shapes.js', '/js/store.js', '/js/words.js',
  '/rooms/client.js', '/rooms/core.js', '/rooms/device.js', '/rooms/lobby.js', '/rooms/views.js', '/rooms/net.js', '/rooms/qr.js', '/rooms/rooms.css', '/icons/icon-maskable-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('imposter-night-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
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
