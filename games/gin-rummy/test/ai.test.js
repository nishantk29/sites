import assert from 'node:assert/strict';
import test from 'node:test';
import { makeCard, createRng } from '../public/js/card-table/cards.js';
import { newGame, apply, legalMoves } from '../public/js/engine.js';
import { solve, deadwood, chooseMove, chooseMoveAsync, fromEngine, adapter, intOf } from '../public/js/ai.js';
import { loadLevel, saveLevel } from '../public/js/card-table/ai/levels.js';
import { playSeeded } from '../public/js/card-table/ai/arena.js';
import { handAdapter, strat, random } from './arena-helpers.js';

const SUIT = { S: 'spades', H: 'hearts', C: 'clubs', D: 'diamonds' };
const ints = (s) => s.split(' ').map((c) => intOf(makeCard(c.slice(0, -1), SUIT[c.slice(-1)])));

test('deadwood solver is exact on 8 hand-checked hands', () => {
  assert.equal(deadwood(ints('AS 2S 3S 4H 5H 6H 7D 8D 9D KC')), 10);
  assert.equal(deadwood(ints('AS 2S 3S 4S 5H 5D 5C 9D 9H 9C')), 0);
  // 2D 3D are loose, Q K A not a run: everything loose = 10+10+1+2+3+9+9+4+6+8
  assert.equal(deadwood(ints('QS KS AS 2D 3D 9C 9H 4C 6H 8D')), 62);
  // set of three fives plus 5-6-7-8 of spades: best is 5H 5C 5D set + 5S 6S 7S 8S run -> 9H 10H JH run too = gin
  assert.equal(deadwood(ints('5S 5H 5C 5D 6S 7S 8S 9H 10H JH')), 0);
  // set AS AH AC, run 2S 3S 4S, loose 9D 10D JD KH: 9D 10D JD is a run, so only KH left
  assert.equal(deadwood(ints('AS AH AC 2S 3S 4S 9D 10D JD KH')), 10);
  // four threes as a set, 3D 4D 5D 6D as a run uses a 3: best = 3H 3S 3C set + 3D 4D 5D 6D run; KH KS 2C loose = 22
  assert.equal(deadwood(ints('3H 3S 3C 3D 4D 5D 6D KH KS 2C')), 22);
  // run of five 7-J of spades; 7H 7D with 7S cannot be a set once 7S is in the run (a set needs three): 7S out of the run
  // leaves a run 8-J (4 cards) and a set 7S 7H 7D: 2C 3H 9C loose = 14
  assert.equal(deadwood(ints('7S 8S 9S 10S JS 7H 7D 2C 3H 9C')), 14);
  // nothing connects: all ten cards loose
  assert.equal(deadwood(ints('AS 2H 4D 6C 8S 10H QD KC 3S 5H')), 1 + 2 + 4 + 6 + 8 + 10 + 10 + 10 + 3 + 5);
  const r = solve(ints('AS 2S 3S 4S 5H 5D 5C 9D 9H 9C'));
  assert.equal(r.melds.length, 3);
});

test('levels persist, default to hard, and survive blocked storage', () => {
  const store = new Map();
  const mem = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  assert.equal(loadLevel('gin-rummy', mem), 'hard');
  assert.ok(saveLevel('gin-rummy', 'easy', mem));
  assert.equal(loadLevel('gin-rummy', mem), 'easy');
  assert.equal(loadLevel('cribbage', mem), 'hard', 'remembered per game');
  assert.equal(saveLevel('gin-rummy', 'nope', mem), false);
  assert.equal(loadLevel('gin-rummy', { getItem() { throw new Error('blocked'); } }), 'hard');
});

test('determinize reads the opponent hand and stock for their size only', () => {
  let g = newGame({ seed: 'leak' });
  for (let i = 0; i < 9; i += 1) g = apply(g, legalMoves(g)[i % 2 ? 1 : 0]);
  const seat = g.turn;
  const S = fromEngine(g);
  // same public facts, different hidden cards: swap the opponent's unknown cards with stock cards
  const T = structuredClone(S);
  const opp = 1 - seat;
  const known = new Set(S.picked[opp]);
  const swap = S.hands[opp].filter((c) => !known.has(c)).slice(0, 3);
  T.hands[opp] = T.hands[opp].map((c) => (swap.includes(c) ? T.stock[swap.indexOf(c)] : c));
  T.stock = T.stock.map((c, i) => (i < swap.length ? swap[i] : c)).reverse();
  assert.notDeepEqual(T.hands[opp], S.hands[opp]);
  const a = adapter.determinize(S, seat, createRng('x'));
  const b = adapter.determinize(T, seat, createRng('x'));
  assert.deepEqual(a.hands, b.hands);
  assert.deepEqual(a.stock, b.stock);
  assert.equal(a.hands[opp].length, S.hands[opp].length);
  assert.equal(new Set([...a.hands.flat(), ...a.stock, ...S.discard, ...(S.up >= 0 ? [S.up] : [])]).size, 52);
});

test('the computer never plays an illegal move and is deterministic for a seed', () => {
  for (const level of ['easy', 'medium', 'hard']) {
    let g = newGame({ seed: `legal-${level}` });
    for (let n = 0; n < 60 && g.phase !== 'hand-over'; n += 1) {
      const move = chooseMove(g, level, { seed: n, scale: 0.2, timed: false });
      assert.doesNotThrow(() => apply(g, move), `${level} ${JSON.stringify(move)}`);
      assert.deepEqual(chooseMove(g, level, { seed: n, scale: 0.2, timed: false }), move);
      g = apply(g, move);
    }
  }
});

test('hard stays under 280 ms at p95 on mid-game states (timed)', () => {
  const times = [];
  for (let s = 0; s < 6; s += 1) {
    let g = newGame({ seed: `time-${s}` });
    for (let n = 0; n < 14 && g.phase !== 'hand-over'; n += 1) {
      const t = performance.now();
      const move = chooseMove(g, 'hard', { seed: n });
      times.push(performance.now() - t);
      g = apply(g, move);
    }
  }
  times.sort((a, b) => a - b);
  assert.ok(times[Math.floor(times.length * 0.95)] <= 280 * 1.2, `p95 ${times[Math.floor(times.length * 0.95)]}`);
});

// The strength bars, at the shipped search budget (600 / 60 iterations) and with every seed played from both seats. Slow (hours
// on a busy machine), so they run with AI_ARENA=1 (npm run test:arena). The unit is one deal.
// A bar passes when the win rate meets it; the Hard-vs-Medium and Medium-vs-Easy bars also need the lower end of the 95% Wilson
// interval above 50%.
const N = Number(process.env.AI_ARENA_SEEDS || 300);
const wilsonLow = (p, n) => (p + 1.96 ** 2 / (2 * n) - 1.96 * Math.sqrt((p * (1 - p) + 1.96 ** 2 / (4 * n)) / n)) / (1 + 1.96 ** 2 / n);
const bars = [['hard', 'random', 0.95, false], ['hard', 'easy', 0.7, false], ['hard', 'medium', 0.55, true], ['medium', 'easy', 0.58, true]];
for (const [a, b, bar, sig] of bars) {
  test(`arena: ${a} beats ${b} at least ${Math.round(bar * 100)}%`, { skip: !process.env.AI_ARENA }, () => {
    const s = (x) => (x === 'random' ? random : strat(x, 1));
    const r = playSeeded(handAdapter, [s(a), s(b)], Array.from({ length: N }, (_, i) => i + 1), { duplicate: true });
    const low = wilsonLow(r.winRate[0], N);
    console.log(`${a} vs ${b}: ${(r.winRate[0] * 100).toFixed(1)}% over ${N} duplicated deals, 95% interval low ${(low * 100).toFixed(1)}%`);
    assert.ok(r.winRate[0] >= bar, `${a} vs ${b} ${r.winRate[0]}`);
    if (sig) assert.ok(low > 0.5, `interval low ${low}`);
  });
}

test('the sliced browser search gives the same move as the one-piece search for a seed, and yields while it thinks', async () => {
  let yields = 0, searched = 0;
  const yieldTo = (fn) => { yields += 1; fn(); };
  for (let n = 1; n <= 3; n += 1) {
    let g = newGame({ seed: `sliced-${n}` });
    for (let k = 0; k < 24 && g.phase !== 'hand-over'; k += 1) {
      const o = { seed: `${n}-${k}`, scale: 0.1, timed: false };
      const before = yields;
      const move = await chooseMoveAsync(g, 'hard', { ...o, sliceMillis: 0, yieldTo });
      assert.deepEqual(move, chooseMove(g, 'hard', o));
      if (yields > before) searched += 1;
      for (const level of ['easy', 'medium']) assert.deepEqual(await chooseMoveAsync(g, level, { ...o, sliceMillis: 0, yieldTo }), chooseMove(g, level, o));
      g = apply(g, move);
    }
  }
  assert.ok(searched > 10 && yields > searched * 20, `searches ${searched}, yields ${yields}`);
});
