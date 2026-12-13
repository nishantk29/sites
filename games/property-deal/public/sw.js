// Offline cache so the game works with no signal. The VERSION is restamped from the content of public/ by
// `node scripts/stamp-sw.mjs`; run it after ANY change under public/.
const VERSION = 'property-deal-7217453233';
const FILES = ['/', '/help', '/credits', '/signature.css', '/styles.css', '/family.css', '/js/app.js', '/js/engine.js', '/js/cards-data.js',
  '/js/card-table/cards.js', '/js/card-table/piles.js', '/js/card-table/machine.js', '/js/card-table/curtain.js', '/js/card-table/scoring.js',
  '/js/card-table/layout.js', '/js/card-table/index.js', '/card-table.css', '/js/home.js', '/js/play.js', '/js/prefetch.js', '/js/egg.js',
  '/fonts/geist-var.woff2', '/fonts/instrument-serif-400.woff2', '/icons/favicon.svg', '/icons/favicon-dark.svg', '/manifest.webmanifest'];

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
