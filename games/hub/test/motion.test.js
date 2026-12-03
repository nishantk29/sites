// Motion on the flat shelf: durations are plain values, nothing loops, the only motion is the short box lift and press,
// and reduced motion switches all of it off.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd, stripCss, ALL_CSS, inlineStyles } from './lib.mjs';

test('no stylesheet, inline style or script mentions --dur-scale (removed 2026-10-29)', () => {
  for (const f of ALL_CSS) assert.doesNotMatch(rd(f), /--dur-scale/, f);
  assert.doesNotMatch(inlineStyles(rd('public/index.html')), /--dur-scale/);
  for (const f of ['games.js', 'shelf.js', 'pwa-install.js', 'footer.js', 'app.js']) assert.doesNotMatch(rd('public/' + f), /--dur-scale/, f);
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
  assert.match(s, /@media \(prefers-reduced-motion:no-preference\)\{\s*\.box\{transition:/);
  assert.match(s, /@media \(prefers-reduced-motion:no-preference\) and \(hover:hover\)\{\.box:hover\{transform:translate\(-2px,-2px\)/);
});
test('reduced motion: styles.css and error.css carry a prefers-reduced-motion block; family turns button motion off', () => {
  const s = rd('public/styles.css');
  assert.match(s, /@media \(prefers-reduced-motion:reduce\)/);
  assert.match(rd('public/error.css'), /@media \(prefers-reduced-motion:reduce\)\{\.err>\*\{animation:none\}\}/);
  assert.match(rd('public/family.css'), /@media \(prefers-reduced-motion:reduce\)\{\.f-btn\{transition:none\}/);
});
test('the shelf has no knife, spiral, tilt or pennant animation (flat marks, still boxes)', () => {
  const s = stripCss(rd('public/styles.css'));
  for (const k of ['@keyframes knife-in', '@keyframes slash', '@keyframes spiral', '@keyframes flutter', '.tilting', '.knife', '.flag']) assert.ok(!s.includes(k), k);
  assert.doesNotMatch(rd('public/app.js'), /--rx|--ry|gn-knife/);
});
