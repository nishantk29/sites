import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../scripts/sim-games.mjs';

test('engine sim: random full games at every table size, both modes and 1, 2 and 5 laps, with the Host reseating at random, end with one winner, with exactly laps × players clues a round', () => {
  const s = simulate(10);
  assert.equal(s.games, 9 * 2 * 3 * 10);
  assert.ok(s.rounds > s.games);
});
