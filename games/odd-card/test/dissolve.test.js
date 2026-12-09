// The held card dissolves (a cross-fade), it does not flip. Same timing for every card, so nothing gives the Odd Card away.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const css = readFileSync(fileURLToPath(new URL('../public/styles.css', import.meta.url)), 'utf8');

test('the hold card has no 3D flip: no rotateY, perspective, preserve-3d or backface-visibility', () => {
  for (const bad of ['rotateY', 'perspective', 'preserve-3d', 'backface-visibility']) assert.ok(!css.includes(bad), bad);
});
test('the hold card dissolves: front and back fade on opacity over one 0.28s ease', () => {
  assert.match(css, /\.hc-back,\.hc-front\{transition:opacity \.28s ease\}/);
  assert.match(css, /\.holdcard\.shown \.hc-back\{opacity:0\}/);
  assert.match(css, /\.holdcard\.shown \.hc-front\{opacity:1\}/);
});
test('the dissolve turns off under reduced motion', () => {
  assert.match(css, /prefers-reduced-motion:reduce\)\{\.hc-back,\.hc-front\{transition:none\}\}/);
});
