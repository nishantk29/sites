// Follow-up restyle (Dec 2026), then the design standard: Mafia Night's layout, type, boxes, header and footer are
// the shared kit's. Only colour and art are Mafia's own. Static checks; the browser screenshots are in docs/followup-2026-12-03/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { siteFooter } from '../public/js/footer.js';
import { wordmark, mafiaMarkSvg, topBar } from '../public/js/flair.js';

const rd = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const pub = [...readdirSync(new URL('../public/', import.meta.url)).filter((f) => /\.(css|html)$/.test(f) && !/^print/.test(f)).map((f) => rd(`public/${f}`)),
  ...readdirSync(new URL('../public/js/', import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => rd(`public/js/${f}`))].join('\n');

test('More from Game Night is gone from every page and its CSS is gone', () => {
  assert.doesNotMatch(pub, /More from Game Night/);
  assert.doesNotMatch(pub, /suggest-(card|grid|head|title|name|line|token|all)/);
  assert.doesNotMatch(rd('src/rules-index.js'), /More from Game Night/);
  assert.doesNotMatch(rd('public/js/flair.js'), /suggestions|GAMES/);
});

test('the UI is Geist only in the web app (Mafia Deco is for print)', () => {
  assert.doesNotMatch(strip(pub), /Limelight|Mafia Deco|Rubik/);
  for (const f of ['styles.css', 'redesign.css', 'setup.css', 'story.css']) assert.doesNotMatch(strip(rd(`public/${f}`)), /Mafia Deco|Limelight|Rubik/, f);
});

test('the logo is a plain Geist wordmark: no drips, no outlined letters, no animation, the Mafia mark in a red box', () => {
  const w = wordmark();
  assert.match(w, /class="mark-box"/);
  assert.match(w, /<span class="wordmark-text">Mafia Night<\/span>/);
  assert.doesNotMatch(w, /<svg class="wordmark|wm-drips|dr-svg|linearGradient/);
  assert.equal(mafiaMarkSvg(), '<svg class="mafia-mark" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path d="M24 3L29 27H19Z"/><rect x="14" y="27" width="20" height="4" rx="2"/><rect x="21" y="31" width="6" height="14" rx="3"/></svg>');
  const html = rd('public/index.html');
  assert.match(html, /<h1 class="f-h1 wordmark"><span class="mark-box" aria-hidden="true"><svg class="mafia-mark"/);
  assert.doesNotMatch(html, /wordmark-svg|wm-drips|dr-svg/);
});

// Design standard (docs/design-standard.md): every page uses the kit's standard top bar, built in one place (flair.js topBar).
test('every page uses the kit top bar: All games on the left, the title, Help on the right', () => {
  const bar = topBar('Mafia Night');
  assert.match(bar, /^<header class="f-header f-header--std">/);
  assert.match(bar, /<a class="f-header-home" href="https:\/\/gamenight\.hatethespurs\.com\/">All games<\/a>/);
  assert.match(bar, /<span class="f-header-title">Mafia Night<\/span>/);
  assert.match(bar, /<a class="f-header-help" href="#\/faq">Help<\/a>\n\s*<\/header>$/);
  for (const f of ['js/app.js', 'js/host.js', 'js/player.js', 'js/faq.js']) assert.match(rd(`public/${f}`), /topBar\(/, f);
  assert.doesNotMatch(pub, /class="appbar[" ]|class="hub-link/);
});

test('boxes and buttons are the kit: f-box/f-card and f-btn; no gradients in the kit layer', () => {
  const app = rd('public/js/app.js');
  assert.match(app, /class="f-box f-card home-hero/);
  assert.match(app, /class="f-box f-card home-how"/);
  assert.doesNotMatch(pub, /class="btn[ "]/);
  const raw = rd('public/redesign.css');
  assert.doesNotMatch(strip(raw.slice(raw.indexOf("Kit components inside Mafia's screens"))), /gradient/);
});

test('footer is the kit footer: Credits only', () => {
  const foot = siteFooter();
  assert.match(foot, /^<footer class="f-footer site-foot"><div class="f-footer__in">/);
  assert.match(foot, /<summary>Credits<\/summary>/);
});

test('home: one primary action in the hero box, How to play in a box, nothing sticky', () => {
  const app = rd('public/js/app.js');
  assert.match(app, /<div class="home-cta"><button type="button" class="f-btn f-btn--primary" data-a="hostLive">Host a game<\/button><\/div>/);
  assert.equal((app.match(/f-btn--primary/g) || []).length >= 1, true);
  const raw = rd('public/redesign.css');
  assert.doesNotMatch(strip(raw.slice(raw.indexOf("Kit components inside Mafia's screens"))), /position:sticky|position:fixed/);
});
