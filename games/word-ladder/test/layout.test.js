// Regression: family.css's .f-wrap sets width:min(100%,..) plus padding without border-box, so the play screen was
// wider than a 390px phone (422px) and clipped its right edge. The game's styles must make .f-wrap border-box.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('.f-wrap is border-box so the play screen never exceeds the viewport', () => {
  const css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(css, /\.f-wrap\s*\{[^}]*box-sizing:\s*border-box/);
});

// Owner ask 2026-12-23 (redesign): a step is two taps on the game's own letters, so no phone keyboard covers the board.
test('letters are entered on the game pad, never a text box', () => {
  const js = readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
  assert.doesNotMatch(js, /h\('input'/);
  assert.match(js, /abcdefghijklmnopqrstuvwxyz/);
});

// Regression: "View today's result" showed the built-in shortest ladder, so the step count and share text were par,
// not the player's own. The solve now saves the player's path and the result screen shows it.
test("today's result shows the player's own ladder, and one step reads singular", () => {
  const js = readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
  assert.match(js, /writeJson\('wordladder\.daily', \{[^}]*path: game\.path\.slice\(\)/);
  assert.match(js, /isSolved\(game\.puzzle, done\.path\)/);
  assert.match(js, /Solved in \$\{steps\} step\$\{steps === 1 \? '' : 's'\}/);
});
