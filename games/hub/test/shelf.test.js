// The shelf: every box comes from one template and has one size, set by one rule. Columns follow the room the shelf gets.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd, stripCss, rulesFor, loadGames, loadPage, visibleGames } from './lib.mjs';

const css = stripCss(rd('public/styles.css')), app = rd('public/app.js');
const win = loadPage();

test('every box comes from one template: the same markup, colour arrives only as the two custom properties', () => {
  const html = visibleGames().map(win.gnShelf.box).join('');
  for (const part of ['class="item"', 'class="box"', 'class="mark"', 'class="name"', 'class="tag-line"', 'class="meta"', 'class="chip chip--n"']) assert.ok(html.includes(part), part);
  assert.equal((html.match(/<li class="item">/g) || []).length, visibleGames().length);
  for (const g of visibleGames()) assert.ok(html.includes(`style="--c:${g.color};--t:${g.ink}"`), g.name);
  assert.doesNotMatch(html, /class="[^"]*\bg-/, 'no per-game class on a box');
});
test('cards size to their content: no fixed height anywhere, 16px padding on every side, so text never meets the border', () => {
  for (const r of rulesFor(css, /^\.(box|item|shelf)$/)) assert.doesNotMatch(r.body, /(^|;)\s*(height|max-height|aspect-ratio)\s*:/, r.sel);
  assert.doesNotMatch(css, /--box-h/);
  const box = rulesFor(css, /^\.box$/)[0].body;
  assert.match(box, /padding:var\(--f-card-pad\)/);
  assert.deepEqual(rulesFor(css, /\.g-|\.mafia|\.quest|\.gilded|\.brass|\.odd/).map((r) => r.sel), [], 'no per-game rules');
});
test('lastSpan: the last card fills its row so no column is left empty', () => {
  const f = win.gnShelf.lastSpan;
  assert.deepEqual([f(11, 3), f(12, 3), f(10, 3), f(1, 3), f(11, 2), f(4, 2), f(5, 1), f(0, 3)], [2, 1, 3, 3, 2, 1, 1, 1]);
});
test('every card text colour reaches 4.5:1 on its card, and the ink is whichever of dark or cream reads better (one rule, both themes)', () => {
  const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const g of loadGames()) {
    const r = ratio(g.color, g.ink);
    assert.ok(r >= 4.5, `${g.name} ${g.ink} on ${g.color} is ${r.toFixed(2)}`);
    const darkInk = lum(g.ink) < 0.18, best = ratio(g.color, '#FFFFFF') >= ratio(g.color, '#1B1A17') ? 'light' : 'dark';
    assert.equal(darkInk ? 'dark' : 'light', best, `${g.name}: ink should be ${best}`);
  }
});
test('columns: one on phones, two from 34rem of shelf width, three from 48rem, never four', () => {
  const s = css;
  assert.match(s, /\.shelf\{[^}]*grid-template-columns:minmax\(0,1fr\)/);
  // a 12-cell grid: 2 per row = span 6, 3 per row = span 4, so a short last row can be centred
  assert.match(s, /@container \(min-width:34rem\)\{\.shelf\{--per:2;grid-template-columns:repeat\(12,minmax\(0,1fr\)\)\}\.shelf>\.item\{grid-column:span 6\}/);
  assert.match(s, /@container \(min-width:48rem\)\{\.shelf\{--per:3\}\.shelf>\.item\{grid-column:span 4\}/);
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
  assert.equal(g.players, '5-10 players');
  assert.equal(g.tag, 'Pass Reforms and unmask the hidden Boss.');
  assert.equal(g.about, 'Most players are Loyalists. The Syndicate hide among them, and one of them is the Boss. Vote in governments, pass Reforms or Decrees, and use the powers some Decrees give. The Loyalists win with five Reforms or by executing the Boss.');
});
