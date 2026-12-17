// Offline-first service worker. Keep VERSION as 'dev' here: the deploy build (scripts/stamp-assets.mjs) stamps a content hash into dist/public/sw.js.
// Install: save the whole shell, then every game listed in js/registry.js (one request each, so progress is real). Fetch: answer from
// the saved copy at once and refresh it in the background (stale-while-revalidate), so a slow connection never blocks play.
// A new version installs quietly and waits; the page offers "New version ready, reload" and only then takes over.
const VERSION = 'dev';
const SHELL = ['/', '/help', '/credits', '/signature.css', '/styles.css', '/family.css', '/js/app.js', '/js/engine.js', '/js/registry.js', '/js/home.js', '/js/play.js', '/js/prefetch.js', '/js/egg.js', '/fonts/geist-var.woff2', '/fonts/instrument-serif-400.woff2', '/icons/favicon.svg', '/icons/favicon-dark.svg', '/icons/apple-touch-icon.png', '/icons/icon-192.png', '/manifest.webmanifest'];
const fresh = (u) => new Request(u, { cache: 'reload' });

async function gameList() {
  const text = await (await fetch(fresh('/js/registry.js'))).text();
  return [...text.matchAll(/\bid: '([a-z0-9-]+)'/g)].map((m) => `/js/games/${m[1]}.js`);
}
async function saveMissing(cache, list) {
  for (const u of list) {
    if (await cache.match(u)) continue;
    try { await cache.add(fresh(u)); } catch { /* the page can ask again; the status line tells the truth meanwhile */ }
  }
}
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    const games = await gameList();
    await cache.put('/__manifest.json', new Response(JSON.stringify({ shell: SHELL, games, at: Date.now() }), { headers: { 'content-type': 'application/json' } }));
    await cache.addAll(SHELL.map(fresh));
    if (!self.registration.active) self.skipWaiting(); // first install: nothing to interrupt
    await saveMissing(cache, games);
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => {
  const m = e.data;
  if (m === 'skip') self.skipWaiting();
  else if (m === 'version') e.source.postMessage({ version: VERSION });
  else if (m === 'retry') e.waitUntil(caches.open(VERSION).then(async (c) => saveMissing(c, await gameList())));
});
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname === '/sw.js') return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const hit = await cache.match(req, { ignoreSearch: true });
    const code = /\.(css|js|mjs|webmanifest)$/.test(url.pathname);
    // Code: ask the network with a short patience (1.5 s), then fall back to the saved copy; refresh the save either way.
    const ask = code ? Promise.race([fetch(req, { cache: 'no-cache' }), new Promise((_, no) => setTimeout(no, 1500))]) : fetch(req);
    const net = ask.then((res) => { if (res.status === 200 && res.type === 'basic') cache.put(req, res.clone()); return res; }).catch(() => null);
    if (hit && code) { const res = await net; if (res) return res; return hit; }
    if (hit) { e.waitUntil(net); return hit; }
    const res = await net;
    if (res) return res;
    if (req.mode === 'navigate') return (await cache.match('/')) || new Response('<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><title>Offline</title><body style="font:17px system-ui;padding:24px"><h1>You are offline</h1><p>This page was not saved. <a href="/">Open Arcade</a></p>', { headers: { 'content-type': 'text/html' } });
    return new Response('', { status: 504 });
  })());
});
