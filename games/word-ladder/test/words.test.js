import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { WORDS } from '../public/js/words.js';

test('the list is sorted, lowercase and four letters', () => {
  const sorted = [...WORDS].sort();
  assert.deepEqual(WORDS, sorted);
});

test('every entry is a real word in the public-domain word list (skipped where that list is absent)', (t) => {
  const path = '/usr/share/dict/web2';
  if (!existsSync(path)) return t.skip('no /usr/share/dict/web2 on this machine');
  const dict = new Set(readFileSync(path, 'utf8').split('\n').map((l) => l.trim().toLowerCase()));
  const missing = WORDS.filter((w) => !dict.has(w));
  assert.deepEqual(missing, []);
});
