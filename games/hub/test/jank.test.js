// Jank rules for the flat shelf: nothing moves layout while it animates, and every shadow is a hard offset (no blur).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const css = fs.readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');

test('no transition or keyframe moves layout (height, width, top, margin)', () => {
  for (const m of css.matchAll(/transition:([^;}]*)/g)) assert.doesNotMatch(m[1], /\b(height|width|top|left|margin|padding)\b/, m[0]);
  for (const m of css.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g)) assert.doesNotMatch(m[2], /\b(height|width|top|left|margin[\w-]*|padding[\w-]*)\s*:/, m[1]);
});
test('every box shadow is a hard offset with no blur radius (the boxes and the install banner)', () => {
  for (const m of css.matchAll(/box-shadow:([^;}]*)/g)) {
    const v = m[1].trim();
    if (v === 'none') continue;
    assert.match(v, /^(-?\d+px -?\d+px 0 var\(--f-ink\)|var\(--f-card-shadow\)|var\(--f-ix-(rest|hover-offset)\) var\(--f-ink\))$/, v);
  }
});
test('the box moves on transform only, on the one short ease (the hard shadow stays put)', () => {
  assert.match(css, /\.box\{--f-ix-rest:5px 5px 0;transition:transform var\(--f-ix-hover-ms\) var\(--f-ix-ease\)\}/);
});
