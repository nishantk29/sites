// Offline cache so the one-phone game works with no signal. VERSION stays 'dev' here: the deploy build (scripts/stamp-assets.mjs) stamps a content hash into dist/public/sw.js.
// The starter clues (answers included) are not precached: only a Host's device fetches them, and the fetch handler below keeps that copy for offline.
// Rooms need the network: /api/* and /ws/* never touch the cache. Pages and scripts are network-first, cached copy offline.
const VERSION = 'dev';
const CACHE = `clue-board-${VERSION}`;
const FILES = ['/', '/styles.css', '/family.css', '/fonts/geist-var.woff2', '/icons/favicon.svg', '/icons/favicon-dark.svg', '/icons/icon-192.png', '/manifest.webmanifest', '/pwa-install.js', '/help.html', '/credits.html', '/signature.css',
  '/js/app.js', '/js/content.js', '/js/dom.js', '/js/editor.js', '/js/engine.js', '/js/fresh.js', '/js/game-ui.js', '/js/home.js', '/js/play.js', '/js/prefetch.js', '/js/egg.js', '/js/mascot.js', '/js/net.js', '/js/room.js', '/js/store.js',
  '/rooms/rooms.css', '/rooms/lobby.js', '/rooms/views.js', '/rooms/client.js', '/rooms/net.js', '/rooms/device.js', '/rooms/qr.js', '/icons/apple-touch-icon.png', '/icons/icon-512.png', '/icons/icon-maskable-512.png', '/rooms/core.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('clue-board-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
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
