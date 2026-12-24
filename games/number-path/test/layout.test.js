// Regression: family.css's .f-wrap sets width:min(100%,..) plus padding without border-box, so the play screen was
// wider than a 390px phone (422px) and clipped its right edge. The game's styles must make .f-wrap border-box.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('.f-wrap is border-box so the play screen never exceeds the viewport', () => {
  const css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(css, /\.f-wrap\s*\{[^}]*box-sizing:\s*border-box/);
});

test('shapes on the path take the colour chosen to show against it, in both modes', () => {
  const css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(css, /\.np-cell\.is-on \.np-shape\{color:var\(--np-on\)\}/);
  assert.match(css, /\[data-theme="dark"\]\{[^}]*--np-on:#1a1f0c/);
});
