// Effects stay on for every phone (only reduced motion and the Animations switch turn them off), and installed
// copies never run stale files (game-night-home #9 fix, now in shared/pwa/make-pwa.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const pub = new URL('../public/', import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, pub), 'utf8');
const js = (d = 'js/') => fs.readdirSync(new URL(d, pub)).filter((f) => f.endsWith('.js')).map((f) => d + f);

test('no core-count or memory check gates motion', () => {
  for (const f of js()) assert.doesNotMatch(read(f), /hardwareConcurrency/, `${f} checks core count`);
});
test('service worker: a new build takes over by itself once it is whole (a phone can keep a tab for weeks), and never reloads open pages', () => {
  const sw = read('sw.js');
  assert.match(sw, /cache: 'no-cache'/);
  assert.doesNotMatch(sw.replace(/\/\/.*$/gm, ''), /\.navigate\(/);
  assert.match(sw, /throw new Error\('build incomplete'\); \}\s*await cache\.put\(WHOLE/);
});
test('index.html registers with updateViaCache none and never reloads under a round', () => {
  const idx = read('index.html');
  assert.match(idx, /updateViaCache:'none'/);
  assert.doesNotMatch(idx, /controllerchange/);
});
