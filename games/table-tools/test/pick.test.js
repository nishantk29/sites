import assert from 'node:assert/strict';
import test from 'node:test';
import { randomBelow, shuffle, cryptoU32 } from '../public/js/pick.js';

const feed = (...values) => () => { assert.ok(values.length, 'ran out of numbers'); return values.shift(); };

test('a draw from the uneven tail of 2^32 is thrown away, so no seat is favoured', () => {
  for (const n of [2, 3, 5, 6, 7, 10]) {
    const limit = 2 ** 32 - (2 ** 32 % n);
    assert.equal(limit % n, 0, 'every result has the same number of ways to happen');
    assert.equal(randomBelow(n, feed(limit - 1)), n - 1, 'the last fair value counts');
    if (limit < 2 ** 32) {
      assert.equal(randomBelow(n, feed(limit, 0)), 0);
      assert.equal(randomBelow(n, feed(2 ** 32 - 1, 1)), 1);
    }
  }
});

test('the real source picks every player about equally (chi-square, 2 to 10 players)', () => {
  const RUNS = 40000;
  // one-in-a-million cut-offs for 1 to 9 degrees of freedom: a fair picker practically never fails
  const LIMIT = [23.9, 27.6, 30.7, 33.4, 35.9, 38.3, 40.5, 42.7, 44.8];
  for (let n = 2; n <= 10; n++) {
    const seen = new Array(n).fill(0);
    for (let i = 0; i < RUNS; i++) seen[randomBelow(n)]++;
    const want = RUNS / n;
    const chi = seen.reduce((s, x) => s + (x - want) ** 2 / want, 0);
    assert.ok(chi < LIMIT[n - 2], `${n} players: chi-square ${chi.toFixed(1)}`);
  }
});

test('a shuffle can reach every order, each from exactly one run of draws', () => {
  const orders = new Set();
  for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) for (let c = 0; c < 2; c++) orders.add(shuffle([1, 2, 3, 4], feed(a, b, c)).join(''));
  assert.equal(orders.size, 24);
  assert.deepEqual(shuffle([1], cryptoU32), [1]);
  const list = [1, 2, 3];
  shuffle(list);
  assert.deepEqual(list, [1, 2, 3], 'the list given is left alone');
});
