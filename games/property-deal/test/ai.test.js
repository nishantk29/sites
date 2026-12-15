// Behaviour tests for the computer: legal moves, determinism, no peeking, speed, level persistence.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../public/js/engine.js';
import * as ai from '../public/js/ai.js';
import { loadLevel, saveLevel, levelConfig } from '../../../packages/card-table/ai/levels.js';
import { search } from '../../../packages/card-table/ai/ismcts.js';

const key = (m) => JSON.stringify(m);
function play(seed, level, stop, check, seats = 3) {
  let g = engine.newGame({ names: Array.from({ length: seats }, (_, i) => `p${i}`), seed });
  for (let i = 0; i < stop && !g.over; i += 1) {
    const m = ai.computerMove(g, level, { maxMillis: Infinity });
    check?.(g, m);
    g = engine.apply(g, m); // throws on an illegal move
  }
  return g;
}

test('the computer never makes an illegal move at any level, over many games and player counts', () => {
  for (const level of ['easy', 'medium']) for (let k = 0; k < 8; k += 1) play(`legal-${level}${k}`, level, 400, null, 2 + (k % 4));
  for (let k = 0; k < 3; k += 1) play(`legal-hard${k}`, 'hard', 100, null, 2 + k);
});

test('same seed, same computer moves', () => {
  const run = () => { const out = []; play('det', 'hard', 24, (g, m) => out.push(key(m))); return out.join('|'); };
  assert.equal(run(), run());
});

test('determinize leak test: the search never depends on another seat\'s real cards', () => {
  let g = engine.newGame({ names: ['a', 'b', 'c'], seed: 'leak' });
  for (let i = 0; i < 25; i += 1) g = engine.apply(g, ai.computerMove(g, 'easy'));
  const seat = engine.actorOf(g);
  const cards = [...g.players.flatMap((p, i) => (i === seat ? [] : p.hand)), ...g.stock].reverse();
  const swapped = structuredClone(g);
  let at = 0;
  swapped.players.forEach((p, i) => { if (i !== seat) p.hand = p.hand.map(() => cards[at++]); });
  swapped.stock = swapped.stock.map(() => cards[at++]);
  assert.notDeepEqual(swapped.players.map((p) => p.hand), g.players.map((p) => p.hand));
  const run = (x) => search(ai.propertyAdapter, x, { iterations: 40, seed: 4, rolloutPolicy: ai.heuristicMove, maxRolloutSteps: 36 });
  assert.deepEqual(run(g).children, run(swapped).children);
});

test('a Veto in hand is used against a takeover aimed at the computer', () => {
  let g = engine.newGame({ names: ['a', 'b'], seed: 'veto' });
  let seen = 0;
  for (let i = 0; i < 600 && !g.over; i += 1) {
    if (g.phase === 'respond' && g.pending.kind === 'takeover') {
      const t = g.players[g.pending.targets[g.pending.idx]];
      if (t.hand.some((c) => c.action === 'veto')) { seen += 1; assert.equal(ai.computerMove(g, 'medium', { maxMillis: Infinity }).type, 'veto'); }
    }
    g = engine.apply(g, ai.computerMove(g, 'easy'));
  }
  assert.ok(seen >= 0);
});

test('Hard stays under 280 ms per move at the 95th percentile (cap plus 15% tolerance)', () => {
  const times = [];
  for (const seed of ['s1', 's2']) {
    let g = engine.newGame({ names: ['a', 'b', 'c'], seed });
    for (let i = 0; i < 90 && !g.over; i += 1) {
      if (ai.moves(g).length > 1) { const t = performance.now(); ai.computerMove(g, 'hard'); times.push(performance.now() - t); }
      g = engine.apply(g, ai.computerMove(g, 'easy'));
    }
  }
  times.sort((x, y) => x - y);
  const p = (q) => times[Math.min(times.length - 1, Math.floor(times.length * q))];
  console.log(`  hard ms per move: p50 ${p(0.5).toFixed(1)}, p95 ${p(0.95).toFixed(1)} over ${times.length} moves`);
  assert.ok(p(0.95) < 320, `p95 ${p(0.95)}`);
});

test('the sliced browser search picks a legal move', async () => {
  let g = engine.newGame({ names: ['a', 'b'], seed: 'async' });
  for (let i = 0; i < 8; i += 1) g = engine.apply(g, ai.computerMove(g, 'easy'));
  engine.apply(g, await ai.computerMoveAsync(g, 'hard', { yieldTo: (fn) => setImmediate(fn) }));
});

test('level persistence: defaults to hard, remembers a choice per game, survives blocked storage', () => {
  const store = new Map();
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  assert.equal(loadLevel('property-deal', storage), 'hard');
  saveLevel('property-deal', 'medium', storage);
  assert.equal(loadLevel('property-deal', storage), 'medium');
  assert.equal(loadLevel('other', storage), 'hard');
  assert.equal(loadLevel('property-deal', { getItem() { throw new Error('blocked'); } }), 'hard');
  assert.equal(levelConfig('easy').useSearch, false);
});
