// Motion: every CSS duration/delay is scaled by --dur-scale (1 on :root since 2026-10-29; press feedback is the one unscaled token), JS uses dur(), reduced motion and flat mode switch it off.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd, ALL_CSS, OWN_CSS, inlineStyles } from './lib.mjs';

const T = /(?<![\w.\-])\d*\.?\d+m?s\b/g;
const SCALED = /calc\((?:[^()]|\([^()]*\))*var\(--dur-scale(,\s*1)?\)\)/g;
function unscaled(src, name) {
  const bad = [];
  let inReduce = false;
  src.split('\n').forEach((ln, i) => {
    if (/@media\s*\(prefers-reduced-motion/.test(ln)) inReduce = true;
    const skip = inReduce || /^\s*html\.flat\b/.test(ln);
    if (inReduce && /^\}/.test(ln)) inReduce = false;
    if (skip || !/(transition|animation)/.test(ln)) return;
    const rest = ln.replace(SCALED, '').replace(/cubic-bezier\([^)]*\)/g, '');
    const m = rest.replace(/\b0m?s\b/g, '').match(T);
    if (m) bad.push(`${name}:${i + 1} ${m.join(',')}`);
  });
  return bad;
}

test('no unscaled transition/animation duration or delay in any stylesheet, inline style or injected banner CSS', () => {
  const bad = [];
  for (const f of ALL_CSS) bad.push(...unscaled(rd(f), f));
  bad.push(...unscaled(inlineStyles(rd('public/index.html')), 'index.html'));
  for (const f of ['games.js', 'pwa-install.js', 'footer.js', 'app.js']) bad.push(...unscaled(rd('public/' + f), f));
  assert.deepEqual(bad, []);
});
test(':root sets --dur-scale:1 (hub, error pages and family tokens agree; the 2x slow-motion ask was replaced 2026-10-29)', () => {
  for (const f of OWN_CSS) assert.match(rd(f), /:root\{[^}]*--dur-scale:1[;}]/, f);
  assert.match(rd('public/family.css'), /\n\s*--dur-scale:1;/);
});
test('the family durations are multiples of --dur-scale', () => {
  assert.match(rd('public/family.css'), /--f-dur-fast:calc\(160ms \* var\(--dur-scale\)\)/);
});
test('app.js reads --dur-scale through dur() and every Web Animation duration goes through it', () => {
  const js = rd('public/app.js');
  assert.match(js, /const dur = \(ms\) => ms \* \(parseFloat\(getComputedStyle\(root\)\.getPropertyValue\('--dur-scale'\)\) \|\| 1\)/);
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
