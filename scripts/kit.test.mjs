import assert from 'node:assert/strict';
import test from 'node:test';
import { run } from './sync-kit.mjs';

test('every game copy of the kit matches packages/game-kit', async () => {
  assert.deepEqual(await run({ write: false }), []);
});
