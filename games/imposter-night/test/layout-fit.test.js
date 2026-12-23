import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');

test('the role card keeps its buttons in one column', () => {
  assert.match(css, /\.f-wrap--play:has\(\.card\.role\)\{display:flex;flex-direction:column/);
});
test('a ready Start stays in reach in the lobby', () => {
  assert.match(css, /\.rm-side > \.rm-actions > \.f-btn--primary:not\(\[disabled\]\):not\(\[aria-disabled="true"\]\)\{position:sticky/);
});
