// The browser reads public/data/prompts.json, a copy of data/prompts.json. A drift would serve old answers.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('public/data/prompts.json is a byte-for-byte copy of data/prompts.json', () => {
  assert.equal(readFileSync('public/data/prompts.json', 'utf8'), readFileSync('data/prompts.json', 'utf8'),
    'run npm run sync-data');
});

test('the service worker precaches the bank and the daily module', () => {
  const sw = readFileSync('public/sw.js', 'utf8');
  assert.match(sw, /'\/data\/prompts\.json'/);
  assert.match(sw, /'\/js\/daily\.js'/);
});
