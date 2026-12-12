// The Tools sheet cards and the Host panel keep the CSS that stops the iPhone layout bug (2026-12-10): .f-btn-row sets
// container-type:inline-size, so inside a centred grid item it has no width and its buttons spill out of the card. The
// browser check is test/e2e/tools-layout.e2e.mjs; this one runs in the unit suite so a CSS edit can't quietly undo it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../public/redesign.css', import.meta.url), 'utf8');
const ui = readFileSync(new URL('../public/js/table_ui.js', import.meta.url), 'utf8');

test('tool cards: one shrinkable column, rows stretched, buttons stretched to the card', () => {
  assert.match(css, /\.tool-grid\{[^}]*repeat\(2,minmax\(0,1fr\)\)[^}]*align-items:stretch/);
  assert.match(css, /\.tool-box\{[^}]*grid-template-columns:minmax\(0,1fr\)[^}]*justify-items:stretch/);
  assert.match(css, /\.tool-box > \.f-btn,\.tool-box > \.f-btn-row\{[^}]*width:100%/);
});
test('tool cards: 3px border, 4px radius, no resting shadow', () => {
  assert.match(css, /\.tool-box,\.f-btn\.tool\{[^}]*box-shadow:none[^}]*var\(--f-border\)[^}]*var\(--f-r-inset\)/);
});
test('the dice stepper is its own element, not the whole dice row', () => {
  assert.doesNotMatch(ui, /class="dice-row f-stepper"/);
  assert.match(ui, /<div class="dice-row"><span class="f-stepper">/);
});
test('host panel: help links are a one-per-line 52px list; the empty state is not an li; text is not text-wrap:pretty', () => {
  assert.match(ui, /<nav class="linkrow"/);
  assert.match(css, /\.linkrow a\{[^}]*min-height:var\(--f-btn-h\)/);
  assert.match(ui, /: '<p class="muted">Nobody else yet\.<\/p>'/);
  assert.match(css, /\.pane-sec\.dash p[^{]*\{[^}]*text-wrap:wrap/);
});
