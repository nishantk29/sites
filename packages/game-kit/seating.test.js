import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moveSeat, seatOf, isValidOrder, joinOrder } from './seating.js';

test('moveSeat swaps a player with the seat above or below', () => {
  assert.deepEqual(moveSeat(['a', 'b', 'c'], 'b', -1), ['b', 'a', 'c']);
  assert.deepEqual(moveSeat(['a', 'b', 'c'], 'b', 1), ['a', 'c', 'b']);
});

test('moveSeat at either end changes nothing and never mutates the input', () => {
  const order = ['a', 'b', 'c'];
  assert.deepEqual(moveSeat(order, 'a', -1), ['a', 'b', 'c']);
  assert.deepEqual(moveSeat(order, 'c', 1), ['a', 'b', 'c']);
  moveSeat(order, 'b', 1);
  assert.deepEqual(order, ['a', 'b', 'c']);
});

test('moveSeat ignores an unknown player and rejects a bad direction', () => {
  assert.deepEqual(moveSeat(['a', 'b'], 'zz', 1), ['a', 'b']);
  assert.throws(() => moveSeat(['a', 'b'], 'a', 2), RangeError);
});

test('seatOf is the 0-based seat, or -1 when the player is not seated', () => {
  assert.equal(seatOf(['a', 'b', 'c'], 'c'), 2);
  assert.equal(seatOf(['a', 'b'], 'zz'), -1);
});

test('isValidOrder needs every player exactly once and nobody extra', () => {
  assert.equal(isValidOrder(['b', 'a'], ['a', 'b']), true);
  assert.equal(isValidOrder(['a', 'a'], ['a', 'b']), false);
  assert.equal(isValidOrder(['a'], ['a', 'b']), false);
  assert.equal(isValidOrder(['a', 'b', 'c'], ['a', 'b']), false);
  assert.equal(isValidOrder(['a', 'x'], ['a', 'b']), false);
});

test('joinOrder keeps the join order as a copy', () => {
  const ids = ['a', 'b'];
  const seats = joinOrder(ids);
  seats.push('c');
  assert.deepEqual(ids, ['a', 'b']);
});
