// Hub glitch fix (2026-10-28, "the gamenight home page is still a little glitchy"): a deploy must never reload an open
// hub, and a visit must never paint new HTML with the old build's CSS or JS.
// make-pwa regenerates sw.js from the shared template; if it reverts this hub-local behaviour, these tests go red.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd } from './lib.mjs';

const sw = rd('public/sw.js'), html = rd('public/index.html');
const code = (s) => s.replace(/\/\/.*$/gm, '');

test('no forced reload: the page never calls location.reload() and the SW never navigate()s its clients', () => {
  for (const f of ['public/index.html', 'public/404.html', 'public/error.html', 'public/app.js']) assert.doesNotMatch(code(rd(f)), /location\.reload\(|controllerchange/, f);
  assert.doesNotMatch(code(sw), /\.navigate\(/);
});
test('the SW still registers with updateViaCache none and checks for an update on load', () => {
  assert.match(html, /navigator\.serviceWorker\.register\('\/sw\.js',\{scope:'\/',updateViaCache:'none'\}\)\.then\(function\(r\)\{r\.update\(\)\}\)/);
});
test('one cache holds one whole build: nothing writes a page, script or stylesheet into it later, and it installs whole or not at all', () => {
  const s = code(sw);
  assert.doesNotMatch(s, /revalidate/);
  assert.match(s, /if \(!isCode\(path\) && name === CACHE\) save\(path/);
  assert.match(s, /throw new Error\('build incomplete'\); \}\s*await cache\.put\(WHOLE/);
  assert.match(s, /const NET_CAP = 3000;/);
  assert.match(s, /const ASK_CAP = 1500;/);
});
test('activation still clears old caches and claims clients', () => {
  assert.match(sw, /caches\.delete\(k\)/);
  assert.match(sw, /self\.clients\.claim\(\)/);
});
