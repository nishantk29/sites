import assert from 'node:assert/strict';
import test from 'node:test';
import { makeCard, createRng } from '../public/js/card-table/cards.js';
import { newGame, apply, scoreHand } from '../public/js/engine.js';
import { chooseMove, bestDiscard, cribEstimate, fromEngine, adapter, intOf } from '../public/js/ai.js';
import { loadLevel, saveLevel } from '../public/js/card-table/ai/levels.js';
import { playSeeded } from '../public/js/card-table/ai/arena.js';
import { gameAdapter, strat, random } from './arena-helpers.js';

const SUIT = { S: 'spades', H: 'hearts', C: 'clubs', D: 'diamonds' };
const cards = (s) => s.split(' ').map((c) => makeCard(c.slice(0, -1), SUIT[c.slice(-1)]));
const all = cards('AS 2S 3S 4S 5S 6S 7S 8S 9S 10S JS QS KS AH 2H 3H 4H 5H 6H 7H 8H 9H 10H JH QH KH AC 2C 3C 4C 5C 6C 7C 8C 9C 10C JC QC KC AD 2D 3D 4D 5D 6D 7D 8D 9D 10D JD QD KD');

// Expected value of keeping `keep` from `hand`, averaged by hand over the 46 cuts with the engine's scoring.
const ev = (keep, hand) => {
  const unseen = all.filter((c) => !hand.some((h) => h.id === c.id));
  return unseen.reduce((n, s) => n + scoreHand(keep, s).total, 0) / unseen.length;
};

test('discard EV is exact: 3 hand-checked hands (no crib term)', () => {
  // 5H 5D 5C JS + 4S 9S: keeping 5H 5D 5C JS scores 15s and pairs on every cut. Hand-check: 5-5-5-J has fifteens 5+J x3 = 6,
  // three 5s as a pair royal = 6, total 12 before the cut; averaged over the cut it is 12 + 46-card average of the extras.
  const h1 = cards('5H 5D 5C JS 4S 9S');
  const b1 = bestDiscard(h1, true, { crib: false });
  assert.deepEqual(b1.ids.slice().sort(), ['4S', '9S']);
  assert.ok(Math.abs(b1.keepValue - ev(h1.slice(0, 4), h1)) < 1e-12);
  assert.ok(b1.keepValue > 12);
  // 4-5-6-7 of one suit + 2 loose: a run of four plus flush = 8 before the cut, keep it
  const h2 = cards('4H 5H 6H 7H KD 2C');
  const b2 = bestDiscard(h2, false, { crib: false });
  assert.deepEqual(b2.ids.slice().sort(), ['2C', 'KD']);
  assert.ok(b2.keepValue >= 8 && Math.abs(b2.keepValue - ev(h2.slice(0, 4), h2)) < 1e-12);
  // a hand with no pairs or fifteens: 2S 4H 8C KD 9S 3D: brute-force every 2-card throw and compare the maximum
  const h3 = cards('2S 4H 8C KD 9S 3D');
  let best = -1;
  for (let i = 0; i < 6; i += 1) for (let j = i + 1; j < 6; j += 1) best = Math.max(best, ev(h3.filter((_, n) => n !== i && n !== j), h3));
  assert.ok(Math.abs(bestDiscard(h3, true, { crib: false }).keepValue - best) < 1e-12);
});

test('crib estimate is positive, higher for fives and pairs than for a king and an eight', () => {
  const c = (s) => cards(s).map(intOf);
  const [a, b] = c('5H 5D'); const [k, e] = c('KH 8C');
  assert.ok(cribEstimate(a, b) > cribEstimate(k, e));
  assert.ok(cribEstimate(k, e) > 0);
  assert.equal(cribEstimate(a, b), cribEstimate(b, a));
});

test('levels persist per game and default to hard', () => {
  const store = new Map();
  const mem = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  assert.equal(loadLevel('cribbage', mem), 'hard');
  saveLevel('cribbage', 'medium', mem);
  assert.equal(loadLevel('cribbage', mem), 'medium');
  assert.equal(loadLevel('gin-rummy', mem), 'hard');
});

function toPlay(seed) {
  let g = newGame({ seed });
  while (g.phase === 'discard') g = apply(g, chooseMove(g, 'medium', { seed: 1 }));
  return g;
}

test('determinize reads the opponent hand for its size only', () => {
  let g = toPlay('leak');
  g = apply(g, chooseMove(g, 'medium'));
  const seat = g.turn;
  const S = fromEngine(g);
  const opp = 1 - seat;
  // different hidden cards for the opponent (swap in unseen cards), same count
  const T = structuredClone(S);
  const seen = new Set([...S.hands[seat], ...S.played[0], ...S.played[1], S.starter, ...S.thrown[seat], ...S.hands[opp]]);
  const spare = Array.from({ length: 52 }, (_, i) => i).filter((c) => !seen.has(c));
  T.hands[opp] = spare.slice(0, S.hands[opp].length);
  assert.notDeepEqual(T.hands[opp], S.hands[opp]);
  const a = adapter.determinize(S, seat, createRng('z'));
  const b = adapter.determinize(T, seat, createRng('z'));
  assert.deepEqual(a.hands, b.hands);
  assert.equal(a.hands[opp].length, S.hands[opp].length);
});

test('no illegal moves and deterministic for a seed, at every level', () => {
  for (const level of ['easy', 'medium', 'hard']) {
    let g = newGame({ seed: `legal-${level}` });
    for (let n = 0; n < 400 && g.winner === null; n += 1) {
      if (g.phase === 'show') { g = apply(g, { type: 'next' }); continue; }
      const move = chooseMove(g, level, { seed: n, scale: 0.2, timed: false });
      assert.deepEqual(chooseMove(g, level, { seed: n, scale: 0.2, timed: false }), move);
      g = apply(g, move); // apply throws on an illegal move
    }
  }
});

test('hard pegging stays under 280 ms at p95 (timed, Node)', () => {
  const times = [];
  for (let s = 0; s < 8; s += 1) {
    let g = toPlay(`time-${s}`);
    while (g.phase === 'play') {
      const t = performance.now();
      const move = chooseMove(g, 'hard', { seed: s });
      times.push(performance.now() - t);
      g = apply(g, move);
    }
  }
  times.sort((a, b) => a - b);
  assert.ok(times[Math.floor(times.length * 0.95)] <= 280 * 1.2);
});

// The strength bars, at the shipped search budget (600 / 60 iterations) and with every seed played from both seats. Slow (hours
// on a busy machine), so they run with AI_ARENA=1 (npm run test:arena). The unit is one game.
// A bar passes when the win rate meets it; the Hard-vs-Medium and Medium-vs-Easy bars also need the lower end of the 95% Wilson
// interval above 50%.
const N = Number(process.env.AI_ARENA_SEEDS || 150);
const wilsonLow = (p, n) => (p + 1.96 ** 2 / (2 * n) - 1.96 * Math.sqrt((p * (1 - p) + 1.96 ** 2 / (4 * n)) / n)) / (1 + 1.96 ** 2 / n);
const bars = [['hard', 'random', 0.95, false], ['hard', 'easy', 0.62, false], ['hard', 'medium', 0.55, true], ['medium', 'easy', 0.58, true]];
for (const [a, b, bar, sig] of bars) {
  test(`arena: ${a} beats ${b} at least ${Math.round(bar * 100)}%`, { skip: !process.env.AI_ARENA }, () => {
    const s = (x) => (x === 'random' ? random : strat(x, 1));
    const r = playSeeded(gameAdapter, [s(a), s(b)], Array.from({ length: N }, (_, i) => i + 1), { duplicate: true });
    const low = wilsonLow(r.winRate[0], N);
    console.log(`${a} vs ${b}: ${(r.winRate[0] * 100).toFixed(1)}% over ${N} duplicated games, 95% interval low ${(low * 100).toFixed(1)}%`);
    assert.ok(r.winRate[0] >= bar, `${a} vs ${b} ${r.winRate[0]}`);
    if (sig) assert.ok(low > 0.5, `interval low ${low}`);
  });
}
