import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../public/site.css', import.meta.url), 'utf8');

test('the grass is laid once for a whole page, so no section starts its own patch', () => {
  const laid = [...css.matchAll(/([^{}]+)\{[^{}]*background:var\(--turf\)/g)].map((m) => m[1].replace(/\/\*[^]*?\*\//g, '').trim());
  assert.deepEqual(laid, ['#home,#answer', '.sims']);
});
test('the text box has the same corners as the button beside it', () => {
  assert.match(css, /\.ask input\{[^}]*border-radius:var\(--r-button\)/);
});
