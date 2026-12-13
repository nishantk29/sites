// Offline cache so the game works with no signal. Keep VERSION as 'dev' here: the deploy build (scripts/stamp-assets.mjs) stamps a content hash into dist/public/sw.js.
const VERSION = 'dev';
const FILES = ['/', '/styles.css', '/family.css', '/help.html', '/js/app.js', '/js/home.js', '/js/play.js', '/js/prefetch.js', '/js/egg.js', '/js/mascot.js', '/credits.html', '/signature.css', '/fonts/instrument-serif-400.woff2', '/fonts/LICENSE-instrument-serif.txt', '/js/engine.js', '/js/cards.js', '/js/online.js', '/js/room.js',
  '/rooms/client.js', '/rooms/core.js', '/rooms/device.js', '/rooms/lobby.js', '/rooms/views.js', '/rooms/net.js', '/rooms/qr.js', '/rooms/rooms.css',
  '/fonts/geist-var.woff2', '/icons/favicon.svg', '/icons/favicon-dark.svg', '/manifest.webmanifest', '/404.html', '/icons/apple-touch-icon.png', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/icon-maskable-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // Rooms are live: never answer /api from the cache, or a phone could be told a closed room still exists.
  if (/^\/api\//.test(new URL(e.request.url).pathname)) return;
  e.respondWith(
    fetch(e.request).then((res) => {
      // Keep only good answers: a 404 or 5xx during a deploy must not become the offline copy.
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request).then((hit) => hit || caches.match('/')))
  );
});
