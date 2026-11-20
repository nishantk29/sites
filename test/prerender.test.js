// The hub's game links must exist in the first HTML response (no JavaScript needed), and must not drift from games.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd, loadGames } from './lib.mjs';
import { render } from '../scripts/prerender-games.mjs';

const html = rd('public/index.html');
const games = loadGames();
const start = html.indexOf('<ul class="games"');
const block = html.slice(start, html.indexOf('</ul>', start));

test('index.html has a real link and name for every visible game', () => {
  const vis = games.filter((g) => g.visible);
  assert.ok(vis.length >= 5);
  for (const g of vis) {
    assert.ok(block.includes(`<a class="card" href="${g.href}"`), `${g.name}: link missing (run: node scripts/prerender-games.mjs)`);
    assert.ok(block.includes(`<span class="name">${g.name}</span>`), `${g.name}: name missing`);
  }
});
test('hidden games are not in the static markup', () => {
  for (const g of games.filter((x) => !x.visible)) {
    assert.ok(!html.includes(g.href) && !html.includes(g.name), g.name);
  }
});
test('the pre-rendered block is exactly what the generator produces', () => {
  assert.equal(html, render(html), 'index.html is stale: run node scripts/prerender-games.mjs');
});
test('the meta description names every visible game', () => {
  const d = html.match(/<meta name="description" content="([^"]*)"/)[1];
  for (const g of games.filter((x) => x.visible)) assert.ok(d.includes(g.name), g.name);
  assert.ok(!d.includes('Black Aces'));
});
