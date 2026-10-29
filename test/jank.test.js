// Jank fixes (Oct 29 2026): the home entrance is 180ms, the rail dot animates on transform and opacity (not height),
// the game sheet opens in 220ms, and the two hairline edges use one divider token. The Gilded card is not touched.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const css = fs.readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');

test('home entrance and search fade are 180ms (x --dur-scale, which is 1)', () => {
  assert.match(css, /\.home\{animation:home-in calc\(180ms \* var\(--dur-scale\)\)/);
  assert.match(css, /\.search input\{animation:gn-fade calc\(180ms \* var\(--dur-scale\)\)/);
});
test('no transition or keyframe moves layout (height, width, top, margin)', () => {
  for (const m of css.matchAll(/transition:([^;}]*)/g)) assert.doesNotMatch(m[1], /\b(height|width|top|left|margin|padding)\b/, m[0]);
  for (const m of css.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g)) assert.doesNotMatch(m[2], /\b(height|width|top|left|margin[\w-]*|padding[\w-]*)\s*:/, m[1]);
});
test('the current rail dot is a pill on ::after (scale and fade)', () => {
  assert.match(css, /\.rail button\[aria-current="true"\] span::after\{opacity:1;transform:none\}/);
});
test('hairline edges use the divider token', () => {
  assert.match(css, /--divider:#2C2C36;--divider-strong:#4A4A58;/);
  assert.doesNotMatch(css, /border:1px solid #2C2C36/);
});
