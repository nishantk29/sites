// The prompt bank must pass scripts/check-answers.mjs: tiers, counts, unique answers.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { validateBank } from '../scripts/check-answers.mjs';

test('data/prompts.json passes the answer checks', () => {
  const bank = JSON.parse(readFileSync('data/prompts.json', 'utf8'));
  assert.deepEqual(validateBank(bank), []);
});

test('the checks catch a missing tier and a clash between answers', () => {
  const answers = Array.from({ length: 25 }, (_, i) => ({ a: `Thing ${i}`, tier: 1 + (i % 5) }));
  assert.ok(validateBank({ prompts: [{ id: 'x', text: 'Name a thing.', category: 'c', answers }] }).some((e) => e.includes('no tier 6')));
  const ok = Array.from({ length: 25 }, (_, i) => ({ a: `Thing ${i}`, tier: 1 + (i % 6) }));
  const clash = [...ok, { a: 'thing 0', tier: 2 }];
  assert.ok(validateBank({ prompts: [{ id: 'x', text: 'Name a thing.', category: 'c', answers: clash }] }).some((e) => e.includes('clashes')));
  assert.deepEqual(validateBank({ prompts: [{ id: 'x', text: 'Name a thing.', category: 'c', answers: ok }] }), []);
});
