// The held card flips over like a real card (a 3D turn), as it did before the dissolve. Same timing for every card, so
// nothing gives the Odd Card away.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const css = readFileSync(fileURLToPath(new URL('../public/styles.css', import.meta.url)), 'utf8');

test('the hold card flips in 3D with one 0.28s ease', () => {
  for (const need of ['perspective:900px', 'preserve-3d', 'backface-visibility:hidden']) assert.ok(css.includes(need), need);
  assert.match(css, /\.hc\{[^}]*transition:transform \.28s ease\}/);
  assert.match(css, /\.holdcard\.shown \.hc\{transform:rotateY\(180deg\)\}/);
  assert.match(css, /\.hc-front\{transform:rotateY\(180deg\)/);
});
test('the flip is instant under reduced motion and the Animations-off switch', () => {
  assert.match(css, /prefers-reduced-motion:reduce\)\{\s*\*,\*::before,\*::after\{animation:none!important;transition:none!important\}/);
  assert.match(css, /html\.flat \*,html\.flat \*::before,html\.flat \*::after\{animation:none!important;transition:none!important\}/);
});
