// The hub's game links must exist in the first HTML response (no JavaScript needed), and must not drift from games.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd, loadGames } from './lib.mjs';
import { render, START, END, HELP_START, HELP_END, PICK_START, PICK_END } from '../scripts/prerender-games.mjs';

const html = rd('public/index.html');
const games = loadGames();
const shelf = html.slice(html.indexOf(START), html.indexOf(END));
const helpers = html.slice(html.indexOf(HELP_START), html.indexOf(HELP_END));
const visGames = games.filter((g) => g.visible && g.kind === 'game');
const visHelpers = games.filter((g) => g.visible && g.kind === 'helper');

test('with JavaScript off, every visible game is a real link with its name in the games shelf', () => {
  assert.ok(visGames.length >= 4);
  for (const g of visGames) {
    assert.ok(shelf.includes(`<a class="box" href="${g.href}"`) || shelf.includes(`<a class="box box--row" href="${g.href}"`), `${g.name}: link missing (run: node scripts/prerender-games.mjs)`);
    assert.ok(shelf.includes(`<span class="name">${g.name}</span>`), `${g.name}: name missing`);
  }
  assert.equal((shelf.match(/<li class="item">/g) || []).length, visGames.length, 'one list item per visible game, no more');
});
test('with JavaScript off, every visible helper tool is a real link on the Helpers shelf, under its own heading', () => {
  assert.ok(visHelpers.length >= 1);
  assert.match(helpers, /<h2 class="shelf-title" id="sh-helpers">Helpers<\/h2>/);
  for (const g of visHelpers) {
    assert.ok(helpers.includes(`<a class="box box--row" href="${g.href}"`), `${g.name}: link missing`);
    assert.ok(helpers.includes(`<span class="name">${g.name}</span>`), `${g.name}: name missing`);
    assert.ok(!shelf.includes(g.href), `${g.name} must not be on a game shelf`);
  }
  assert.equal((helpers.match(/<li class="item">/g) || []).length, visHelpers.length, 'one list item per visible helper, no more');
});
test("with JavaScript off, Tonight's pick is there with its Play link (the one filled primary)", () => {
  const pick = html.slice(html.indexOf(PICK_START), html.indexOf(PICK_END));
  assert.match(pick, /<a class="f-btn f-btn--primary" id="pick-play" href="https:\/\/[a-z]+\.hatethespurs\.com">Play<\/a>/);
});
test('the header and footer are kit blocks (filled by sync-kit), not written by this generator', () => {
  assert.ok(html.includes('<!-- gk-header {"name":"Game Night","family":"sites","menu":true} -->'));
  assert.ok(html.includes('<!-- gk-footer {} -->'));
  assert.doesNotMatch(html, /foot:start|foot-credits/);
});
test('hidden games are not in the static markup', () => {
  for (const g of games.filter((x) => !x.visible)) {
    assert.ok(!html.includes(g.href) && !html.includes(g.name), g.name);
  }
});
test('the pre-rendered blocks are exactly what the generator produces', () => {
  assert.equal(html, render(html), 'index.html is stale: run node scripts/prerender-games.mjs');
});
test('the meta description names every visible game', () => {
  const d = html.match(/<meta name="description" content="([^"]*)"/)[1];
  for (const g of games.filter((x) => x.visible)) assert.ok(d.includes(g.name), g.name);
  assert.ok(!d.includes('Black Aces'));
});
