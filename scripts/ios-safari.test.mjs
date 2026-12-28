import { test } from 'node:test';
import assert from 'node:assert/strict';
import { faults } from './ios-safari.mjs';

const good = { title: 'Game Night', styled: 2, words: 200, over: 0, text: 'Play a game' };

test('a good page has no faults', () => assert.deepEqual(faults(good), []));

test('empty, unstyled, error and too-wide pages are faults', () => {
  for (const bad of [{ words: 0 }, { styled: 0 }, { over: 40 }, { text: 'Error 1027' }, { title: '' }]) assert.equal(faults({ ...good, ...bad }).length, 1, JSON.stringify(bad));
});
