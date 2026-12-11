// Follow-up restyle (Dec 2026), then the design standard: Mafia Night's layout, type, boxes, header and footer are
// the shared kit's. Only colour and art are Mafia's own. Static checks; the browser screenshots are in docs/followup-2026-12-03/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { wordmark, mafiaMarkSvg } from '../public/js/flair.js';
const siteFooter = () => readFileSync(new URL('../public/index.html', import.meta.url), 'utf8').match(/<footer[\s\S]*?<\/footer>/)[0];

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

// Design standard (docs/design-standard.md, games template): the top bar and footer are static markup outside #app
// (index.html, print.html, help.html), so no JS template draws a <header> or <footer> (scripts/foundation-check.mjs).
test('the kit top bar is static in index.html, outside #app, and no JS file writes a header or footer', () => {
  const html = rd('public/index.html');
  assert.match(html, /<header class="f-header f-header--game">[\s\S]*?<a class="f-header-help" href="\/help"/);
  assert.ok(html.indexOf('<header class="f-header') < html.indexOf('<div id="app">'));
  for (const f of readdirSync(new URL('../public/js/', import.meta.url)).filter((x) => x.endsWith('.js'))) {
    assert.doesNotMatch(rd(`public/js/${f}`), /<(header|footer)\b/, f);
  }
});

test('boxes and buttons are the kit: f-box/f-card and f-btn; no gradients in the kit layer', () => {
  const app = rd('public/js/app.js');
  assert.match(app, /class="f-box f-card home-hero/);
  assert.doesNotMatch(app, /home-how"/); // the rules live on /help, not on the front page
  assert.doesNotMatch(pub, /class="btn[ "]/);
  const raw = rd('public/redesign.css');
  assert.doesNotMatch(strip(raw.slice(raw.indexOf("Kit components inside Mafia's screens"))), /gradient/);
});

test('footer is the kit footer: Credits and Made by hatethespurs', () => {
  const foot = siteFooter();
  assert.match(foot, /^<footer class="f-footer f-footer--game">/);
  assert.match(foot, /<a class="f-footer-credits" href="\/credits">Credits<\/a>/);
  assert.match(foot, /Made by hatethespurs/);
});

test('home: a headline card and one action set (Host a game, Join a game, Play on one phone), no rules, a How to play link, nothing sticky', () => {
  const app = rd('public/js/app.js');
  const home = app.slice(app.indexOf('function home()'), app.indexOf('// Role search and team filter'));
  assert.deepEqual([...home.matchAll(/class="f-btn f-btn--(?:primary|secondary)" (?:data-a="\w+"|href="#\/local")>([^<]+)</g)].map((m) => m[1]), ['Host a game', 'Join a game', 'Play on one phone']);
  assert.doesNotMatch(home, /Host on phones|f-rules|<ol/);
  assert.match(home, /href="\/help">How to play</);
  const raw = rd('public/redesign.css');
  // the play bar (.f-playbar) is sticky under the top bar on play screens; the home screen has none
  assert.doesNotMatch(strip(raw.slice(raw.indexOf("Kit components inside Mafia's screens"))).replace(/\.f-playbar\{[^}]*\}/, ''), /position:sticky|position:fixed/);
});
