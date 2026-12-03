// Player counts on the hub boxes come from games.js. In The Odd Card the host holds a card and plays, so the count includes the host.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGames } from './lib.mjs';

const odd = () => loadGames().find((g) => g.id === 'odd');

test('The Odd Card says 4 to 12 players, host included, and its filter range is 4 to 12', () => {
  const g = odd();
  assert.equal(g.players, '4 to 12 players');
  assert.doesNotMatch(g.players, /Host/);
  assert.equal(g.min, 4);
  assert.equal(g.max, 12);
});
test('every game has a numeric minimum and a maximum that is a number or null (no upper limit)', () => {
  for (const g of loadGames()) {
    assert.equal(typeof g.min, 'number', g.id);
    assert.ok(g.max === null || (typeof g.max === 'number' && g.max >= g.min), g.id);
  }
  assert.equal(loadGames().find((g) => g.id === 'mafia').max, null, 'Mafia Night: 5 or more players, no upper limit');
});
