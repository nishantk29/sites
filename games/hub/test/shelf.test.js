// The shelf: every box comes from one template and has one size, set by one rule. Columns follow the room the shelf gets.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';
import { rd, ROOT, stripCss, rulesFor, loadGames, loadPage, visibleGames } from './lib.mjs';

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
test('the headline and filters sit in a left rail beside the shelf from 64rem', () => {
  assert.match(css, /@media \(min-width:64rem\)\{\.page\{grid-template-columns:minmax\(16rem,20rem\) minmax\(0,1fr\)/);
  assert.match(rd('public/index.html'), /<aside class="rail">[\s\S]*<h1>Game Night<\/h1>[\s\S]*id="filters"/);
  assert.match(rd('public/index.html'), /<main class="main" id="home">[\s\S]*<ul class="shelf" id="shelf"/);
});
test('the shelf is a plain list of links: no sheet, no rail dots, no coming-soon box', () => {
  const idx = rd('public/index.html');
  assert.doesNotMatch(idx, /id="sheet"|id="rail"|class="scrim"|id="tip"|g-soon/);
  assert.doesNotMatch(app, /dot|rail|sheet|coming/i);
});
test('Gilded keeps its colours and copy from origin/main; the shelf gives it the same box as every game', () => {
  const g = loadGames().find((x) => x.id === 'gilded');
  assert.equal(g.color, '#F07A22');
  assert.equal(g.ink, '#2A0606');
  let main;
  try { main = execFileSync('git', ['show', 'origin/main:public/games.js'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return; }
  const old = {}; vm.runInNewContext(main, { window: old });
  const was = JSON.parse(JSON.stringify(old.GAMES)).find((x) => x.id === 'gilded');
  assert.equal(g.color, was.bg, 'the box colour is the one the Gilded Chamber had');
  for (const k of ['name', 'href', 'players', 'tag', 'about']) assert.equal(g[k], was[k], k);
});
