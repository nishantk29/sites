import test from 'node:test';
import assert from 'node:assert/strict';
import { holding } from '../public/js/dice.js';

test('the holding line counts wild ones, except when bidding ones or in a palifico round', () => {
  const mine = [1, 1, 5, 3, 2];
  assert.equal(holding(mine, 5, false, 30), 'You hold 3 of these, counting ones. 30 dice are on the table.');
  assert.equal(holding(mine, 1, false, 30), 'You hold 2 of these. 30 dice are on the table.');
  assert.equal(holding(mine, 5, 'p1', 30), 'You hold 1 of these. 30 dice are on the table.');
});
