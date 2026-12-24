// Jank rules for the flat shelf: nothing moves layout while it animates, and every shadow is a hard offset (no blur).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const css = fs.readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');

test('no transition or keyframe moves layout (height, width, top, margin)', () => {
  for (const m of css.matchAll(/transition:([^;}]*)/g)) assert.doesNotMatch(m[1], /\b(height|width|top|left|margin|padding)\b/, m[0]);
  for (const m of css.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g)) assert.doesNotMatch(m[2], /\b(height|width|top|left|margin[\w-]*|padding[\w-]*)\s*:/, m[1]);
});
test('every box shadow is a hard offset with no blur radius, except the tiles, which lift on a soft shadow (Nishant, 2026-12-23)', () => {
  for (const m of css.matchAll(/box-shadow:([^;}]*)/g)) {
    const v = m[1].trim();
    if (v === 'none' || v === 'var(--tile-lift)' || v === 'var(--tile-press)') continue;
    assert.match(v, /^(-?\d+px -?\d+px 0 var\(--f-ink\)|var\(--f-card-shadow\)|var\(--f-ix-(rest|hover-offset)\) var\(--f-ink\))$/, v);
  }
});
test('the box moves on transform only, on the one short ease (the shadow is set, never animated)', () => {
  assert.match(css, /\.box\{--tile-lift:0 10px 22px -8px rgb\(0 0 0 \/ \.32\);--tile-press:0 3px 8px -4px rgb\(0 0 0 \/ \.3\);transition:transform var\(--f-ix-hover-ms\) var\(--f-ix-ease\)\}/);
});
