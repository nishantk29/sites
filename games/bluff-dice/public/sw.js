// Offline cache so the game works with no signal (road trips). VERSION is stamped by scripts/stamp-sw.mjs; rerun it after any change in public/.
const VERSION = 'bluff-dice-671beca6c5';
const FILES = ['/', '/styles.css', '/family.css', '/js/app.js', '/js/qr.js', '/js/rules.js', '/js/table.js', '/fonts/geist-var.woff2', '/404.html', '/icons/favicon.svg', '/manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(VERSION).then((c) => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request).then((hit) => hit || caches.match('/')))
  );
});
