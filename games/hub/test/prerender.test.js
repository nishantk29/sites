// The hub's game links must exist in the first HTML response (no JavaScript needed), and must not drift from games.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd, loadGames } from './lib.mjs';
import { render, START, END, FOOT_START, FOOT_END } from '../scripts/prerender-games.mjs';

const html = rd('public/index.html');
const games = loadGames();
const shelf = html.slice(html.indexOf(START), html.indexOf(END));
const foot = html.slice(html.indexOf(FOOT_START), html.indexOf(FOOT_END));

test('with JavaScript off, every visible game is a real link with its name in the static shelf', () => {
  const vis = games.filter((g) => g.visible);
  assert.ok(vis.length >= 5);
  for (const g of vis) {
    assert.ok(shelf.includes(`<a class="box" href="${g.href}"`), `${g.name}: link missing (run: node scripts/prerender-games.mjs)`);
    assert.ok(shelf.includes(`<span class="name">${g.name}</span>`), `${g.name}: name missing`);
  }
  assert.equal((shelf.match(/<li class="item">/g) || []).length, vis.length, 'one list item per visible game, no more');
});
test('the footer repeats no game links: the shelf is the one list of games, and Credits stays', () => {
  for (const g of games.filter((x) => x.visible)) assert.ok(!foot.includes(g.href), g.name);
  assert.match(foot, /<summary[^>]*>Credits<\/summary>/);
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
