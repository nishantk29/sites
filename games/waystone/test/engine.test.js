// Rules tests (RULES.md), a legality fuzz and determinism.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as e from '../public/js/engine.js';
import { createRng } from '../public/js/card-table/cards.js';

const names = ['a', 'b', 'c'];
const way = (o = {}) => ({ kind: 'slate', size: 'broad', height: 9, first: 5, second: 2, stones: [], ...o });
const on = (seat, w) => ({ seat, kind: 'chalk', n: w, w });
const lay = (at = 0, i = 0) => ({ type: 'lay', from: 'quarry', i, at });

test('setup: 54 stones, three face up, and one waystone of each size on the road', () => {
  const g = e.newGame({ names, seed: 's' });
  assert.equal(e.STONES, 54);
  assert.equal(e.allStones(g).length, 54);
  assert.equal(g.quarry.length, 3);
  assert.deepEqual(g.road.map((w) => w.size).sort(), ['broad', 'low', 'tall']);
  assert.equal(g.waiting.length, 6);
  assert.deepEqual(g.pocket, [null, null, null]);
  assert.throws(() => e.newGame({ names: ['a'] }), e.InvalidMove);
  assert.throws(() => e.newGame({ names: ['a', 'b', 'c', 'd', 'e'] }), e.InvalidMove);
});

test('a stone weighs its number, and 1 more on a waystone of its own kind', () => {
  assert.equal(e.weightOf({ kind: 'slate', n: 2 }, way()), 3);
  assert.equal(e.weightOf({ kind: 'flint', n: 2 }, way()), 2);
});

test('laying a stone takes it from the quarry, refills, and passes the turn', () => {
  const g = e.newGame({ names, seed: 'l' });
  g.quarry = [{ kind: 'flint', n: 2 }, { kind: 'chalk', n: 1 }, { kind: 'slate', n: 1 }];
  g.road[0] = way();
  const s = e.apply(g, lay());
  assert.deepEqual(s.road[0].stones, [{ seat: 0, kind: 'flint', n: 2, w: 2 }]);
  assert.equal(s.quarry.length, 3);
  assert.equal(s.turn, 1);
  assert.equal(g.road[0].stones.length, 0, 'the earlier position is untouched');
});

test('the pocket holds one stone, which can be laid on a later turn', () => {
  const g = e.newGame({ names: ['a', 'b'], seed: 'p' });
  const kept = g.quarry[1];
  let s = e.apply(g, { type: 'keep', i: 1 });
  assert.deepEqual(s.pocket[0], kept);
  assert.equal(s.turn, 1);
  s = e.apply(s, lay());
  assert.throws(() => e.apply(s, { type: 'keep', i: 0 }), e.InvalidMove);
  assert.ok(!e.legalMoves(s).some((m) => m.type === 'keep'));
  s = e.apply(s, { type: 'lay', from: 'pocket', at: 1 });
  assert.equal(s.pocket[0], null);
  assert.equal(s.road[1].stones.at(-1).n, kept.n);
  assert.throws(() => e.apply(s, { type: 'lay', from: 'pocket', at: 1 }), e.InvalidMove);
});

test('standing: most weight first, and a tie goes to whoever laid there last', () => {
  assert.deepEqual(e.standing(way({ stones: [on(0, 3), on(1, 1), on(1, 2)] })).map((r) => r.seat), [1, 0]);
  assert.deepEqual(e.standing(way({ stones: [on(1, 2), on(0, 2)] })).map((r) => r.seat), [0, 1]);
});

test('reaching the height raises a waystone: heaviest, second and the last stone score', () => {
  const g = e.newGame({ names, seed: 'r' });
  g.road[0] = way({ stones: [on(1, 4), on(2, 3)] });
  g.quarry = [{ kind: 'flint', n: 2 }, { kind: 'flint', n: 1 }, { kind: 'flint', n: 1 }];
  const next = g.waiting[0];
  const s = e.apply(g, lay());
  assert.deepEqual(s.scores, [1, 5, 2]);
  assert.deepEqual(s.last.raised.gains, [1, 5, 2]);
  assert.equal(s.road[0], next);
  assert.equal(s.spent.length, 3);
  assert.equal(e.allStones(s).length, e.allStones(g).length);
});

test('a waystone with one builder pays no second prize', () => {
  const g = e.newGame({ names, seed: 'one' });
  g.road[0] = way({ height: 2 });
  g.quarry[0] = { kind: 'flint', n: 3 };
  const s = e.apply(g, lay());
  assert.deepEqual(s.scores, [6, 0, 0]);
  assert.equal(s.last.raised.second, null);
});

test('the seventh waystone raised ends the game; most points wins, then most waystones', () => {
  const g = e.newGame({ names, seed: 'end' });
  g.raised = Array.from({ length: 6 }, () => ({ first: 2 }));
  g.scores = [0, 9, 4];
  g.road[0] = way({ height: 1 });
  g.quarry[0] = { kind: 'flint', n: 3 };
  const s = e.apply(g, lay());
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.scores, [6, 9, 4]);
  assert.deepEqual(s.winners, [1]);
  assert.deepEqual(e.legalMoves(s), []);
  assert.throws(() => e.apply(s, lay()), e.InvalidMove);
  g.scores = [3, 9, 9];
  assert.deepEqual(e.apply(g, lay()).winners, [2], 'level on points, the one with more waystones wins');
});

test('the spent stones are shuffled back when the pile runs out', () => {
  const g = e.newGame({ names, seed: 'pile' });
  g.spent = g.pile.splice(0);
  const s = e.apply(g, lay());
  assert.equal(s.quarry.length, 3);
  assert.equal(s.spent.length, 0);
  assert.equal(e.allStones(s).length, 54);
});

test('legality fuzz: random play never loses a stone and every game ends', () => {
  for (let k = 0; k < 150; k += 1) {
    const rng = createRng(`fz${k}`);
    let g = e.newGame({ names: ['a', 'b', 'c', 'd'].slice(0, 2 + (k % 3)), seed: `f${k}` });
    for (let i = 0; i < 500 && g.phase === 'play'; i += 1) {
      const moves = e.legalMoves(g);
      assert.ok(moves.length > 0);
      g = e.apply(g, moves[Math.floor(rng() * moves.length)]);
      assert.equal(e.allStones(g).length, 54);
      for (const w of g.road) if (w) assert.ok(e.totalWeight(w) < w.height);
    }
    assert.equal(g.phase, 'over', `game ${k}`);
    assert.equal(g.raised.length, e.RAISE_TO_END);
    assert.ok(g.winners.length >= 1);
  }
});

test('same seed, same game; unknown moves are refused', () => {
  assert.deepEqual(e.newGame({ names, seed: 'd' }), e.newGame({ names, seed: 'd' }));
  const g = e.newGame({ names, seed: 'd' });
  assert.throws(() => e.apply(g, { type: 'build' }), e.InvalidMove);
  assert.throws(() => e.apply(g, lay(7)), e.InvalidMove);
  assert.throws(() => e.apply(g, lay(0, 9)), e.InvalidMove);
});
