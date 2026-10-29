// The Play handoff (HANDOFF-SPEC.md, hub end) is intact.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd, stripCss, loadGames } from './lib.mjs';

const js = rd('public/app.js'), css = stripCss(rd('public/styles.css'));

test('overlay in the game colour fades in with the logo already at the pose (opacity only, the logo does not move), then location changes', () => {
  // Nishant, Oct 28 9:08 PM: "That logo moving on game night is kinda janky". The logo used to FLIP 2.8x scaled for 860 ms.
  assert.match(js, /hand\.style\.cssText = 'position:fixed;inset:0;z-index:30;[^']*background:' \+ bg/);
  assert.match(js, /const bg = bgOf\[sheet\.dataset\.game\]/);
  assert.match(js, /const logo = src\.cloneNode\(true\)/);
  assert.match(js, /const T = dur\(300\);\n\s+hand\.animate\(\[\{ opacity: 0 \}, \{ opacity: 1 \}\], \{ duration: T, easing: EASE, fill: 'forwards' \}\)/);
  assert.doesNotMatch(js, /logo\.animate\(/, 'the logo itself never animates');
  assert.match(js, /setTimeout\(\(\) => \{ location\.href = href; \}, T \+ 10\)/);
  assert.match(js, /const EASE = 'cubic-bezier\(\.2,\.8,\.2,1\)'/);
});
test('pose: 112px logo box drawn at its real size, centre at 45% of the viewport height, centred horizontally', () => {
  assert.match(js, /const k = 112 \/ r\.height, w = r\.width \* k/);
  assert.match(js, /left:' \+ \(innerWidth \/ 2 - w \/ 2\) \+ 'px;top:' \+ \(innerHeight \* 0\.45 - 56\) \+ 'px;width:' \+ w \+ 'px;height:112px/);
});
test('overlay colour per game matches the game page background', () => {
  const bg = Object.fromEntries(loadGames().map((g) => [g.id, g.bg]));
  assert.equal(bg.mafia, '#0b0a0c');
  assert.equal(bg.quest, '#17317E');
  assert.equal(bg.gilded, '#F07A22');
});
test('prefetch on pointerenter, touchstart and focus (link rel=prefetch + speculation rules)', () => {
  assert.match(js, /\['pointerenter', 'touchstart', 'focus'\]\.forEach\(\(t\) => c\.addEventListener\(t, \(\) => prefetch\(c\.href\)/);
  assert.match(js, /\['pointerenter', 'touchstart', 'focus'\]\.forEach\(\(t\) => go\.addEventListener\(t, \(\) => prefetch\(go\.href\)/);
  assert.match(js, /l\.rel = 'prefetch'/);
  assert.match(js, /type = 'speculationrules'/);
});
test('reduced motion / flat mode navigates immediately; the sheet exit is 280ms (scaled, within the 400ms budget); handoff clears on pageshow', () => {
  assert.match(js, /if \(flat\) return;\n\s+e\.preventDefault\(\)/);
  assert.match(css, /\.leaving \.sheet\{[^}]*transition:scale calc\(280ms \* var\(--dur-scale\)\)/);
  assert.match(js, /addEventListener\('pageshow', clearHand\)/);
});
test('the Play link still carries the game href and an aria-label', () => {
  assert.match(js, /go\.href = card\.getAttribute\('href'\)/);
  assert.match(js, /go\.setAttribute\('aria-label', 'Play ' \+ card\.dataset\.name\)/);
});
