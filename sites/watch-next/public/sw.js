// Offline cache so the picker works with no signal. Keep VERSION as 'dev' here: the deploy build (scripts/stamp-assets.mjs) stamps a content hash into dist/public/sw.js.
const VERSION = 'dev';
const FILES = ['/', '/help/', '/site.css', '/js/app.js', '/js/recommend.js', '/js/titles.js', '/js/titles-movies.js', '/js/titles-shows.js', '/ds/css/tokens.css', '/ds/css/base.css', '/ds/css/components.css', '/ds/css/chrome.css', '/ds/js/egg.js', '/ds/fonts/geist-var.woff2', '/ds/fonts/instrument-serif-400.woff2', '/favicon.svg', '/favicon-dark.svg', '/manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // Live data is never cached: a stale list of titles from TMDB would also break their terms.
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request).then((hit) => hit || caches.match('/')))
  );
});
