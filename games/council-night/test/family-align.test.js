// Family alignment: the footer links every Game Night game, and the Tools pill matches the other games
// (48px tall, weight 700, press scale switched off under reduced motion and with Animations off).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = (f) => fs.readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');

test('the footer is the kit footer (Credits, Made by hatethespurs); the light/dark switch is an icon in the kit top bar, no page-bar row', () => {
  assert.match(read('index.html'), /<a class="f-footer-credits" href="\/credits">Credits<\/a>/);
  assert.match(read('index.html'), /<button type="button" class="f-theme-toggle" data-theme-toggle aria-label="Switch to dark mode"/);
  const js = read('js/app.js');
  assert.doesNotMatch(js, /pageBar|dimBtn|data-dim|Low light/);
  assert.doesNotMatch(js, /themeToggle|\/js\/theme\.js/);
  assert.match(js, /localStorage\.removeItem\(`\$\{KEY\}\.dim`\)/);
});

test('Tools pill: min-height 48px, font-weight 700, no press transform under reduced motion or Animations off', () => {
  const css = read('redesign.css');
  const rule = css.match(/\.tabbar \.more-pill\{([^}]*)\}/)?.[1] || '';
  assert.match(rule, /min-height:48px/);
  assert.match(rule, /font-weight:700/);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\.tabbar \.more-pill\{transform:none!important\}\}/);
  assert.match(css, /html\.fx-off \.tabbar \.more-pill\{transform:none!important\}/);
});
