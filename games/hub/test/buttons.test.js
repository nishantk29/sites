// Colour and buttons: one filled primary per screen, three button looks at most (the family's), accent fills only the primary.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd, stripCss, rulesFor } from './lib.mjs';

const css = stripCss(rd('public/styles.css')), idx = rd('public/index.html');

test("the hub screen has one family primary: Play on Tonight's pick, and no danger button", () => {
  assert.equal((idx.match(/f-btn--primary/g) || []).length, 1);
  assert.match(idx, /<a class="f-btn f-btn--primary" id="pick-play" href="[^"]+">Play<\/a>/);
  assert.doesNotMatch(idx, /f-btn--danger/);
});
test('only the family looks are used: every .f-btn-- variant named in the hub CSS is primary, secondary or danger', () => {
  const names = new Set([...css.matchAll(/\.f-btn--([\w-]+)/g)].map((m) => m[1]));
  assert.deepEqual([...names].filter((n) => !['primary', 'secondary', 'danger'].includes(n)), []);
  assert.doesNotMatch(css, /--goBg|--goInk/);
});
test('the accent fills only the primary-looking controls: the install banner primary and a pressed filter button', () => {
  // accent is the ink colour here, so a filled accent is the one heavy shape on the page; no card, footer or rail fills with it
  const fills = [...css.matchAll(/([^{}]+)\{([^{}]*background:var\(--f-accent\)[^{}]*)\}/g)].map((m) => m[1].trim()).sort();
  assert.deepEqual(fills, ['.f-btn[aria-pressed="true"]', '.pwa-bar button.pwa-go']);
});
test('pressed players chips show the primary look and unpressed ones the secondary look (aria-pressed, not a new style)', () => {
  assert.equal((idx.match(/aria-pressed="(true|false)" data-players=/g) || []).length, 5);
  assert.match(rulesFor(css, /^\.f-btn\[aria-pressed="true"\]$/)[0].body, /background:var\(--f-accent\)/);
  assert.match(rd('public/index.html'), /<button class="f-btn f-btn--secondary" type="button" aria-pressed="false" data-players="3-4">3-4<\/button>/);
});
test('install banner buttons map to the family looks: ink primary + outlined secondary, Geist, never wrapping', () => {
  const go = rulesFor(css, /^\.pwa-bar button\.pwa-go$/)[0].body, x = rulesFor(css, /^\.pwa-bar button\.pwa-x$/)[0].body;
  assert.match(go, /background:var\(--f-accent\)/);
  assert.match(x, /background:transparent/);
  assert.match(x, /border:2px solid var\(--f-ink\)/);
  assert.match(rulesFor(css, /^\.pwa-bar button$/)[0].body, /white-space:nowrap/);
  assert.match(rulesFor(css, /^\.pwa-bar button$/)[0].body, /font-family:var\(--f-ui-font\)/);
});
test('every button and the install banner keep the paper theme\'s 2px ink outline (owner, 2026-12-21) and the 4px corner, never a pill', () => {
  assert.match(rulesFor(css, /^\.f-btn$/)[0].body, /border-width:2px/);
  assert.doesNotMatch(css, /border-width:3px|border:3px/, 'one outline width on the page');
  assert.match(rulesFor(css, /^\.f-btn$/)[0].body, /border-radius:var\(--f-r-inset\)/);
  assert.doesNotMatch(css, /--f-r-pill/);
});
