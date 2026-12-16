// Behaviour tests for the computer: legal moves, determinism, no peeking, speed, level persistence.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../public/js/engine.js';
import * as ai from '../public/js/ai.js';
import { playSeeded } from '../../../packages/card-table/ai/arena.js';
import { loadLevel, saveLevel, levelConfig } from '../../../packages/card-table/ai/levels.js';
import { search } from '../../../packages/card-table/ai/ismcts.js';

const names = ['a', 'b', 'c', 'd'];
// Plays a seeded game with the computer in every seat, calling check() before each move, for at most `stop` moves.
function drive(seed, level, check, stop) {
  let g = engine.newGame({ names, seed });
  for (let i = 0; i < stop && g.phase !== 'game-over' && g.phase === 'round-over' === false; i += 1) {
    const move = ai.computerMove(g, level, { maxMillis: Infinity });
    check(g, move);
    g = engine.apply(g, move);
  }
  return g;
}
const legalIds = (g) => engine.legalPlays(g).map((c) => c.id);
const toMidHand = (seed) => {
  let g = engine.newGame({ names, seed });
  while (g.phase !== 'play' || g.trickNo < 5) g = engine.apply(g, ai.computerMove(g, 'easy'));
  return g;
};

test('the computer never makes an illegal move at any level', () => {
  for (const level of ['easy', 'medium', 'hard']) {
    drive(`legal-${level}`, level, (g, move) => {
      if (move.type === 'play') assert.ok(legalIds(g).includes(move.id), `${level} played ${move.id}`);
      engine.apply(g, move);
    }, 120);
  }
});

test('same seed, same computer moves', () => {
  const run = () => { const out = []; drive('det', 'hard', (g, m) => out.push(JSON.stringify(m)), 40); return out.join('|'); };
  assert.equal(run(), run());
});

test('determinize leak test: the search never depends on another seat\'s real cards', () => {
  const g = toMidHand('leak');
  const seat = g.turn;
  const pool = g.hands.flatMap((h, i) => (i === seat ? [] : h)).reverse();
  const swapped = structuredClone(g);
  let at = 0;
  swapped.hands = swapped.hands.map((h, i) => (i === seat ? h : h.map(() => pool[at++])));
  assert.notDeepEqual(swapped.hands, g.hands);
  const run = (x) => search(ai.heartsAdapter, ai.toSearchState(x, seat), { iterations: 120, seed: 4, rolloutPolicy: ai.heuristicPlay });
  assert.deepEqual(run(g).children, run(swapped).children);
});

test('Hard stays under 280 ms per move at the 95th percentile on mid-game states (280 ms cap plus 15% search tolerance)', () => {
  const times = [];
  for (const seed of ['speed1', 'speed2', 'speed3']) {
    let g = toMidHand(seed);
    for (let i = 0; i < 12 && g.phase === 'play'; i += 1) {
      if (legalIds(g).length > 1) { const t = performance.now(); ai.computerMove(g, 'hard'); times.push(performance.now() - t); }
      g = engine.apply(g, ai.computerMove(g, 'easy'));
    }
  }
  times.sort((x, y) => x - y);
  const p = (q) => times[Math.min(times.length - 1, Math.floor(times.length * q))];
  console.log(`  hard ms per move: p50 ${p(0.5).toFixed(1)}, p95 ${p(0.95).toFixed(1)} over ${times.length} moves`);
  assert.ok(p(0.95) < 320, `p95 ${p(0.95)}`);
});

test('the sliced browser search picks a legal move', async () => {
  const g = toMidHand('async');
  const move = await ai.computerMoveAsync(g, 'hard', { yieldTo: (fn) => setImmediate(fn) });
  assert.ok(legalIds(g).includes(move.id));
});

test('level persistence: defaults to hard, remembers a choice per game, survives blocked storage', () => {
  const store = new Map();
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  assert.equal(loadLevel('hearts', storage), 'hard');
  saveLevel('hearts', 'easy', storage);
  assert.equal(loadLevel('hearts', storage), 'easy');
  assert.equal(loadLevel('other', storage), 'hard');
  assert.equal(loadLevel('hearts', { getItem() { throw new Error('blocked'); } }), 'hard');
  assert.equal(levelConfig('easy').useSearch, false);
});
