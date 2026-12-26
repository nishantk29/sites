import fsForArt from 'node:fs';
// The launcher page (owner, 2026-12-21: "more like a game hub"): one tile template for every game, shelves that scroll
// sideways on a phone and lie flat on a laptop, one border and one ink for every cover, and a details sheet on a native dialog.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd, stripCss, rulesFor, loadGames, loadPage, visibleGames } from './lib.mjs';

const css = stripCss(rd('public/styles.css')), app = rd('public/app.js'), idx = rd('public/index.html');
const win = loadPage();

test('every tile comes from one template: the same markup, colour arrives only as custom properties', () => {
  const html = visibleGames().map((g) => win.gnShelf.tile(g)).join('');
  for (const part of ['class="item"', 'class="box"', 'class="cover"', 'class="art"', 'class="name"', 'class="glance"', 'class="fact"']) assert.ok(html.includes(part), part);
  assert.equal((html.match(/<li class="item">/g) || []).length, visibleGames().length);
  for (const g of visibleGames()) assert.match(html, new RegExp(`data-id="${g.id}" style="--cl:#[0-9A-F]{6};--tl:#[0-9A-F]{6};--cd:#[0-9A-F]{6};--td:#[0-9A-F]{6}"`), g.name);
  assert.deepEqual(rulesFor(css, /\.g-|\.mafia|\.quest|\.gilded|\.brass|\.odd/).map((r) => r.sel), [], 'no per-game rules');
});
test('nothing boxed and no pills: tiles and the pick have no border in either theme (redesign, owner 2026-12-22)', () => {
  assert.match(rulesFor(css, /^\.box$/)[0].body, /border:0/);
  assert.doesNotMatch(rulesFor(css, /^\.pick$/)[0].body, /border/);
  assert.doesNotMatch(css, /border-color:var\(--c\)/, 'the old dark-mode outline swap is gone');
  assert.doesNotMatch(css, /\.chip/, 'no filled tag pills on the tiles');
  // the page picks one colour pair for the theme: light --cl/--tl, dark --cd/--td
  assert.match(css, /\.box,\.pick,\.sheet-cover\{--c:var\(--cl\);--t:var\(--tl\)\}/);
  assert.match(css, /:root\[data-theme="dark"\] :is\(\.box,\.pick,\.sheet-cover\)\{--c:var\(--cd\);--t:var\(--td\)\}/);
});
test('shelves: sideways scroll with snap and a peek on a phone, flat from 64rem; the daily set and helpers are compact rows', () => {
  const shelf = rulesFor(css, /^\.shelf$/)[0].body;
  assert.match(shelf, /grid-auto-flow:column/);
  assert.match(shelf, /grid-auto-columns:42%/, 'two tiles and a peek of the third on a phone');
  assert.match(shelf, /scroll-snap-type:x mandatory/);
  assert.match(css, /\.shelf>\.item\{scroll-snap-align:start/);
  assert.match(css, /@media \(min-width:64rem\)\{\.shelf\{[^}]*grid-auto-flow:row;grid-template-columns:repeat\(6,minmax\(0,1fr\)\);overflow:visible/);
  assert.match(css, /@media \(min-width:64rem\)\{\.shelf--rows\{grid-template-columns:repeat\(5,minmax\(0,1fr\)\)\}\}/);
  assert.match(win.gnShelf.shelf({ id: 'daily', title: 'D', games: [visibleGames()[0]] }), /class="shelf shelf--rows"/);
  assert.match(win.gnShelf.shelf({ id: 'party', title: 'P', games: [visibleGames()[0]] }), /class="shelf"/);
});
test('the page order: the question and players chips, Tonight\u2019s pick, Recently played, then the collection shelves and Helpers', () => {
  const at = (s) => { const i = idx.indexOf(s); assert.ok(i > 0, s); return i; };
  const order = ['<h1>What are we playing?</h1>', 'id="players"', 'class="tonight"', 'id="recent"', 'id="shelves"', 'id="helpers"'].map(at);
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.match(idx, /<main class="page" id="main">/);
});
test('the details sheet is the kit\u2019s native <dialog class="f-sheet"> (focus trap, Escape and inert page from the browser)', () => {
  assert.match(idx, /<dialog class="f-sheet sheet" id="sheet" aria-labelledby="sheet-title">/);
  assert.match(idx, /<button class="f-sheet__close" type="button" id="sheet-close" aria-label="Close">Close<\/button>/);
  assert.match(app, /sheet\.showModal\(\)/);
  assert.match(app, /history\.pushState/, 'the phone Back button closes the sheet');
  assert.match(app, /opener\.focus\(\)/, 'focus goes back to the tile');
  assert.match(app, /e\.metaKey \|\| e\.ctrlKey/, 'a new-tab click keeps its meaning');
  assert.match(win.gnShelf.details(visibleGames()[0]), /<h2 class="f-sheet__title" id="sheet-title">/);
});
test('Tonight\u2019s pick and Recently played are filled by app.js; the players choice is remembered on the device', () => {
  assert.match(app, /S\.tonight\(visible, state\.players, day, state\.turn\)/);
  assert.match(app, /read\('gn-recent', \[\]\)/);
  assert.match(app, /write\('gn-players', state\.players\)/);
  assert.match(idx, /<section class="shelf-sec" data-shelf="recent" aria-labelledby="sh-recent" id="recent" hidden>/);
});
test('Gilded keeps its colours and its own copy in games.js while hidden', () => {
  const g = loadGames().find((x) => x.id === 'gilded');
  assert.equal(g.visible, false);
  assert.equal(g.color, '#F07A22');
  assert.equal(g.ink, '#2A0606');
  assert.equal(g.name, 'The Gilded Chamber');
  assert.equal(g.href, 'https://gildedchamber.hatethespurs.com');
  assert.equal(g.tag, 'Pass Reforms and unmask the hidden Boss.');
});
test('Settings (owner, 2026-12-21): a page-level entry opens a sheet with Theme (Automatic, Light, Dark), Motion and Clear recently played', () => {
  assert.match(idx, /<button class="f-btn f-btn--secondary settings-entry" id="settings-open" type="button" aria-haspopup="dialog" hidden>Settings<\/button>/);
  assert.match(idx, /<dialog class="f-sheet sheet" id="settings" aria-labelledby="settings-title">/);
  const theme = idx.slice(idx.indexOf('data-setting="theme"'), idx.indexOf('data-setting="motion"'));
  assert.deepEqual([...theme.matchAll(/data-value="(\w+)">(\w+)</g)].map((m) => m.slice(1)), [['auto', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']]);
  // the theme rides the family's shared cookie and localStorage key (the head script reads them on every Game Night page)
  assert.match(app, /document\.cookie = `theme=\$\{v\}; Max-Age=31536000`/);
  assert.match(app, /document\.cookie = 'theme=; Max-Age=0'/, 'Automatic clears the saved choice');
  assert.match(app, /Domain=\.hatethespurs\.com/);
  assert.match(css, /:root\[data-motion="reduce"\] \.sheet\[open\]\{animation:none\}/);
  assert.match(css, /:root\[data-motion="reduce"\] :is\(\.box,\.f-btn\)\{transition:none\}/);
});

test('every game on the page has its own picture, and it is in the offline cache', () => {
  const fs = fsForArt, sw = fs.readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
  for (const g of [...visibleGames(), ...win.GAMES.filter((x) => x.visible && x.kind === 'helper')]) {
    assert.ok(win.gnShelf.ART.includes(g.id), `${g.name}: add it to tools/art/objects.js and ART`);
    assert.ok(fs.existsSync(new URL(`../public/art/${g.id}.webp`, import.meta.url)), g.id);
    assert.ok(sw.includes(`/art/${g.id}.webp`), `${g.id} precached`);
  }
});

test('each section stands on its own colour and says how much it holds (owner, 2026-12-26)', () => {
  for (const id of ['party', 'cards', 'daily', 'action']) assert.match(css, new RegExp(`\\[data-shelf="${id}"\\]\\{--sec:var\\(--sec-${id}\\)\\}`), id);
  assert.match(css, /\.tonight\{--sec:var\(--sec-pick\)\}/);
  // light, the device's dark and a chosen dark each set all four
  for (const id of ['pick', 'party', 'cards', 'daily', 'action']) assert.equal(css.split(`--sec-${id}:#`).length - 1, 3, id);
  assert.match(idx, /data-shelf="party"[\s\S]*?class="shelf-count">\d+ games</);
});

test('the controls the script turns on keep their place while it loads, so the page does not jump', () => {
  assert.match(css, /@media \(scripting:enabled\)\{[\s\S]*?\.players\[hidden\]\{display:flex!important;visibility:hidden\}/);
  assert.match(css, /#pick-next\[hidden\],#pick-info\[hidden\]\{display:inline-flex!important;visibility:hidden\}/);
});
