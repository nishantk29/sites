// The TV screen's layout rules, checked in CSS (no browser): at TV and laptop sizes every font size is 28px or more and
// on the type scale; the phone fallback (under 700px) stays on the scale and at 20px or more; no shadow, no hover-only
// rule, no motion. test/e2e/tv-layout.e2e.mjs measures the real page at 1920x1080, 1280x720 and 390 in a browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../public/tv.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const phoneAt = css.indexOf('@media (max-width: 699px)');
const tvPart = css.slice(0, phoneAt), phonePart = css.slice(phoneAt);
const SCALE = [15, 17, 20, 22, 28, 40, 64];
const sizes = (s) => [...s.matchAll(/font-size:\s*([^;}]+)/g)].map((m) => m[1].trim());

test('TV and laptop sizes: every font size is on the scale and 28px or more', () => {
  const s = sizes(tvPart); assert.ok(s.length >= 6);
  for (const v of s) { const px = /^(\d+)px$/.exec(v); assert.ok(px && SCALE.includes(+px[1]) && +px[1] >= 28, `font-size ${v}`); }
  assert.ok(s.includes('64px') && s.includes('40px'), 'key numbers are 64px and the announcement 40px');
});
test('phone fallback: on the scale, 20px or more', () => {
  assert.ok(phoneAt > 0);
  for (const v of sizes(phonePart)) { const px = /^(\d+)px$/.exec(v); assert.ok(px && SCALE.includes(+px[1]) && +px[1] >= 20, `font-size ${v}`); }
});
test('no resting shadow, hover-only rule, animation or scrolling on the TV', () => {
  assert.ok(!/box-shadow|text-shadow|:hover|animation|transition|@keyframes/.test(css));
  assert.match(tvPart, /\.tv \{[^}]*overflow: hidden/);
});
