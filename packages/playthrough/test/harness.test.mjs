// The harness must catch planted bugs and name a seed that replays them exactly; a green run proves nothing otherwise.
import assert from 'node:assert/strict';
import test from 'node:test';
import { runPlaythroughs, playOne, PlaythroughError, unserialisable, canonical, deckProblem, rngFor } from '../index.mjs';

// A toy race: two players add 1-3 to a shared total; whoever reaches 21 wins.
const race = (overrides = {}) => ({
  name: 'race',
  create: (seed) => ({ seed, total: 0, turn: 0, winner: null }),
  isOver: (s) => s.winner !== null,
  legal: () => [1, 2, 3].map((n) => ({ add: n })),
  pick: (s, rng) => ({ add: 1 + Math.floor(rng() * 3) }),
  apply: (s, m) => {
    const total = s.total + m.add;
    return { ...s, total, turn: 1 - s.turn, winner: total >= 21 ? s.turn : null };
  },
  result: (s) => (s.winner === null ? null : { winner: s.winner }),
  check: (s) => (s.total > 23 ? 'total overshot' : null),
  ...overrides,
});

test('a sound game passes every seed', () => {
  const out = runPlaythroughs(race(), { games: 30 });
  assert.equal(out.games, 30);
  assert.equal(out.results.length, 30);
});

test('seeds are fixed, so a run replays exactly', () => {
  assert.equal(playOne(race(), 'race-7').steps, playOne(race(), 'race-7').steps);
  assert.equal(rngFor('x')(), rngFor('x')());
});

test('a broken invariant fails with the seed and a replay command', () => {
  const bad = race({ check: (s) => (s.total === 13 ? 'unlucky thirteen' : null) });
  const err = assert.throws(() => runPlaythroughs(bad, { games: 50 }), PlaythroughError);
  void err;
  try { runPlaythroughs(bad, { games: 50 }); } catch (e) {
    assert.match(e.message, /seed race-\d+, step \d+: unlucky thirteen/);
    assert.match(e.message, /PLAYTHROUGH_SEED=race-\d+/);
    assert.throws(() => playOne(bad, e.seed), /unlucky thirteen/, 'the named seed replays the failure');
  }
});

test('an endless game hits the step cap', () => {
  const loop = race({ stepCap: 100, apply: (s) => ({ ...s, turn: 1 - s.turn }) });
  assert.throws(() => playOne(loop, 'race-1'), /step cap/);
});

test('an exception in apply is caught with its seed', () => {
  const boom = race({ apply: (s, m) => { if (s.total > 10) throw new Error('kaboom'); return race().apply(s, m); } });
  assert.throws(() => playOne(boom, 'race-2'), /seed race-2, step \d+: apply threw .*kaboom/s);
});

test('a move outside the legal list is caught', () => {
  const cheat = race({ pick: () => ({ add: 4 }) });
  assert.throws(() => playOne(cheat, 'race-3'), /not in the engine's legal moves/);
});

test('a game with no winner is caught', () => {
  assert.throws(() => playOne(race({ result: () => null }), 'race-4'), /no winner or score/);
});

test('state that does not survive a JSON save is caught', () => {
  const sets = race({ apply: (s, m) => ({ ...race().apply(s, m), seen: new Set([1]) }) });
  assert.throws(() => playOne(sets, 'race-5'), /not plain JSON: state.seen is a Set/);
  const nan = race({ apply: (s, m) => ({ ...race().apply(s, m), avg: s.total / 0 - Infinity }) });
  assert.throws(() => playOne(nan, 'race-5'), /state.avg is NaN/);
});

test('hidden randomness breaks resume-from-save and is caught', () => {
  const dice = race({ apply: (s, m) => race().apply(s, { add: m.add + (Math.random() < 0.5 ? 0 : 0.5) }), check: () => null, legal: undefined });
  assert.throws(() => runPlaythroughs(dice, { games: 20 }), /did not finish the same way|replaying/);
});

test('helpers', () => {
  assert.equal(unserialisable({ a: [1, { b: 'x' }] }), null);
  assert.match(unserialisable({ a: [1, , 3] }), /hole/); // eslint-disable-line no-sparse-arrays
  assert.equal(canonical({ b: 1, a: 2 }), canonical({ a: 2, b: 1 }));
  assert.equal(deckProblem(['a', 'b'], 2), null);
  assert.match(deckProblem(['a', 'a'], 2), /two places/);
  assert.match(deckProblem(['a'], 2), /expected 2/);
});
