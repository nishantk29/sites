// Regression: family.css's .f-wrap sets width:min(100%,..) plus padding without border-box, so the play screen was
// wider than a 390px phone (422px) and clipped its right edge. The game's styles must make .f-wrap border-box.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('.f-wrap is border-box so the play screen never exceeds the viewport', () => {
  const css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(css, /\.f-wrap\s*\{[^}]*box-sizing:\s*border-box/);
});

// The board is the same by day and in the dark theme, so one set of colours has to work: nothing may override it.
test('shapes stand out against their squares and against the path', () => {
  const css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(css, /\.np-cell\.is-on \.np-shape\{color:var\(--np-on\)\}/);
  const colour = (name) => {
    const all = [...css.matchAll(new RegExp(`--np-${name}:(#[0-9a-fA-F]{6})`, 'g'))];
    assert.equal(all.length, 1, `--np-${name} is set once`);
    return all[0][1];
  };
  const light = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (a, b) => { const [x, y] = [light(colour(a)), light(colour(b))].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  assert.ok(contrast('on', 'path') >= 4.5, 'a covered shape against the path');
  for (const shape of ['circle', 'triangle', 'square']) assert.ok(contrast(shape, 'tile') >= 4.5, shape);
});
