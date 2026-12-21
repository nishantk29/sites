// The Helpers shelf: helper tools (kind 'helper' in games.js) sit on their own shelf under the games, in the same tile
// template, as compact rows. They are never Tonight's pick.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd, loadGames, loadPage, visibleGames } from './lib.mjs';

const win = loadPage();
const idx = rd('public/index.html');
const helpers = () => visibleGames().filter((g) => g.kind === 'helper');

test('the Helpers shelf sits below the game shelves, under the heading "Helpers", as rows', () => {
  const h = idx.indexOf('id="sh-helpers"'), gamesEnd = idx.indexOf('<!-- games:end -->');
  assert.ok(h > gamesEnd && gamesEnd > 0, 'helper shelf after the games');
  assert.match(idx, /<h2 class="shelf-title" id="sh-helpers">Helpers<\/h2>/);
  assert.match(idx, /<ul class="shelf shelf--rows" aria-labelledby="sh-helpers">/);
});
test('the Helpers shelf holds Brass Wallet, with its href and its helper line', () => {
  const b = loadGames().find((g) => g.id === 'brass');
  assert.deepEqual(helpers().map((g) => g.id), ['brass']);
  const html = win.gnShelf.tile(b, true);
  assert.match(html, /<span class="note">Helper tool for Brass: Birmingham<\/span>/);
  assert.match(html, /href="https:\/\/brasswallet\.hatethespurs\.com"/);
});
test('the game shelves do not contain Brass Wallet', () => {
  const games = idx.slice(idx.indexOf('<!-- games:start'), idx.indexOf('<!-- games:end -->'));
  assert.ok(!games.includes('brasswallet.hatethespurs.com'));
});
test('hidden entries never reach the page', () => {
  for (const g of loadGames().filter((x) => !x.visible)) assert.ok(!idx.includes(g.href), g.name);
});
test('the kind field is documented for the next helper tool', () => {
  assert.match(rd('README.md'), /`kind`/);
  assert.match(rd('DESIGN.md'), /`kind`/);
});
