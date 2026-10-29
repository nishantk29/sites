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
test('the Play handoff moves nothing: one opacity fade of 300ms (--dur-scale 1 since 2026-10-29), the logo never animates', () => {
  const play = js.slice(js.indexOf("go.addEventListener('click'"), js.indexOf("addEventListener('pageshow', clearHand)"));
  const anims = [...play.matchAll(/(\w+)\.animate\(\[([^\]]*)\]/g)];
  assert.equal(anims.length, 1);
  assert.equal(anims[0][1], 'hand');
  assert.doesNotMatch(anims[0][2], /transform|left|top|width|height/);
  assert.match(play, /const T = dur\(300\)/);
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

// Follow-up, Oct 28 9:43 PM ET: nothing on the hub loops (the Quest pennant fluttered forever), and opening a game is one short fade.
const html = rd('public/index.html'), games = rd('public/games.js');
const rest = ['error.css', 'error.html', '404.html', 'footer.js', 'pwa-install.js'].map((f) => [f, rd(`public/${f}`)]);
const scale = +(css + fam).match(/--dur-scale:\s*([\d.]+)/)[1];
test('no infinite or looping animation anywhere on the hub (CSS, inline styles, JS)', () => {
  for (const [f, src] of [['styles.css', css], ['family.css', fam], ['index.html', html], ['app.js', js], ['games.js', games], ...rest]) {
    assert.doesNotMatch(src, /\binfinite\b|iteration-count\s*:\s*(?!1\b)|iterations:\s*(Infinity|[2-9]|\d{2,})/, f);
  }
  for (const r of rules(css)) if (/\.flag\b/.test(r.sel)) assert.doesNotMatch(r.body, /animation(-name)?\s*:\s*(?!none)|will-change/, r.sel);
  assert.doesNotMatch(css, /@keyframes flutter/);
});
test('opening a game from the hub: one opacity fade of <= 300 ms at --dur-scale, then it navigates', () => {
  const play = js.slice(js.indexOf("go.addEventListener('click'"), js.indexOf("addEventListener('pageshow', clearHand)"));
  const base = +play.match(/const T = dur\((\d+)\)/)[1];
  assert.ok(base * scale <= 300, `${base} x ${scale}`);
  assert.match(play, /hand\.animate\(\[\{ opacity: 0 \}, \{ opacity: 1 \}\], \{ duration: T,/);
  assert.match(play, /setTimeout\(\(\) => \{ location\.href = href; \}, T \+ 10\)/);
});
