// Motion: durations are written as seen (--dur-scale removed 2026-10-29), JS uses dur(), reduced motion and flat mode switch it off.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd, ALL_CSS, OWN_CSS, inlineStyles } from './lib.mjs';

test('no stylesheet, inline style or injected banner CSS mentions --dur-scale (removed 2026-10-29)', () => {
  for (const f of ALL_CSS) assert.doesNotMatch(rd(f), /--dur-scale/, f);
  assert.doesNotMatch(inlineStyles(rd('public/index.html')), /--dur-scale/);
  for (const f of ['games.js', 'pwa-install.js', 'footer.js', 'app.js']) assert.doesNotMatch(rd('public/' + f), /--dur-scale/, f);
});
test('the family durations are plain values', () => {
  assert.match(rd('public/family.css'), /--f-dur-fast:160ms/);
});
test('app.js routes every Web Animation duration through dur()', () => {
  const js = rd('public/app.js');
  assert.match(js, /const dur = \(ms\) => ms;/);
  for (const m of js.matchAll(/duration:\s*([^,}]+)/g)) assert.match(m[1], /^(dur\(|T\b)/, m[0]);
  assert.match(js, /const T = dur\(300\)/);
});
test('reduced motion: styles.css and error.css carry a prefers-reduced-motion block and the flat class', () => {
  const s = rd('public/styles.css');
  assert.match(s, /@media \(prefers-reduced-motion:reduce\)\{[\s\S]*\.card\{transform:none!important/);
  assert.match(s, /html\.flat \.home/);
  assert.match(rd('public/app.js'), /const flat = reduce;/);
  assert.match(rd('public/error.css'), /@media \(prefers-reduced-motion:reduce\)\{\.err>\*\{animation:none\}\}/);
  assert.match(rd('public/family.css'), /@media \(prefers-reduced-motion:reduce\)\{\.f-btn\{transition:none\}/);
});
test('the knife strike, spiral rays and tilt are still there; the Quest pennant is still drawn but holds still', () => {
  const s = rd('public/styles.css'), js = rd('public/app.js');
  for (const k of ['@keyframes knife-in', '@keyframes slash', '@keyframes spiral', '.card.tilting', '.g-quest .flag{']) assert.ok(s.includes(k), k);
  assert.ok(!s.includes('@keyframes flutter'), 'the pennant no longer flutters');
  assert.match(js, /gn-knife/);
  assert.match(js, /const MAX = fine \? 5 : 3;/);
});
