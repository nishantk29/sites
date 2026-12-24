import assert from 'node:assert/strict';
import test from 'node:test';
import { runPlaythroughs } from '../../../packages/playthrough/index.mjs';
import adapter from './playthrough.adapter.js';

test('seeded playthroughs: full games end cleanly, keep every rule and resume from a save', () => {
  runPlaythroughs(adapter);
});
