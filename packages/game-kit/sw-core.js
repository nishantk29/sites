// Shared service-worker logic. Not loaded on its own: scripts/sync-sw.mjs pastes it under each app's
// VERSION / PREFIX / CACHE / SHELL / PRECACHE constants, so every app's public/sw.js runs the same code.
// Edit it here, run `npm run sync-sw`, commit the copies (scripts/sw-sync.test.mjs fails when a copy drifts).
//
// Policy (owner goals: playable on a very slow or absent connection, Nishant 2026-12-17; a phone that opened a game before
// must get the new version by itself, and never a mix of two versions, Nishant 2026-12-26):
// - One cache is one build, whole. Every page is opened from one whole build and all its files come from that same build. A
//   build counts as whole when every page, script and stylesheet has arrived and the server still serves that build; nothing
//   later writes a page, script or stylesheet into it.
// - Opening a page asks the server which build is live (the small /sw.js). Same build, no answer or no connection: the page
//   opens from the cache. A newer build: it is fetched at once, and the page opens from it if it is whole within OPEN_CAP;
//   if not, the saved build opens and the newer one is there on the next visit.
// - A finished build takes over at once, because an iPhone can keep a tab, and so the old worker, for weeks. It never
//   reloads an open window: a page that was open, or still opening, keeps getting the files of the build it came from.
// - Anything not cached goes to the network, capped at NET_CAP ms for the response to start. Past the cap a
//   navigation gets the cached home page (or a plain offline page) and anything else a network error.
// - /api/* and /ws/* are live and never touch the cache.
const NET_CAP = 3000;
const ASK_CAP = 1500; // which build is live?
const OPEN_CAP = 3000; // that and the newer build itself
const ART_CAP = 8000; // pictures and fonts a new build waits for; later ones are kept as they are used
const WHOLE = '/__whole'; // in a cache once every page, script and stylesheet of that build is there
const OFFLINE_HTML = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline</title><body style="font:16px system-ui;padding:2rem"><h1>You are offline</h1><p>Open this page once with a connection and it will work offline.</p>';

const isLive = (url) => url.pathname.startsWith('/api/') || url.pathname.startsWith('/ws/') || url.pathname === '/sw.js';
// A redirected response cannot answer a navigation, so only plain 200s are stored.
const storable = (res) => res && res.ok && res.status === 200 && !res.redirected && res.type === 'basic';
// Pages may be listed as /help.html or /help, and /index.html is /.
const keysFor = (p) => {
  const ks = [p];
  if (p === '/index.html') ks.push('/');
  else if (p.endsWith('.html')) ks.push(p.slice(0, -5));
  else if (p !== '/' && !/\.[a-z0-9]+$/i.test(p)) ks.push(p + '.html');
  return ks;
};
async function lookup(path, name = CACHE) {
  const cache = await caches.open(name);
  for (const k of keysFor(path)) { const hit = await cache.match(k); if (hit) return hit; }
  return null;
}
// Pages, scripts and styles belong to one build; pictures and fonts do not matter to whether a page works.
const isCode = (path) => /(\/|\.(?:html|css|m?js|json|webmanifest))$|^\/[^.]*$/.test(path);
const needed = (path) => isCode(path) && !/^\/(404|error)\.html$/.test(path); // an error page never stops a game
const save = (key, res) => { if (storable(res)) caches.open(CACHE).then((c) => c.put(key, res)).catch(() => {}); };
// `target` is a Request or a path. The cap is for the response to start; once headers arrive the body streams as slowly as it must.
function timed(target, init, ms) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  return fetch(target, { ...init, signal: ac.signal }).finally(() => clearTimeout(t));
}

// The build the server has now, or '' when it does not say in time.
async function liveBuild(ms) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms); // the whole answer, not just its start
  try {
    const res = await fetch('/sw.js', { cache: 'no-cache', signal: ac.signal });
    return res.ok ? (/const VERSION = '([^']+)'/.exec(await res.text()) || [])[1] || '' : '';
  } catch { return ''; } finally { clearTimeout(t); }
}
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
// A /x.html entry is fetched as /x first, because the asset server redirects /x.html to /x and a redirected response is never stored.
async function keep(cache, p) {
  const tries = p.endsWith('.html') && p !== '/index.html' ? [p.slice(0, -5), p] : [p];
  for (let round = 0; round < 3; round++) for (const t of tries) {
    try { const res = await fetch(t, { cache: 'no-cache' }); if (storable(res)) { await cache.put(p, res); return true; } } catch { /* try again */ }
  }
  return false;
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const got = await Promise.all(PRECACHE.filter(needed).map((p) => keep(cache, p)));
    // Half a build would open to an empty page, so it is dropped: the build before it stays, and the browser tries again on
    // the next visit. The same when another release landed while this one was being fetched.
    if (got.includes(false) || (await liveBuild(20000)) !== VERSION) { await caches.delete(CACHE); throw new Error('build incomplete'); }
    await cache.put(WHOLE, new Response(VERSION));
    const art = Promise.all(PRECACHE.filter((p) => !needed(p)).map((p) => keep(cache, p)));
    await Promise.race([art, pause(ART_CAP)]);
    await self.skipWaiting();
  })());
});

// Pages that were open when this build took over, and the cache they came from. Written down, because a phone stops an idle
// worker and starts it again without its memory.
const OPEN = '/__open';
let open = null; // { ids: [], cache: '' }
const openPages = async () => (open ??= await (await caches.open(CACHE)).match(OPEN).then((r) => (r ? r.json() : null)).catch(() => null) || { ids: [], cache: '' });
const opened = (id) => `/__page/${id}`; // in a build's cache: a page the worker before it already opened from that build

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Each app has its own origin, so every other cache here is an older build's (some were named without PREFIX).
    const others = (await caches.keys()).filter((k) => k !== CACHE), last = others.at(-1);
    const ids = [];
    if (last) for (const c of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) if (!(await cache.match(opened(c.id)))) ids.push(c.id);
    open = { ids, cache: last || '' };
    await cache.put(OPEN, new Response(JSON.stringify(open)));
    await Promise.all(others.filter((k) => !ids.length || k !== last).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});
// Once the last of those pages is closed, their build goes too.
async function tidy() {
  const { ids, cache } = await openPages();
  if (!ids.length) return;
  for (const c of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) if (ids.includes(c.id)) return;
  open = { ids: [], cache: '' };
  await (await caches.open(CACHE)).put(OPEN, new Response(JSON.stringify(open)));
  await caches.delete(cache);
}

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'skip-waiting') self.skipWaiting(); // only if a page asks, e.g. from an update prompt
});

// Pages this worker opened from a newer build than its own: client id -> that build. (Once the newer build's worker is in
// charge it answers them itself, from the same cache.)
const newer = new Map();
const cacheOf = (build) => PREFIX + build;
const whole = async (build) => (await caches.has(cacheOf(build))) && Boolean(await (await caches.open(cacheOf(build))).match(WHOLE));

// The build to open a page from: this worker's, or a newer live one that is whole in time.
async function buildToOpen() {
  const end = Date.now() + OPEN_CAP;
  const live = await liveBuild(ASK_CAP);
  if (!live || live === VERSION) return VERSION;
  self.registration.update().catch(() => {});
  while (Date.now() < end) { if (await whole(live)) return live; await pause(100); }
  return VERSION;
}

async function page(event, path) {
  if (await lookup(path)) {
    const build = event.resultingClientId ? await buildToOpen() : VERSION;
    const res = build === VERSION ? null : await lookup(path, cacheOf(build));
    if (res) {
      newer.set(event.resultingClientId, build);
      await (await caches.open(cacheOf(build))).put(opened(event.resultingClientId), new Response(''));
      return res;
    }
    const own = await lookup(path);
    if (own) return own;
  }
  try { return await timed(event.request, {}, NET_CAP); } catch {
    return (await lookup(SHELL)) || new Response(OFFLINE_HTML, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } });
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || isLive(url)) return; // network only
  const path = url.pathname === '/index.html' ? '/' : url.pathname;
  if (req.mode === 'navigate') { event.respondWith(page(event, path)); event.waitUntil(tidy().catch(() => {})); return; }
  event.respondWith((async () => {
    const build = newer.get(event.clientId), before = build ? null : await openPages();
    const name = build ? cacheOf(build) : before.ids.includes(event.clientId) ? before.cache : CACHE;
    const hit = await lookup(path, name);
    if (hit) return hit;
    try {
      const res = await timed(req, {}, NET_CAP);
      if (!isCode(path) && name === CACHE) save(path, res.clone());
      return res;
    } catch { return Response.error(); }
  })());
});
