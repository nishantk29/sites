// Offline cache so the game works with no signal. Keep VERSION as 'dev' here: the deploy build (scripts/stamp-assets.mjs) stamps a content hash into dist/public/sw.js.
const VERSION = 'dev';
const FILES = ['/', '/styles.css', '/family.css', '/js/app.js', '/js/dice.js', '/js/online.js', '/js/qr.js', '/js/room.js', '/js/rules.js', '/js/table.js',
  '/rooms/client.js', '/rooms/core.js', '/rooms/device.js', '/rooms/lobby.js', '/rooms/views.js', '/rooms/net.js', '/rooms/qr.js', '/rooms/rooms.css',
  '/fonts/geist-var.woff2', '/404.html', '/help.html', '/credits.html', '/signature.css', '/js/home.js', '/js/play.js', '/js/prefetch.js', '/js/egg.js', '/js/mascot.js', '/fonts/instrument-serif-400.woff2', '/icons/favicon.svg', '/icons/favicon-dark.svg', '/manifest.webmanifest', '/icons/apple-touch-icon.png', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/icon-maskable-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // Rooms are live: never answer /api from the cache, or a phone could be told a closed room still exists.
  if (new URL(e.request.url).pathname.startsWith('/api/')) return;
  e.respondWith(
    fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(VERSION).then((c) => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request).then((hit) => hit || caches.match('/')))
  );
});
