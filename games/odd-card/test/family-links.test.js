// Home screen family links, the menu sheet's name, the focus ring and the menu pill (cross-site review, 2026-11-21).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HUB, allGamesLink, allGamesMenuItem, creditsFooter } from '../public/js/games.js';

const read = (f) => readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');
const app = read('js/app.js');
const css = read('styles.css');

test('games.js: the hub link; the footer holds Credits only (no list of games)', () => {
  assert.equal(HUB, 'https://gamenight.hatethespurs.com');
  assert.equal(allGamesLink('<svg></svg>'), '<a class="allgames" href="https://gamenight.hatethespurs.com"><svg></svg><span>All games</span></a>');
  const f = creditsFooter();
  assert.match(f, /^<footer class="credits"><details><summary>Credits<\/summary>/);
  assert.equal((f.match(/<a /g) || []).length, 1, 'one link: the font licence');
  assert.doesNotMatch(f, /<li>|aria-current|hatethespurs/);
});

test('home screen renders the All games link and the Credits footer', () => {
  const home = app.slice(app.indexOf('function homeHTML'), app.indexOf('function dealBody'));
  assert.match(home, /<main class="wrap home">\$\{allGamesLink\(icons\.back\(\)\)\}<header>/);
  assert.match(home, /<\/div>\$\{creditsFooter\(\)\}<\/main>/);
  assert.doesNotMatch(home, /gamesFooter/);
  // every family link is a 44px tap target
  assert.match(css, /\.allgames\{[^}]*min-height:44px/);
  assert.match(css, /\.credits summary\{[^}]*min-height:44px/);
});

test('menu sheets: role=dialog takes its aria-label from the sheet title', () => {
  const src = app.slice(app.indexOf('function sheetsHTML'));
  const m = /const title = (\/.*\/)\.exec\(body\)/.exec(src);
  assert.ok(m, 'title is read from the sheet body');
  assert.match(src, /role="dialog" aria-modal="true" aria-label="\$\{title\}"/);
  const re = new RegExp(m[1].slice(1, -1));
  assert.equal(re.exec('<h2>Host Menu</h2><div class="menu">')[1], 'Host Menu');
  assert.equal(re.exec('<h2>Rules &amp; FAQ</h2><div>')[1], 'Rules &amp; FAQ');
});

test('focus ring: :focus-visible on every focusable, 3px, offset 3px (inset where .qa clips)', () => {
  // the ring is the page ink, so it reads in light and dark (ivory on black, near-black on paper)
  assert.match(css, /(^|\n):focus-visible\{outline:3px solid var\(--f-ink\);outline-offset:3px\}/);
  assert.doesNotMatch(css, /outline:4px/);
  assert.doesNotMatch(css, /button:focus-visible,input:focus-visible/);
  assert.match(css, /\.qa\{[^}]*overflow:hidden/);
  assert.match(css, /\.qa summary:focus-visible\{outline-offset:-3px\}/);
});

test('menu pill: weight 700, min-height 48px, press scale only under prefers-reduced-motion:no-preference', () => {
  const rule = /\n\.more-pill\{([^}]*)\}/.exec(css)[1];
  assert.match(rule, /font-weight:700/);
  assert.match(rule, /min-height:48px/);
  assert.equal((css.match(/\.more-pill:active\{transform/g) || []).length, 1);
  assert.match(css, /\n@media \(prefers-reduced-motion:no-preference\)\{\.more-pill:active\{transform:scale\(var\(--f-press-scale\)\)\}\}/);
});

test('menu sheets: both the host menu and the phone menu hold an All games row to the hub (same tab, 44px+ row)', () => {
  assert.equal(allGamesMenuItem(), '<a class="mbtn" href="https://gamenight.hatethespurs.com">All games</a>');
  assert.match(app, /<button class="mbtn" data-act="home">The Odd Card home<\/button>\s*\$\{allGamesMenuItem\(\)\}/);
  assert.match(read('js/phones.js'), /<button class="mbtn" data-act="settings">Settings<\/button>\s*\$\{allGamesMenuItem\(\)\}/);
  assert.doesNotMatch(allGamesMenuItem(), /target=/);
  assert.match(css, /\.mbtn\{[^}]*min-height:52px/);
  assert.match(css, /a\.mbtn\{text-decoration:none\}/);
});
