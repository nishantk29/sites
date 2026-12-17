// Hub glitch fix (2026-10-28, "the gamenight home page is still a little glitchy"): a deploy must never reload an open
// hub, and the first visit after a deploy must never paint new HTML with the old build's CSS or JS.
// make-pwa regenerates sw.js from the shared template; if it reverts this hub-local behaviour, these tests go red.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd } from './lib.mjs';

const sw = rd('public/sw.js'), html = rd('public/index.html');
const code = (s) => s.replace(/\/\/.*$/gm, '');

test('no forced reload: the page never calls location.reload() and the SW never navigate()s its clients', () => {
  for (const f of ['public/index.html', 'public/404.html', 'public/error.html', 'public/app.js', 'public/pwa-install.js']) assert.doesNotMatch(code(rd(f)), /location\.reload\(|controllerchange/, f);
  assert.doesNotMatch(code(sw), /\.navigate\(/);
});
test('the SW still registers with updateViaCache none and checks for an update on load', () => {
  assert.match(html, /navigator\.serviceWorker\.register\('\/sw\.js',\{scope:'\/',updateViaCache:'none'\}\)\.then\(function\(r\)\{r\.update\(\)\}\)/);
});
test('cached pages, CSS and JS are served from the cache at once and revalidated in the background (2026-12-17: slow-link play outranks freshness)', () => {
  const s = code(sw);
  assert.match(s, /const hit = await lookup\(path\);\s*if \(hit\) \{ event\.waitUntil\(revalidate\(path\)\); return hit; \}/);
  assert.match(s, /cache: 'no-cache'/);
  assert.match(s, /const NET_CAP = 3000;/);
});
test('activation still clears old caches and claims clients; a new build never skips waiting by itself', () => {
  assert.match(sw, /caches\.delete\(k\)/);
  assert.match(sw, /self\.clients\.claim\(\)/);
  assert.doesNotMatch(code(sw), /install[\s\S]{0,900}skipWaiting\(\)[\s\S]*addEventListener\('activate'/);
});
