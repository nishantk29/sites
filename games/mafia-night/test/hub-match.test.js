// Follow-up restyle (Dec 2026): Mafia Night's layout, type, boxes, header and footer match the Game Night hub.
// Only colour is Mafia's own. Static checks; the browser screenshots are in docs/followup-2026-12-03/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { siteFooter } from '../public/js/footer.js';
import { wordmark, mafiaMarkSvg } from '../public/js/flair.js';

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
  assert.match(html, /<h1 class="wordmark"><span class="mark-box" aria-hidden="true"><svg class="mafia-mark"/);
  assert.doesNotMatch(html, /wordmark-svg|wm-drips|dr-svg/);
});

test('every app bar uses the Mafia mark as its header icon, the same way on every page', () => {
  for (const f of ['js/host.js', 'js/player.js', 'js/faq.js']) {
    const s = rd(`public/${f}`);
    assert.doesNotMatch(s, /ui\('brand'\)/, f);
    assert.match(s, /\$\{mafiaMarkSvg\(\)\}/, f);
  }
});

test('boxes follow the hub: 3px ink outline, 4px corners, the hard offset shadow; no gradients on content or buttons', () => {
  const hub = strip(rd('public/redesign.css'));
  assert.match(hub, /\.whisper,\.guide,\.role-tile,\.role-group,\.followup,\.note\.is-private,\.sheet,\.callout\{[^}]*border-width:3px[^}]*border-radius:var\(--f-r-inset\)[^}]*box-shadow:5px 5px 0 var\(--f-ink\)/);
  assert.match(hub, /\.btn:not\(#v2\)\{[^}]*border:3px solid var\(--f-ink\)[^}]*border-radius:var\(--f-r-inset\)/);
  const raw = rd('public/redesign.css');
  const layer = raw.slice(raw.indexOf('Hub layer'));
  assert.doesNotMatch(strip(layer), /gradient/);
});

test('footer is the hub footer: Credits only, under a 2px ink rule', () => {
  const foot = siteFooter();
  assert.match(foot, /<summary>Credits<\/summary>/);
  assert.match(rd('public/redesign.css'), /\.site-foot\{border-top:2px solid var\(--f-ink\)/);
});

test('the home header keeps the All games back link', () => {
  assert.match(rd('public/index.html'), /class="hub-link" href="https:\/\/gamenight\.hatethespurs\.com\/"/);
  assert.match(rd('public/redesign.css'), /\.hub-link\{display:inline-flex[^}]*text-decoration:underline/);
});

test('home actions, Rules and How to play are flat hub boxes; no solid red panel; the primary is not a sticky band', () => {
  const raw = rd('public/redesign.css');
  const layer = raw.slice(raw.indexOf('hub components on the home'));
  assert.match(layer, /\.path,\.block,\.whisper,\.guide,\.wrap\.faq > \.faq-group,\.home-rules,\.home-how\{[^}]*border:3px solid var\(--f-ink\)[^}]*box-shadow:5px 5px 0 var\(--f-ink\)/);
  assert.match(layer, /\.how\{background:transparent/);
  assert.match(layer, /\.wrap\.home > \.home-cta,\.home-cta\{position:static/);
  assert.doesNotMatch(strip(layer), /position:sticky|position:fixed/);
  assert.match(rd('public/js/app.js'), /<div class="home-cta"><button type="button" class="btn big" data-a="hostLive">Host a game<\/button><\/div>/);
});
