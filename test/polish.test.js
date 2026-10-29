// Small polish fixes from the 2026-10-28 sweep (390x844, 375x667, 1280).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd, stripCss } from './lib.mjs';
const css = stripCss(rd('public/styles.css'));

test('the sheet close handle has a 44px tap area (34px button + a 10px invisible hit box), without moving the sheet', () => {
  assert.match(css, /\.grab\{position:relative;display:block;width:100%;height:34px;/);
  assert.match(css, /\.grab::after\{content:"";position:absolute;inset:0 0 -10px\}/);
});
