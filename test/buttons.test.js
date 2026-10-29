// Colour and buttons: one gold primary per screen state, at most three button looks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd, stripCss, rulesFor } from './lib.mjs';

const css = stripCss(rd('public/styles.css')), idx = rd('public/index.html');

test('the hub screen defines exactly one family primary: Play in the sheet', () => {
  assert.equal((idx.match(/f-btn--primary/g) || []).length, 1);
  assert.match(idx, /<a class="go f-btn f-btn--primary" id="go"/);
  assert.doesNotMatch(idx, /f-btn--danger/);
});
test('only the family looks are used: no new filled/outlined variants of .f-btn in hub CSS', () => {
  assert.doesNotMatch(css, /\.f-btn--/);
  assert.doesNotMatch(css, /--goBg|--goInk/);
});
test('gold (the accent token) fills only Play and the install banner primary; it never fills a card chip or the footer', () => {
  // Play gets its gold from .f-btn--primary in family.css; the Gilded sheet swaps it for cream (that sheet's one primary), so no screen ever shows two gold buttons
  const fills = [...css.matchAll(/([^{}]+)\{([^{}]*background:var\(--f-accent\)[^{}]*)\}/g)].map((m) => m[1].trim());
  assert.deepEqual(fills, ['.pwa-bar button.pwa-go']);
  assert.doesNotMatch(css, /#F2C14E|#FFD25A/i.source ? /\.(go|foot|cta)[^{]*\{[^}]*(#F2C14E|#FFD25A)/i : /x^/);
});
test('install banner buttons map to the family looks: gold primary + outlined secondary, Rubik, never wrapping', () => {
  const go = rulesFor(css, /^\.pwa-bar button\.pwa-go$/)[0].body, x = rulesFor(css, /^\.pwa-bar button\.pwa-x$/)[0].body;
  assert.match(go, /background:var\(--f-accent\)/);
  assert.match(x, /background:transparent/);
  assert.match(x, /border:2px solid var\(--f-line\)/);
  assert.match(rulesFor(css, /^\.pwa-bar button$/)[0].body, /white-space:nowrap/);
  assert.match(rulesFor(css, /^\.pwa-bar button$/)[0].body, /font-family:var\(--f-ui-font\)/);
});
test('while the sheet is open the install banner is held back so Play stays the only gold button', () => {
  assert.match(rd('public/app.js'), /root\.dataset\.pwaQuiet = '1'/);
  assert.match(rd('public/app.js'), /delete root\.dataset\.pwaQuiet/);
  assert.match(css, /:root\[data-pwa-quiet\] \.pwa-bar\{visibility:hidden\}/);
});
test('Play is full width, uses the family primary and its label is sentence case', () => {
  assert.match(rulesFor(css, /^\.go$/)[0].body, /width:100%/);
  assert.match(idx, />Play<\/a>/);
});
test('one filled primary per sheet: Play is gold on every sheet except Gilded, where the same button is cream instead (never both)', () => {
  const gil = rulesFor(css, /^\.sheet\[data-game=gilded\] \.go$/);
  assert.equal(gil.length, 1);
  assert.match(gil[0].body, /background:#FFE9C7/);
  assert.doesNotMatch(gil[0].body, /f-accent/);
  // no other sheet overrides Play's fill, so each of them shows exactly one gold button (Play) and the banner is held back
  const others = rulesFor(css, /\.go\b/).filter((r) => /background/.test(r.body) && r.sel !== '.sheet[data-game=gilded] .go');
  assert.deepEqual(others.map((r) => r.sel), []);
  assert.equal((idx.match(/class="go /g) || []).length, 1);
});
test('Play keeps its size from main on every sheet: 76px tall, 34px label, weight 900, the drop shadow and press', () => {
  const go = rulesFor(css, /^\.go$/)[0].body;
  assert.match(go, /min-height:76px/);
  assert.match(go, /font-size:34px/);
  assert.match(go, /font-weight:900/);
  assert.match(go, /letter-spacing:\.01em/);
  assert.match(go, /box-shadow:0 8px 0 rgba\(0,0,0,\.28\)/);
  assert.match(rulesFor(css, /^\.go:active$/)[0].body, /transform:scale\(var\(--f-press-scale\)\)/); // .97 press (Nishant, 2026-10-29)
  for (const r of rulesFor(css, /\.go\b/)) if (r.sel !== '.go') assert.doesNotMatch(r.body, /min-height|font-size|font-weight/, r.sel);
});
