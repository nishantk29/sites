// Regressions from the 2026-12-15 visual pass: no min-height of 100svh on the screen (it pushes the footer below the fold),
// the play screen widens past the phone column on a laptop, the chosen suspect is filled (not an outline that looks like
// the focus ring), and Restart is off once the puzzle is solved.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
const js = readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');

test('the screen has no 100svh min-height and widens on a laptop', () => {
  assert.doesNotMatch(css, /100svh/);
  assert.match(css, /@media \(min-width:48rem\)\{\.screen\{max-width:var\(--f-maxw\)\}\}/);
});

test('the chosen suspect is filled, not outlined', () => {
  const rule = /\.wd-pick\[aria-checked="true"\]\{([^}]*)\}/.exec(css)?.[1] || '';
  assert.match(rule, /background:var\(--f-ink\)/);
  assert.doesNotMatch(rule, /outline/);
});

test('Restart is disabled and inert after a solve', () => {
  assert.match(js, /onclick: restart, disabled: state\.solved \|\| null/);
  assert.match(js, /function restart\(\) \{\n {2}if \(state\.solved\) return;/);
});
