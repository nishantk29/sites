// Stale-asset guard: a deploy's HTML, CSS and JS must always reach a visitor as one matching set (no browser, no network).
// Why: a visitor with an old cached /ds/css/chrome.css got new Reelmap markup with the old styles (search icon above the field).
// The policy, per kind of file:
//   html, css, js, webmanifest, sw.js   revalidate on every load (Cloudflare static assets already send "max-age=0, must-revalidate";
//                                       a worker that sets its own header must say "no-cache"). The ETag makes that a cheap 304.
//   hashed /assets/*-HASH.*, fonts, icons  may be held long.
//   service workers                    Nishant 2026-12-17: playable on a very slow or absent link outranks always-fresh. A cached page, CSS
//                                      or JS is answered from the cache at once and revalidated in the background (the next visit gets
//                                      the new copy); uncached requests go to the network with a 3 s cap. A new build installs in the
//                                      background and applies at the next launch, and never reloads an open window. Cache names come
//                                      from the stamped VERSION. The shared logic is packages/game-kit/sw-core.js (npm run sync-sw).
// The e2e that proves it in a browser is scripts/cache-stale.e2e.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const rd = (p) => readFileSync(join(ROOT, p), 'utf8');
const dirs = (base) => (existsSync(join(ROOT, base)) ? readdirSync(join(ROOT, base)).filter((d) => statSync(join(ROOT, base, d)).isDirectory()) : []);
const apps = [...dirs('games').map((d) => `games/${d}`), ...dirs('sites').map((d) => `sites/${d}`)];
const swFiles = [...apps.map((a) => `${a}/public/sw.js`).filter((p) => existsSync(join(ROOT, p))), 'packages/game-kit/template/public/sw.js'];

test('there are service workers to check', () => assert.ok(swFiles.length >= 10, swFiles.join()));

for (const sw of swFiles) {
  const src = rd(sw);
  test(`${sw}: cached pages, CSS and JS are answered from the cache, revalidated in the background, with a network cap`, () => {
    assert.match(src, /shared core: packages\/game-kit\/sw-core\.js/, 'run npm run sync-sw');
    assert.match(src, /const NET_CAP = \d+;/);
    assert.match(src, /const hit = await lookup\(path\);\s*if \(hit\) \{ event\.waitUntil\(revalidate\(path\)\); return hit; \}/, 'a cached copy must be returned before any network wait');
    assert.match(src, /cache: 'no-cache'/, 'the background revalidate must bypass the HTTP cache');
  });
  test(`${sw}: a new build never reloads an open window or skips waiting on its own`, () => {
    assert.doesNotMatch(src, /\.navigate\(/, 'clients.navigate reloads a round in progress');
    assert.doesNotMatch(src, /install[\s\S]{0,900}skipWaiting\(\)[\s\S]*addEventListener\('activate'/, 'skipWaiting at install swaps the build under an open round');
  });
  test(`${sw}: every cache name comes from the stamped VERSION`, () => {
    assert.match(src, /const VERSION = '[^']+'/);
    for (const [, arg] of src.matchAll(/caches\.open\(([^)]*)\)/g)) assert.match(arg, /^(VERSION|CACHE)$/, `caches.open(${arg}) is not versioned`);
    if (!sw.startsWith('packages/')) assert.doesNotMatch(src.match(/const VERSION = '([^']+)'/)[1], /^__|-v1$/, 'VERSION is still the template placeholder: run the stamp script');
  });
}

test('_headers files only give long cache lifetimes to fonts and icons', () => {
  for (const app of apps) {
    const p = `${app}/public/_headers`;
    if (!existsSync(join(ROOT, p))) continue;
    let rule = '';
    for (const line of rd(p).split('\n')) {
      if (/^\S/.test(line) && !line.startsWith('#')) rule = line.trim();
      const m = line.match(/cache-control:\s*(.*)/i);
      if (m && /max-age=[1-9]/.test(m[1])) assert.match(rule, /^\/(fonts|icons)\//, `${p}: ${rule} must not be cached long`);
    }
  }
});

// Every place a worker or an asset server sets a positive max-age (in source, not tests). Anything new has to be listed in
// scripts/cache-policy-known.json with the reason it is not a page, stylesheet or script. The list may only shrink.
function maxAgeLines() {
  const found = {};
  const roots = [...apps.flatMap((a) => [`${a}/src`, `${a}/scripts`, `${a}/public/_headers`]), 'packages/hosts', 'packages/rooms/src'];
  const walk = (rel) => {
    const abs = join(ROOT, rel);
    if (!existsSync(abs)) return;
    if (statSync(abs).isDirectory()) { for (const e of readdirSync(abs)) if (e !== 'node_modules') walk(join(rel, e)); return; }
    if (!/\.(m?js|ts)$|_headers$/.test(rel)) return;
    const n = rd(rel).split('\n').filter((l) => /max-age=(?!0\b)[\w$]/i.test(l) && /cache|public, max-age|immutable/i.test(l) && !/strict-transport|access-control|Max-Age/.test(l)).length;
    if (n) found[relative('.', rel)] = n;
  };
  roots.forEach(walk);
  return found;
}
test('positive max-age is only set where scripts/cache-policy-known.json says why it is safe', () => {
  const known = JSON.parse(rd('scripts/cache-policy-known.json')).files;
  const found = maxAgeLines();
  const problems = [];
  for (const [f, n] of Object.entries(found)) if (!known[f]) problems.push(`${f}: ${n} new max-age line(s). Pages, CSS and JS must be no-cache; if this is a font, an icon, an image or an API, list it in scripts/cache-policy-known.json`);
  else if (n > known[f].count) problems.push(`${f}: ${n} max-age lines, only ${known[f].count} listed`);
  for (const [f, v] of Object.entries(known)) if ((found[f] || 0) < v.count) problems.push(`${f}: listed ${v.count} but has ${found[f] || 0}; shrink scripts/cache-policy-known.json`);
  assert.deepEqual(problems, []);
});
