import assert from 'node:assert/strict';
import test from 'node:test';
import { newGame, apply, score, landing, drop, maxTake, publicView, legalMoves, winners, InvalidMove, KINDS, COLS, CELLS, SHOWN, CURRENTS } from '../public/js/engine.js';

const empty = () => Array(CELLS).fill(null);
// Rows are written from the surface down, as the pool is seen; k m s u c, or . for open.
const poolOf = (...rows) => rows.reverse().flatMap((r) => [...r].map((ch) => ({ k: 'kelp', m: 'mussel', s: 'star', u: 'urchin', c: 'crab' }[ch] || null)));
const game = (n = 2, seed = 'seed') => newGame({ names: ['A', 'B', 'C', 'D'].slice(0, n), seed });

test('a new game shows three currents of four, and takes two to four players', () => {
  const s = game(4);
  assert.equal(s.currents.length, CURRENTS);
  for (const c of s.currents) assert.equal(c.length, SHOWN);
  assert.equal(s.players.length, 4);
  for (const n of [1, 5]) assert.throws(() => newGame({ names: Array(n).fill('x'), seed: 1 }), InvalidMove);
});

test('the same seed deals the same game and another seed does not', () => {
  assert.deepEqual(game(2, 'a').currents, game(2, 'a').currents);
  assert.notDeepEqual([game(2, 'a').currents, game(2, 'a').stock], [game(2, 'b').currents, game(2, 'b').stock]);
});

test('every bag holds four of each kind', () => {
  const s = game(2);
  const all = [...s.currents.flat(), ...s.stock];
  for (const k of KINDS) assert.equal(all.filter((x) => x === k).length, 4);
});

test('a creature sinks to the lowest open space of its column', () => {
  let p = empty();
  p = drop(p, 2, 'crab');
  p = drop(p, 2, 'kelp');
  assert.equal(p[2], 'crab');
  assert.equal(p[2 + COLS], 'kelp');
  assert.equal(landing(p, 2), 2 + 2 * COLS);
  p = drop(drop(p, 2, 'kelp'), 2, 'kelp');
  assert.equal(drop(p, 2, 'kelp'), null);
});

test('taking moves the front of one current into the pool in order, and the current refills', () => {
  const s = game();
  const [a, b, c, d] = s.currents[1];
  const t = apply(s, { type: 'take', current: 1, cols: [0, 0, 3] });
  assert.deepEqual([t.players[0].pool[0], t.players[0].pool[COLS], t.players[0].pool[3]], [a, b, c]);
  assert.equal(t.currents[1][0], d);
  assert.equal(t.currents[1].length, SHOWN);
  assert.deepEqual(t.currents[0], s.currents[0]);
  assert.equal(t.turn, 1);
  assert.deepEqual(t.last.kinds, [a, b, c]);
});

test('bad moves are refused and change nothing', () => {
  const s = game();
  const before = JSON.stringify(s);
  for (const move of [{ type: 'pass' }, { type: 'take', current: 3, cols: [0] }, { type: 'take', current: 0, cols: [] },
    { type: 'take', current: 0, cols: [0, 1, 2, 3] }, { type: 'take', current: 0, cols: [5] }, { type: 'take', current: '0', cols: [0] }]) {
    assert.throws(() => apply(s, move), InvalidMove, JSON.stringify(move));
  }
  assert.equal(JSON.stringify(s), before);
});

test('nobody takes more than they have room for, and a full pool is skipped', () => {
  const s = game();
  const nearly = empty().map((_, i) => (i < CELLS - 1 ? 'crab' : null));
  const t = { ...s, players: [{ name: 'A', pool: nearly }, s.players[1]] };
  assert.equal(maxTake(t), 1);
  assert.throws(() => apply(t, { type: 'take', current: 0, cols: [4, 4] }), InvalidMove);
  const u = apply(t, { type: 'take', current: 0, cols: [4] });
  assert.equal(u.turn, 1);
  const v = apply(u, { type: 'take', current: 0, cols: [0] });
  assert.equal(v.turn, 1, 'the full pool is passed over');
});

test('kelp scores by the height of each unbroken stack', () => {
  assert.equal(score(poolOf('k....', 'k....', 'k..k.', 'kk.k.')).kelp, 13 + 1 + 4);
  assert.equal(score(poolOf('k....', 'c....', 'k....', 'k....')).kelp, 4 + 1);
});

test('mussels score 3 each only when touching another', () => {
  assert.equal(score(poolOf('.....', '.....', '.....', 'm.mm.')).mussel, 6);
  assert.equal(score(poolOf('.....', '.....', 'm....', 'mm.m.')).mussel, 9);
  assert.equal(score(poolOf('.....', '.....', '.m...', 'm....')).mussel, 0, 'corners do not touch');
});

test('a starfish counts the different kinds beside it, not other starfish', () => {
  assert.equal(score(poolOf('.....', '.....', '.k...', 'msc..')).star, 3);
  assert.equal(score(poolOf('.....', '.....', '.....', 'kskss')).star, 2);
});

test('an urchin scores only with no urchin beside it', () => {
  assert.equal(score(poolOf('.....', '.....', '.....', 'u.uu.')).urchin, 3);
  assert.equal(score(poolOf('.....', '.....', '.u...', 'u....')).urchin, 6, 'corners do not touch');
});

test('a crab scores for each wall and the floor', () => {
  assert.equal(score(poolOf('.....', '.....', '.....', 'c.c.c')).crab, 4 + 2 + 4);
  assert.equal(score(poolOf('..c..', 'c...c', '.....', '.....')).crab, 4);
});

test('a full row with all five kinds earns 5, and the total adds up', () => {
  const s = score(poolOf('.....', '.....', '.....', 'kmsuc'));
  assert.equal(s.rows, 5);
  assert.equal(s.total, s.kelp + s.mussel + s.star + s.urchin + s.crab + s.rows);
  assert.equal(score(poolOf('.....', '.....', '.....', 'kmsuk')).rows, 0);
});

test('a whole game fills every pool, then ends and names the winner', () => {
  let s = game(3, 'whole');
  let guard = 0;
  while (s.phase === 'play' && guard++ < 200) s = apply(s, legalMoves(s).at(-1));
  assert.equal(s.phase, 'over');
  for (const p of s.players) assert.ok(p.pool.every(Boolean));
  assert.deepEqual(legalMoves(s), []);
  assert.throws(() => apply(s, { type: 'take', current: 0, cols: [0] }), InvalidMove);
  const best = Math.max(...s.players.map((p) => score(p.pool).total));
  for (const i of winners(s)) assert.equal(score(s.players[i].pool).total, best);
});

test('what anyone sees holds neither the seed nor the bag', () => {
  const s = game(2, 'secret-seed');
  const seen = JSON.stringify(publicView(s));
  assert.doesNotMatch(seen, /secret-seed|stock|seed|bags/);
  assert.deepEqual(Object.keys(publicView(s)).sort(), ['currents', 'last', 'moves', 'phase', 'players', 'turn']);
});
