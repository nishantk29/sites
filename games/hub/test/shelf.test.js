// The shelf: every box comes from one template and has one size, set by one rule. Columns follow the room the shelf gets.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd, stripCss, rulesFor, loadGames, loadPage, visibleGames } from './lib.mjs';

const css = stripCss(rd('public/styles.css')), app = rd('public/app.js');
const win = loadPage();

test('every box comes from one template: the same markup, colour arrives only as the two custom properties', () => {
  const html = visibleGames().map(win.gnShelf.box).join('');
  for (const part of ['class="item"', 'class="box"', 'class="mark"', 'class="name"', 'class="tag-line"', 'class="meta"']) assert.ok(html.includes(part), part);
  assert.equal((html.match(/<li class="item">/g) || []).length, visibleGames().length);
  for (const g of visibleGames()) assert.ok(html.includes(`style="--c:${g.color};--t:${g.ink}"`), g.name);
  assert.doesNotMatch(html, /class="[^"]*\bg-/, 'no per-game class on a box');
});
test('the one box size is one rule: height comes from --box-h, set only on .shelf (per breakpoint), never per game', () => {
  const sizing = rulesFor(css, /^\.box$/).filter((r) => /(^|;)\s*(height|min-height|max-height|width|aspect-ratio)\s*:/.test(r.body));
  assert.equal(sizing.length, 1, 'one .box rule sets the size');
  assert.match(sizing[0].body, /height:var\(--box-h\)/);
  for (const r of rulesFor(css, /^\.(box|item)$/)) if (r.sel !== '.box') assert.doesNotMatch(r.body, /(^|;)\s*(height|min-height|max-height|width|aspect-ratio)\s*:/, r.sel);
  assert.deepEqual(rulesFor(css, /\.g-|\.mafia|\.quest|\.gilded|\.brass|\.odd/).map((r) => r.sel), [], 'no per-game rules');
  const boxH = [...css.matchAll(/--box-h:([^;}]+)/g)].map((m) => m[1]);
  assert.ok(boxH.length >= 3 && boxH.every((v) => /^\d+(\.\d+)?rem$/.test(v)), boxH.join(','));
});
test('columns: one on phones, two from 34rem of shelf width, three from 48rem, never four', () => {
  const s = css;
  assert.match(s, /\.shelf\{[^}]*grid-template-columns:minmax\(0,1fr\)/);
  assert.match(s, /@container \(min-width:34rem\)\{\.shelf\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(s, /@container \(min-width:48rem\)\{\.shelf\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.doesNotMatch(s, /repeat\(4,/);
  assert.match(s, /\.main\{container-type:inline-size/, 'the columns follow the shelf width, not the screen');
});
test('from 64rem the headline and the search sit in one band over the shelf, so the games start high', () => {
  assert.match(css, /@media \(min-width:64rem\)\{\s*\.page\{gap:var\(--f-section-gap\)\}\s*\.rail\{display:grid;grid-template-columns:minmax\(0,1fr\) minmax\(0,26rem\)/);
  assert.match(rd('public/index.html'), /<aside class="rail">[\s\S]*<h1>Game Night<\/h1>[\s\S]*id="filters"/);
  assert.match(rd('public/index.html'), /<main class="main" id="main">[\s\S]*<ul class="shelf" id="shelf"/);
});
test('the shelf is a plain list of links: no sheet, no rail dots, no coming-soon box', () => {
  const idx = rd('public/index.html');
  assert.doesNotMatch(idx, /id="sheet"|id="rail"|class="scrim"|id="tip"|g-soon/);
  assert.doesNotMatch(app, /dot|rail|sheet|coming/i);
});
test('Gilded keeps its colours and its own copy; the shelf gives it the same box as every game', () => {
  // This used to compare with origin/main:public/games.js, a path from the old one-app repo. In this monorepo that path does
  // not exist, so the check returned early and pinned nothing. The copy is now pinned here, word for word.
  const g = loadGames().find((x) => x.id === 'gilded');
  assert.equal(g.color, '#F07A22');
  assert.equal(g.ink, '#2A0606');
  assert.equal(g.name, 'The Gilded Chamber');
  assert.equal(g.href, 'https://gildedchamber.hatethespurs.com');
  assert.equal(g.players, '5 to 10 players');
  assert.equal(g.tag, 'Pass policies and find the hidden Boss.');
  assert.equal(g.about, 'Most players are Loyalists. The Syndicate hide among them, and one of them is the Boss. Vote in governments, pass Reforms or Decrees, and use the powers some Decrees give. The Loyalists win with five Reforms or by executing the Boss.');
});
