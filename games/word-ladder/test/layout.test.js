// Regression: family.css's .f-wrap sets width:min(100%,..) plus padding without border-box, so the play screen was
// wider than a 390px phone (422px) and clipped its right edge. The game's styles must make .f-wrap border-box.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('.f-wrap is border-box so the play screen never exceeds the viewport', () => {
  const css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(css, /\.f-wrap\s*\{[^}]*box-sizing:\s*border-box/);
});

test('a pasted word with spaces is trimmed before the length cap', () => {
  const js = readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
  assert.match(js, /replace\(\/\\s\+\/g, ''\)\.slice\(0, LEN\)/);
  assert.doesNotMatch(js, /maxlength/);
});
