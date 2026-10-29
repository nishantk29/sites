// Nishant, Oct 28 9:08 PM ET: "That logo moving on game night is kinda janky". DESIGN-SKILL: no looping or decorative motion.
// The hub logos (header mark, card badges, sheet badge, Play handoff logo) never loop, never morph, and with reduced
// motion nothing moves at all.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd, stripCss } from './lib.mjs';
const js = rd('public/app.js'), css = stripCss(rd('public/styles.css')), fam = stripCss(rd('public/family.css'));
const rules = (c) => [...c.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].trim(), body: m[2] }));
const LOGO = /\.mark\b|\.badge\b|#sheet-badge|\.head h1/;

test('no infinite or looping animation on any logo', () => {
  for (const r of [...rules(css), ...rules(fam)]) if (LOGO.test(r.sel)) assert.doesNotMatch(r.body, /infinite|animation(-name)?\s*:\s*(?!none)/, r.sel);
  assert.doesNotMatch(js, /iterations:\s*Infinity/);
});
test('no badge morph between card and sheet (the logo flew under the sheet, vanished and popped in)', () => {
  assert.doesNotMatch(js, /gbadge/);
  assert.doesNotMatch(css, /gbadge/);
  assert.doesNotMatch(js, /\.badge'\)[^;\n]*\.style\.viewTransitionName/);
});
test('the Play handoff moves nothing: one opacity fade of 150ms base (300ms at --dur-scale 2), the logo never animates', () => {
  const play = js.slice(js.indexOf("go.addEventListener('click'"), js.indexOf("addEventListener('pageshow', clearHand)"));
  const anims = [...play.matchAll(/(\w+)\.animate\(\[([^\]]*)\]/g)];
  assert.equal(anims.length, 1);
  assert.equal(anims[0][1], 'hand');
  assert.doesNotMatch(anims[0][2], /transform|left|top|width|height/);
  assert.match(play, /const T = dur\(150\)/);
  assert.doesNotMatch(play, /transform/);
});
test('reduced motion: Play navigates at once, there are no view transitions, and the CSS switches the rest off', () => {
  assert.match(js, /const flat = reduce;/);
  assert.match(js, /if \(flat\) return;\n\s+e\.preventDefault\(\)/);
  assert.match(js, /const vtOK = !flat && /);
  const s = rd('public/styles.css');
  const rm = s.slice(s.indexOf('@media (prefers-reduced-motion:reduce){'));
  assert.match(rm, /\.home,[^{]*\{animation:none\}/);
});
