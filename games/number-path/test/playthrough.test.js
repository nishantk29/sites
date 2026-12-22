import assert from 'node:assert/strict';
import test from 'node:test';
import { runPlaythroughs } from '../../../packages/playthrough/index.mjs';
import { generate, neighbors, hashString } from '../public/js/engine.js';
import adapter from './playthrough.adapter.js';

test('seeded playthroughs: full games end cleanly, keep every rule and resume from a save', () => {
  runPlaythroughs(adapter);
});

// Found by the deep playthrough run: when randomPath ran out of search budget it left the last cell on the path, so the
// search went on from a stale tip and could finish a "path" with a diagonal jump. That puzzle showed all 25 numbers and
// could never be solved (the dailies for 2029-05-26 and 2029-07-10 were two of them).
test('regression: the solution path never jumps, even when the search runs out of budget', () => {
  for (const seed of [hashString('number-path-288'), hashString('number-path-867'), hashString('number-path|2029-05-26')]) {
    const { solution } = generate(seed);
    for (let k = 1; k < solution.length; k += 1) assert.ok(neighbors(solution[k - 1]).includes(solution[k]), `step ${k + 1} of seed ${seed}`);
  }
});
