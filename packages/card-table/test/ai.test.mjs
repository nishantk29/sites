import assert from 'node:assert/strict';
import test from 'node:test';
import { search, createSearch, levelConfig, loadLevel, saveLevel, playSeeded, randomStrategy, levelStrategy, LEVELS } from '../ai/index.js';
import { toy, ALL } from './toy-trick-game.mjs';

const seeds = (n) => Array.from({ length: n }, (_, i) => i + 1);
const hard = { iterations: 600, maxMillis: 280 };
const searcher = (cfg) => (state, seat, rng) => search(toy, state, { ...cfg, seed: Math.floor(rng() * 2 ** 31) }).move;

test('search beats a random player at least 85% over 200 seeded deals (each played from both seats)', () => {
  const r = playSeeded(toy, [searcher(hard), randomStrategy(toy)], seeds(200), { duplicate: true });
  console.log(`  search vs random: ${(r.winRate[0] * 100).toFixed(1)}% (${r.wins[0]}-${r.wins[1]}, ${r.draws} drawn)`);
  assert.ok(r.winRate[0] >= 0.85, `win rate ${r.winRate[0]}`);
});

test('same seed, same move and same stats', () => {
  const state = toy.initial(7);
  const a = search(toy, state, { iterations: 300, seed: 5 });
  const b = search(toy, state, { iterations: 300, seed: 5 });
  assert.deepEqual(a.children, b.children);
  assert.equal(a.move, b.move);
  assert.equal(a.iterations, 300);
});

test('maxMillis is respected to within 15%, even when each step is slow', () => {
  const slow = { ...toy, apply(s, m) { const t = performance.now(); while (performance.now() - t < 0.05); return toy.apply(s, m); } };
  for (const ms of [30, 100]) {
    const r = search(slow, toy.initial(3), { iterations: 1e9, maxMillis: ms, seed: 1 });
    assert.ok(r.iterations > 0 && r.ms <= ms * 1.15, `${r.ms.toFixed(1)}ms for a ${ms}ms budget`);
  }
});

test('the choice never depends on the opponent\'s real hidden cards, only on what the seat can see', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const state = toy.initial(seed);
    // a different but consistent deal: the opponent's hand swapped for cards from the unseen pool
    const unseen = ALL.filter((c) => !state.hands[0].includes(c) && !state.hands[1].includes(c));
    const swapped = { ...state, hands: [state.hands[0], unseen.slice(0, state.hands[1].length).sort((a, b) => a - b)] };
    assert.notDeepEqual(swapped.hands[1], state.hands[1]);
    const a = search(toy, state, { iterations: 400, seed: 9 });
    const b = search(toy, swapped, { iterations: 400, seed: 9 });
    assert.deepEqual(a.children, b.children, `seed ${seed}`);
    assert.equal(a.move, b.move);
  }
});

test('a lone legal move is returned without searching, and a custom rollout policy is used', () => {
  const state = { ...toy.initial(1), hands: [[1], [11]] };
  const r = search(toy, state, {});
  assert.deepEqual([r.move, r.iterations], [1, 0]);
  let calls = 0;
  search(toy, toy.initial(2), { iterations: 20, rolloutPolicy: (s, moves) => { calls += 1; return moves[0]; } });
  assert.ok(calls > 0);
});

test('levels: config values, bad names fall back to hard, and storage failures are safe', () => {
  assert.deepEqual(levelConfig('easy'), { iterations: 0, maxMillis: 0, noise: 0.2, useSearch: false });
  assert.deepEqual([levelConfig('medium').iterations, levelConfig('medium').maxMillis], [60, 80]);
  assert.deepEqual([levelConfig('hard').iterations, levelConfig('hard').maxMillis, levelConfig('hard').noise], [600, 280, 0]);
  assert.deepEqual(levelConfig('nonsense'), levelConfig('hard'));
  levelConfig('hard').iterations = 1;
  assert.equal(levelConfig('hard').iterations, 600, 'a copy each time');
  const mem = new Map();
  const store = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  assert.equal(loadLevel('hearts', store), 'hard');
  assert.equal(saveLevel('hearts', 'medium', store), true);
  assert.equal(loadLevel('hearts', store), 'medium');
  assert.equal(loadLevel('spades', store), 'hard');
  assert.equal(saveLevel('hearts', 'insane', store), false);
  const broken = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.equal(loadLevel('hearts', broken), 'hard');
  assert.equal(saveLevel('hearts', 'easy', broken), false);
  assert.equal(loadLevel('hearts', undefined), 'hard');
  assert.deepEqual(LEVELS, ['easy', 'medium', 'hard']);
});

test('on the toy game the levels are ordered: hard > medium > easy', () => {
  const run = (a, b) => { const r = playSeeded(toy, [levelStrategy(toy, a), levelStrategy(toy, b)], seeds(200), { duplicate: true }); console.log(`  ${a} vs ${b}: ${(r.winRate[0] * 100).toFixed(1)}%`); return r.winRate[0]; };
  assert.ok(run('hard', 'easy') >= 0.85);
  assert.ok(run('hard', 'medium') >= 0.6);
  assert.ok(run('medium', 'easy') >= 0.7);
});

test('a search run in slices is the same search: same move, same stats, however it is cut up', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const state = toy.initial(seed);
    const whole = search(toy, state, { iterations: 250, seed });
    for (const slice of [0, 0.2, 5, Infinity]) {
      const s = createSearch(toy, state, { iterations: 250, seed });
      let steps = 1;
      while (!s.step(slice)) steps += 1;
      const r = s.result();
      assert.equal(r.move, whole.move);
      assert.deepEqual(r.children, whole.children);
      assert.equal(r.iterations, 250);
      assert.ok(s.done);
      if (slice === 0) assert.equal(steps, 250, 'a zero slice still runs one whole iteration per step');
      if (slice === Infinity) assert.equal(steps, 1);
    }
  }
});

test('a sliced search keeps the overall time limit, counting the time between slices', async () => {
  const s = createSearch(toy, toy.initial(3), { iterations: 1e9, maxMillis: 60, seed: 1 });
  const t0 = performance.now();
  while (!s.step(10)) await new Promise((res) => setTimeout(res, 5));
  assert.ok(performance.now() - t0 <= 60 * 1.5, `took ${performance.now() - t0}`);
  assert.ok(s.result().iterations > 0);
});
