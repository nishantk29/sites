// The helper tools shelf: a second shelf under the games, with its own heading, the same box as the games, and one
// rendering path for both shelves. Helper tools are kind 'helper' in games.js and are never filtered or picked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd, loadGames, loadPage, visibleGames } from './lib.mjs';

const win = loadPage();
const idx = rd('public/index.html'), app = rd('public/app.js'), css = rd('public/styles.css');
const helpers = () => visibleGames().filter((g) => g.kind === 'helper');
const games = () => visibleGames().filter((g) => g.kind === 'game');

test('the helper shelf exists below the games, under the heading "Helper tools"', () => {
  const h = idx.indexOf('id="helpers-title"'), gamesEnd = idx.indexOf('<!-- games:end -->');
  assert.ok(h > gamesEnd && gamesEnd > 0, 'helper shelf after the games shelf');
  assert.match(idx, /<section class="helpers" aria-labelledby="helpers-title"><h2 class="helpers-title" id="helpers-title">Helper tools<\/h2>/);
  assert.match(idx, /<ul class="shelf" id="helpers" aria-label="Helper tools">/);
});
test('the helper shelf holds the Brass Wallet entry, with its href and its helper kicker line', () => {
  const b = loadGames().find((g) => g.id === 'brass');
  assert.equal(b.href, 'https://brasswallet.hatethespurs.com');
  assert.equal(b.color, '#2A2620');
  assert.equal(b.ink, '#F3E9D8');
  assert.deepEqual(helpers().map((g) => g.id), ['brass']);
  const html = win.gnShelf.box(b);
  assert.match(html, /<span class="kicker">Helper tool for Brass: Birmingham<\/span>/);
  assert.match(html, /href="https:\/\/brasswallet\.hatethespurs\.com"/);
});
test('the games shelf does not contain Brass Wallet, in the markup or in the page script', () => {
  const start = idx.indexOf('<!-- games:start'), end = idx.indexOf('<!-- games:end -->');
  const gamesMarkup = idx.slice(start, end);
  assert.ok(!gamesMarkup.includes('brasswallet.hatethespurs.com'));
  assert.ok(!gamesMarkup.includes('Brass Wallet'));
  assert.ok(!games().some((g) => g.id === 'brass'));
});
test('one rendering path per shelf: both shelves use the same box template and the same size rule', () => {
  const shelf = win.gnShelf.box;
  for (const g of visibleGames()) assert.ok(shelf(g).includes('class="box"'), g.name);
  assert.match(app, /S\.gamesOf\(visible\)/);
  assert.match(app, /S\.helpersOf\(visible\)/);
  assert.match(app, /helpers\.map\(S\.box\)/);
  assert.match(css, /\.shelf\{[^}]*display:grid/, 'the helper shelf uses the shared .shelf grid');
  assert.match(idx, /<ul class="shelf" id="helpers"/);
});
test('the helper tools shelf leaves the page while a search or filter is on, and the filters act on the games shelf only', () => {
  assert.match(app, /const shelf = document\.getElementById\('shelf'\)/);
  // A search or filter hides the helper section (helpers are never filtered one by one, the whole shelf steps aside).
  assert.match(app, /helperShelf\.closest\('\.helpers'\)\.hidden = filtering\(\)/, 'the helper section hides while filtering');
  assert.ok(!/boxes\s*=\s*[^;]*helper/.test(app), 'the filter boxes are games only');
});
test('a no-match search shows one message: the count line is hidden, the empty box carries the Clear action', () => {
  assert.match(app, /count\.hidden = shown === 0/);
  assert.match(idx, /<div class="empty" id="empty" hidden>/);
});
test('a helper tool and a hidden game never reach the shelves when hidden', () => {
  for (const g of loadGames().filter((x) => !x.visible)) assert.ok(!idx.includes(g.href), g.name);
});
test('the kind field and the kicker are documented for the next helper tool', () => {
  const readme = rd('README.md'), design = rd('DESIGN.md');
  assert.match(readme, /`kind`/);
  assert.match(design, /`kind`/);
  assert.match(design, /helper/i);
});
