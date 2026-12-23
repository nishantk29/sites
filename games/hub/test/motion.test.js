// Motion on the flat shelf: durations are plain values, nothing loops, the only motion is the short box lift and press,
// and reduced motion switches all of it off.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd, stripCss, ALL_CSS, inlineStyles } from './lib.mjs';

test('no stylesheet, inline style or script mentions --dur-scale (removed 2026-10-29)', () => {
  for (const f of ALL_CSS) assert.doesNotMatch(rd(f), /--dur-scale/, f);
  assert.doesNotMatch(inlineStyles(rd('public/index.html')), /--dur-scale/);
  for (const f of ['games.js', 'shelf.js', 'pwa-install.js', 'app.js']) assert.doesNotMatch(rd('public/' + f), /--dur-scale/, f);
});
test('the family durations are plain values', () => {
  assert.match(rd('public/family.css'), /--f-dur-fast:160ms/);
});
test('app.js starts no Web Animation and runs no timers for motion (the page is static apart from CSS hover and press)', () => {
  const js = rd('public/app.js');
  assert.doesNotMatch(js, /\.animate\(/);
  assert.doesNotMatch(js, /requestAnimationFrame/);
});
test('the box motion is a short lift on hover and a press, both behind reduced motion', () => {
  const s = stripCss(rd('public/styles.css'));
  assert.match(s, /\.box\{--tile-lift:0 10px 22px -8px rgb\(0 0 0 \/ \.32\);--tile-press:0 3px 8px -4px rgb\(0 0 0 \/ \.3\);transition:transform var\(--f-ix-hover-ms\) var\(--f-ix-ease\)\}/);
  assert.match(s, /@media \(hover:hover\)\{\.box:hover\{transform:translateY\(-3px\);box-shadow:var\(--tile-lift\)\}\}/);
  assert.match(s, /@media \(prefers-reduced-motion:reduce\)\{\.box\{transition:none\}/);
});
test('reduced motion: styles.css carries a prefers-reduced-motion block; family turns button motion off', () => {
  const s = rd('public/styles.css');
  assert.match(s, /@media \(prefers-reduced-motion:reduce\)/);
  assert.match(rd('public/family.css'), /@media \(prefers-reduced-motion:reduce\)\{:is\(\.f-btn,/);
});
test('the shelf has no knife, spiral, tilt or pennant animation (flat marks, still boxes)', () => {
  const s = stripCss(rd('public/styles.css'));
  for (const k of ['@keyframes knife-in', '@keyframes slash', '@keyframes spiral', '@keyframes flutter', '.tilting', '.knife', '.flag']) assert.ok(!s.includes(k), k);
  assert.doesNotMatch(rd('public/app.js'), /--rx|--ry|gn-knife/);
});
