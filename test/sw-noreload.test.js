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
test('CSS and JS are network-first (revalidated) with the cache only as the offline fallback; navigations too', () => {
  const s = code(sw);
  const branch = s.match(/if \(\/\\\.\(css\|js\|mjs\|webmanifest\)\$\/\.test\(url\.pathname\)\) \{[\s\S]*?return;\n  \}/);
  assert.ok(branch, 'css/js branch present');
  assert.match(branch[0], /await fetch\(req, \{ cache: 'no-cache' \}\)/);
  assert.match(branch[0], /catch \{\s*return \(await caches\.match\(/);
  assert.ok(s.indexOf(branch[0]) < s.indexOf("const hit = await caches.match(req"), 'css/js branch runs before the cache-first branch');
  assert.match(s, /if \(req\.mode === 'navigate'\)[\s\S]*?fetch\(req, \{ cache: 'no-cache' \}\)/);
});
test('activation still clears old caches and claims clients (so offline keeps working on the new build)', () => {
  assert.match(sw, /stale\.map\(\(k\) => caches\.delete\(k\)\)/);
  assert.match(sw, /self\.clients\.claim\(\)/);
  assert.match(sw, /self\.skipWaiting\(\)/);
});
