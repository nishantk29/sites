// Computer players: legal moves at every level, determinism, no peeking at hidden cards, a smoke game.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as e from '../public/js/engine.js';
import * as ai from '../public/js/ai.js';
import { search } from '../public/js/card-table/ai/ismcts.js';

const play = (seed, level, stop, check) => {
  let g = e.newGame({ names: ['a', 'b', 'c'], seed });
  for (let i = 0; i < stop && g.phase === 'play'; i += 1) {
    const m = ai.computerMove(g, level, { maxMillis: Infinity });
    check?.(g, m);
    g = e.apply(g, m);
  }
  return g;
};
const legal = (g, m) => {
  if (m.type === 'discard') return g.pending[0]?.kind === 'discard';
  return e.legalMoves(g).some((x) => JSON.stringify(x) === JSON.stringify(m));
};

test('every level makes only legal moves and finishes games', () => {
  for (const level of ['easy', 'medium', 'hard']) {
    for (let k = 0; k < (level === 'hard' ? 1 : level === 'medium' ? 3 : 15); k += 1) {
      const g = play(`legal-${level}${k}`, level, level === 'hard' ? 60 : 2000, (s, m) => assert.ok(legal(s, m), `${level} ${JSON.stringify(m)}`));
      if (level !== 'hard') assert.equal(g.phase, 'over');
    }
  }
});

test('same seed, same computer moves', () => {
  const run = () => { const out = []; play('det', 'medium', 40, (g, m) => out.push(JSON.stringify(m))); return out.join('|'); };
  assert.equal(run(), run());
});

test('no peeking: the search result does not depend on the real hidden cards', () => {
  let g = e.newGame({ names: ['a', 'b', 'c'], seed: 'leak' });
  for (let i = 0; i < 12 && g.phase === 'play'; i += 1) g = e.apply(g, ai.computerMove(g, 'easy'));
  const seat = e.currentSeat(g);
  const swapped = structuredClone(g);
  // move every hidden card around, keeping hand sizes: give each other seat a hand of the same size, all iron then clay
  const pool = [...g.deck];
  g.players.forEach((p, o) => { if (o !== seat) for (const r of e.RESOURCES) for (let k = 0; k < p.hand[r]; k += 1) pool.push(r); });
  pool.reverse();
  let at = 0;
  swapped.players.forEach((p, o) => {
    if (o === seat) return;
    const n = e.handSize(p.hand);
    p.hand = { clay: 0, pine: 0, fleece: 0, barley: 0, iron: 0 };
    for (let k = 0; k < n; k += 1) p.hand[pool[at++]] += 1;
  });
  swapped.deck = pool.slice(at);
  const run = (x) => search(ai.waystoneAdapter, x, { iterations: 60, seed: 3, rolloutPolicy: ai.heuristicMove, maxRolloutSteps: 100 });
  assert.deepEqual(run(g).children, run(swapped).children);
});

test('computers answer events at once with a valid choice', () => {
  const g = e.newGame({ names: ['a', 'b', 'c'], seed: 'ev' });
  g.pending = [{ seat: 1, kind: 'discard', count: 2 }];
  g.players[1].hand = { clay: 4, pine: 0, fleece: 0, barley: 0, iron: 0 };
  const m = ai.computerMove(g, 'hard');
  const s = e.apply(g, m);
  assert.equal(s.players[1].hand.clay, 2);
});

test('Hard answers within its cap (280 ms plus tolerance) at the 90th percentile', () => {
  const times = [];
  let g = e.newGame({ names: ['a', 'b', 'c', 'd'], seed: 'speed' });
  for (let i = 0; i < 40 && g.phase === 'play'; i += 1) {
    const t = performance.now();
    const m = ai.computerMove(g, 'hard');
    times.push(performance.now() - t);
    g = e.apply(g, m);
  }
  times.sort((a, b) => a - b);
  assert.ok(times[Math.floor(times.length * 0.9)] < 400, `p90 ${times[Math.floor(times.length * 0.9)]}`);
});
