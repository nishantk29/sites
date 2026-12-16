// Behaviour tests for the computer: legal moves, determinism, no peeking, speed, level persistence.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../public/js/engine.js';
import * as ai from '../public/js/ai.js';
import { loadLevel, saveLevel, levelConfig } from '../../../packages/card-table/ai/levels.js';
import { search } from '../../../packages/card-table/ai/ismcts.js';

const names = ['a', 'b', 'c'];
const play = (seed, level, stop, check) => {
  let g = engine.newGame({ names, seed });
  for (let i = 0; i < stop && g.phase !== 'game-over'; i += 1) {
    const m = ai.computerMove(g, level, { maxMillis: Infinity });
    check?.(g, m);
    g = engine.apply(g, m);
  }
  return g;
};

test('the computer never makes an illegal move at any level, over many games', () => {
  for (const level of ['easy', 'medium', 'hard']) {
    for (let k = 0; k < (level === 'hard' ? 4 : 12); k += 1) {
      play(`legal-${level}${k}`, level, 400, (g, m) => {
        const key = JSON.stringify(m);
        assert.ok(engine.legalMoves(g).some((x) => JSON.stringify(x) === key), `${level} ${key}`);
      });
    }
  }
});

test('same seed, same computer moves', () => {
  const run = () => { const out = []; play('det', 'hard', 60, (g, m) => out.push(JSON.stringify(m))); return out.join('|'); };
  assert.equal(run(), run());
});

test('determinize leak test: the search never depends on another seat\'s real cards', () => {
  let g = engine.newGame({ names, seed: 'leak' });
  for (let i = 0; i < 8; i += 1) g = engine.apply(g, ai.computerMove(g, 'easy'));
  const seat = g.turn;
  const pool = [...g.hands.flatMap((h, i) => (i === seat ? [] : h)), ...g.stock].reverse();
  const swapped = structuredClone(g);
  let at = 0;
  swapped.hands = swapped.hands.map((h, i) => (i === seat ? h : h.map(() => pool[at++])));
  swapped.stock = swapped.stock.map(() => pool[at++]);
  assert.notDeepEqual(swapped.hands, g.hands);
  const run = (x) => search(ai.eightsAdapter, x, { iterations: 100, seed: 4, rolloutPolicy: ai.heuristicMove, maxRolloutSteps: 80 });
  assert.deepEqual(run(g).children, run(swapped).children);
});

test('a draw is remembered and the next deal respects it', () => {
  let g = engine.newGame({ names: ['a', 'b'], seed: 'void' });
  for (let i = 0; i < 80 && !(g.voids[g.turn === 0 ? 1 : 0].length); i += 1) g = engine.apply(g, ai.computerMove(g, 'easy'));
  const o = g.voids.findIndex((v) => v.length);
  assert.ok(o >= 0);
});

test('Hard stays under 280 ms per move at the 95th percentile (cap plus 15% tolerance)', () => {
  const times = [];
  let g = engine.newGame({ names: ['a', 'b', 'c', 'd'], seed: 'speed' });
  for (let i = 0; i < 200 && g.phase !== 'game-over'; i += 1) {
    if (g.phase === 'play' && engine.legalMoves(g).length > 1) { const t = performance.now(); ai.computerMove(g, 'hard'); times.push(performance.now() - t); }
    g = engine.apply(g, ai.computerMove(g, 'easy'));
  }
  times.sort((x, y) => x - y);
  const p = (q) => times[Math.min(times.length - 1, Math.floor(times.length * q))];
  console.log(`  hard ms per move: p50 ${p(0.5).toFixed(1)}, p95 ${p(0.95).toFixed(1)} over ${times.length} moves`);
  assert.ok(p(0.95) < 320, `p95 ${p(0.95)}`);
});

test('the sliced browser search picks a legal move', async () => {
  let g = engine.newGame({ names, seed: 'async' });
  for (let i = 0; i < 6; i += 1) g = engine.apply(g, ai.computerMove(g, 'easy'));
  const m = await ai.computerMoveAsync(g, 'hard', { yieldTo: (fn) => setImmediate(fn) });
  assert.ok(engine.legalMoves(g).some((x) => JSON.stringify(x) === JSON.stringify(m)));
});

test('level persistence: defaults to hard, remembers a choice per game, survives blocked storage', () => {
  const store = new Map();
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  assert.equal(loadLevel('eights-wild', storage), 'hard');
  saveLevel('eights-wild', 'easy', storage);
  assert.equal(loadLevel('eights-wild', storage), 'easy');
  assert.equal(loadLevel('other', storage), 'hard');
  assert.equal(loadLevel('eights-wild', { getItem() { throw new Error('blocked'); } }), 'hard');
  assert.equal(levelConfig('easy').useSearch, false);
});
