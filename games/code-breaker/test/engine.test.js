import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CARS, LEVELS, LEVEL_ORDER, MAX_HINTS, config, makeRng, newGame, score, swap, send, hint, hintsLeft, sendsLeft, alreadySent, stillOpen, orders, isOrder, same,
} from '../public/js/engine.js';

const game = (over = {}) => ({ level: 'easy', secret: [0, 1, 2, 3, 4], order: [1, 0, 2, 3, 4], sends: [], pins: [], status: 'playing', ...over });

test('the three levels: 5, 6 and 7 cars with 7, 8 and 9 trains', () => {
  assert.deepEqual(LEVEL_ORDER.map((l) => [LEVELS[l].cars, LEVELS[l].sends]), [[5, 7], [6, 8], [7, 9]]);
  assert.equal(CARS.length, 7);
  assert.equal(new Set(CARS.map((c) => c.letter)).size, 7);
  assert.throws(() => config('expert'), RangeError);
});

test('score counts cars in place, cars that belong nearer the engine and cars that belong nearer the tail', () => {
  assert.deepEqual(score([0, 1, 2, 3], [0, 2, 3, 1]), { home: 1, forward: 1, back: 2 });
  assert.deepEqual(score([0, 1, 2, 3], [0, 1, 2, 3]), { home: 4, forward: 0, back: 0 });
  for (const s of orders(4)) for (const o of orders(4)) {
    const r = score(s, o);
    assert.equal(r.home + r.forward + r.back, 4);
    assert.equal(r.forward > 0, r.back > 0, 'a car cannot need to move one way with none going the other');
    assert.equal(r.home === 4, same(s, o));
  }
});

test('a new game deals a real order, lines the cars up wrong, and never repeats the last secret', () => {
  for (let seed = 0; seed < 300; seed++) {
    const level = LEVEL_ORDER[seed % 3];
    const g = newGame({ level, rng: makeRng(seed) });
    assert.ok(isOrder(g.secret, LEVELS[level].cars) && isOrder(g.order, LEVELS[level].cars));
    assert.ok(!same(g.secret, g.order));
    assert.ok(!same(newGame({ level, rng: makeRng(seed), last: g.secret }).secret, g.secret));
  }
});

test('swapping is the only move and leaves pinned cars alone', () => {
  assert.deepEqual(swap(game(), 0, 1).order, [0, 1, 2, 3, 4]);
  const pinned = game({ pins: [1] });
  assert.equal(swap(pinned, 0, 1), pinned);
});

test('sending answers, wins on the right order, and the same order cannot be sent twice', () => {
  let g = send(game());
  assert.deepEqual(g.sends[0], { order: [1, 0, 2, 3, 4], home: 3, forward: 1, back: 1 });
  assert.equal(alreadySent(g), true);
  assert.throws(() => send(g), RangeError);
  g = send(swap(g, 0, 1));
  assert.equal(g.status, 'won');
  assert.throws(() => send(g), /gone/);
});

test('the game is lost when the last train goes out wrong', () => {
  let g = game({ order: [4, 3, 2, 1, 0] });
  const wrong = orders(5).filter((o) => !same(o, g.secret));
  for (let i = 0; i < 7; i++) g = send({ ...g, order: wrong[i] });
  assert.equal(g.status, 'lost');
  assert.equal(sendsLeft(g), 0);
});

test('a tip pins one unknown car into its true place, at most twice', () => {
  let g = newGame({ level: 'hard', rng: makeRng(4) });
  for (let k = 1; k <= MAX_HINTS; k++) {
    g = hint(g, makeRng(k));
    assert.equal(g.pins.length, k);
    for (const i of g.pins) assert.equal(g.order[i], g.secret[i]);
    assert.ok(isOrder(g.order, 7));
  }
  assert.equal(hintsLeft(g), 0);
  assert.equal(hint(g), g);
});

test('the "orders still fit" count only shrinks and always includes the answer', () => {
  for (let seed = 1; seed < 40; seed++) {
    const rng = makeRng(seed);
    let g = newGame({ level: 'medium', rng });
    while (g.status === 'playing') {
      const fit = orders(6).filter((o) => g.sends.every((s) => { const r = score(o, s.order); return r.home === s.home && r.forward === s.forward && r.back === s.back; }));
      assert.ok(fit.some((o) => same(o, g.secret)));
      g = send({ ...g, order: fit[Math.floor(rng() * fit.length)] });
    }
    assert.equal(g.status, 'won', 'anyone who only sends orders that still fit wins in time');
    const open = stillOpen(g);
    assert.equal(open.at(-1), 1);
    for (let i = 1; i < open.length; i++) assert.ok(open[i] <= open[i - 1]);
  }
});
