// Service worker for offline play. Edit this file directly (the old shared/pwa generator is not in this repo).
// - HTML, JS, CSS and the manifest: network-first, so a page never pairs new HTML with old cached code (or the
//   reverse) after a deploy; the cached copy is only for when there is no network.
// - Fonts, icons and images: cache-first. They rarely change, and an old one can't break the layout.
// - Lookups read only this version's cache, and activation deletes every other cache on the origin, including ones
//   older builds named differently ('mafia-<time>' before 2026-10-24), which used to win caches.match.
// - /api/* and /ws/* never touch the cache.
// VERSION is a content hash of public/ (scripts/sw-version.mjs), so it changes whenever a file does.
const VERSION = 'd09f968542';
const PREFIX = 'mafia-night-';
const CACHE = PREFIX + VERSION;

const SHELL = '/';
const PRECACHE = [
  '/',
  '/404.html',
  '/art/sun-rays.svg',
  '/credits.html',
  '/family.css',
  '/fonts/geist-var.woff2',
  '/fonts/instrument-serif-400.woff2',
  '/help.html',
  '/icons/apple-touch-icon.png',
  '/icons/favicon-32.png',
  '/icons/favicon-dark.svg',
  '/icons/favicon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/icon-maskable.svg',
  '/icons/icon.svg',
  '/icons/roles.svg',
  '/js/app.js',
  '/js/art.js',
  '/js/art_manifest.js',
  '/js/back-sheet.js',
  '/js/board.js',
  '/js/config-defaults.js',
  '/js/day-talk.js',
  '/js/deck-key.js',
  '/js/engine.js',
  '/js/entropy.js',
  '/js/error-screen.js',
  '/js/event-log.js',
  '/js/faq.js',
  '/js/flair.js',
  '/js/fx.js',
  '/js/graveyard.js',
  '/js/hold.js',
  '/js/home.js',
  '/js/host-timeline.js',
  '/js/host.js',
  '/js/host_help.js',
  '/js/host_help_core.js',
  '/js/host_v2.js',
  '/js/lobby.js',
  '/js/modes.js',
  '/js/motion.js',
  '/js/night-nav.js',
  '/js/play.js',
  '/js/prefetch.js', '/js/egg.js',
  '/js/player.js',
  '/js/preset-mixes.js',
  '/js/presets.js',
  '/js/print.js',
  '/js/qr.js',
  '/js/role-types.js',
  '/js/role_guide.js',
  '/js/role_icons.js',
  '/js/roles.js',
  '/js/roles_extra.js',
  '/js/roles_extra2.js',
  '/js/roles_sheet.js',
  '/js/room.js',
  '/js/seat-model.js',
  '/js/seating-actions.js',
  '/js/seating.js',
  '/js/settle.js',
  '/js/setup-actions.js',
  '/js/setup-store.js',
  '/js/setup-ui.js',
  '/js/simple.js',
  '/js/state.js',
  '/js/theme.js',
  '/js/tools.js',
  '/js/tv.js',
  '/js/ui_icons.js',
  '/js/wake.js',
  '/js/world.js',
  '/manifest.webmanifest',
  '/print.css',
  '/print.html',
  '/pwa-install.js',
  '/redesign.css',
  '/rooms/device.js',
  '/rooms/qr.js',
  '/rooms/rooms.css',
  '/rooms/views.js',
  '/setup.css',
  '/signature.css',
  '/story.css',
  '/tv.css',
  '/styles.css',
];

const isLive = (url) => url.pathname.startsWith('/api/') || url.pathname.startsWith('/ws/');
const isCode = (req, url) => req.mode === 'navigate' || url.pathname === '/' || /\.(?:html|js|mjs|css|webmanifest)$/.test(url.pathname);
// A redirected response cannot answer a navigation, so only plain 200s are stored.
const storable = (res) => res && res.ok && res.status === 200 && !res.redirected && res.type === 'basic';

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // One file at a time, so a single missing file never blocks the install.
    await Promise.allSettled(PRECACHE.map(async (path) => {
      const res = await fetch(path, { cache: 'reload' });
      if (storable(res)) await cache.put(path, res);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  const done = (async () => {
    // This origin serves only this app, so every other cache is an older build's.
    const stale = (await caches.keys()).filter((k) => k !== CACHE);
    await Promise.all(stale.map((k) => caches.delete(k)));
    await self.clients.claim();
    return stale.length > 0;
  })();
  event.waitUntil(done);
  // On an update (an older cache existed), pages already open were drawn from the old cache and may be running old
  // HTML with no controllerchange listener, so reload them once. Not inside waitUntil: their navigation fetch waits
  // for activation to finish, so awaiting it there would deadlock.
  done.then(async (updated) => {
    if (!updated) return;
    const wins = await self.clients.matchAll({ type: 'window' });
    wins.forEach((c) => c.navigate(c.url).catch(() => {}));
  }).catch(() => {});
});

const save = (key, res) => { if (storable(res)) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(key, copy)).catch(() => {}); } };

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || isLive(url)) return; // network only
  const key = url.pathname === '/index.html' ? SHELL : url.pathname === '/help' ? '/help.html' : url.pathname;

  if (isCode(req, url)) {
    event.respondWith((async () => {
      try {
        const res = await fetch(req, { cache: 'no-cache' }); // always revalidated, never a stale HTTP-cache copy
        save(key, res);
        return res;
      } catch {
        const cache = await caches.open(CACHE);
        return (await cache.match(key)) || (req.mode === 'navigate' && (await cache.match(SHELL))) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(key);
    if (hit) return hit;
    const res = await fetch(req);
    save(key, res);
    return res;
  })());
});
