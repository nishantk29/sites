// Computer players: legal moves at every level, determinism, no peeking at the pile, speed.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as e from '../public/js/engine.js';
import * as ai from '../public/js/ai.js';

const play = (seed, level, seats, check) => {
  let g = e.newGame({ names: ['a', 'b', 'c', 'd'].slice(0, seats), seed });
  for (let i = 0; i < 500 && g.phase === 'play'; i += 1) {
    const m = ai.computerMove(g, level);
    check?.(g, m);
    g = e.apply(g, m);
  }
  return g;
};
const legal = (g, m) => e.legalMoves(g).some((x) => JSON.stringify(x) === JSON.stringify(m));

test('every level makes only legal moves and finishes games', () => {
  for (const level of ['easy', 'medium', 'hard']) {
    for (let seats = 2; seats <= 4; seats += 1) {
      const g = play(`legal-${level}${seats}`, level, seats, (s, m) => assert.ok(legal(s, m), `${level} ${JSON.stringify(m)}`));
      assert.equal(g.phase, 'over');
    }
  }
});

test('same seed, same computer moves', () => {
  const run = () => { const out = []; play('det', 'hard', 3, (g, m) => out.push(JSON.stringify(m))); return out.join('|'); };
  assert.equal(run(), run());
});

test('no peeking: the choice does not depend on the order of the pile', () => {
  play('leak', 'medium', 3, (g) => {
    const other = { ...g, pile: g.pile.slice().reverse() };
    for (const level of ['easy', 'medium', 'hard']) assert.deepEqual(ai.computerMove(g, level), ai.computerMove(other, level), level);
  });
});

test('Hard takes a waystone when the finishing stone is there', () => {
  const g = e.newGame({ names: ['a', 'b'], seed: 'take' });
  g.road = [{ kind: 'slate', size: 'tall', height: 12, first: 8, second: 3, stones: [{ seat: 0, kind: 'slate', n: 3, w: 9 }] }, g.road[1], g.road[2]];
  g.quarry = [{ kind: 'slate', n: 2 }, { kind: 'flint', n: 1 }, { kind: 'chalk', n: 1 }];
  assert.deepEqual(ai.computerMove(g, 'hard'), { type: 'lay', from: 'quarry', i: 0, at: 0 });
});

test('Hard answers quickly', () => {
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
