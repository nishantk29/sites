import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { run, makePwaVersion } from './sync-kit.mjs';

test('every game copy of the kit matches packages/game-kit', async () => {
  assert.deepEqual(await run({ write: false }), []);
});

test('sync-kit restamps a make-pwa service worker (odd-card) the way its own test checks it', () => {
  const pub = new URL('../games/odd-card/public/', import.meta.url).pathname;
  const src = readFileSync(pub + 'sw.js', 'utf8');
  assert.equal(makePwaVersion(pub, src), src.match(/const VERSION = '([0-9a-f]{10})'/)[1]);
});
