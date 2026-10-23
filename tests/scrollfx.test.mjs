import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { activeIndex } = createRequire(import.meta.url)('../public/scrollfx.js');

test('activeIndex rounds to the nearest chip', () => {
  assert.equal(activeIndex(0, 200, 3, 400), 0);
  assert.equal(activeIndex(90, 200, 3, 400), 0);
  assert.equal(activeIndex(110, 200, 3, 400), 1);
  assert.equal(activeIndex(200, 200, 3, 400), 1);
});
test('activeIndex returns the last chip at the end of the scroll', () => {
  assert.equal(activeIndex(299, 200, 3, 300), 2);
  assert.equal(activeIndex(300, 200, 3, 300), 2);
});
test('activeIndex clamps and survives bad input', () => {
  assert.equal(activeIndex(-50, 200, 3, 400), 0);
  assert.equal(activeIndex(9999, 200, 3, 0), 2);
  assert.equal(activeIndex(10, 0, 3, 100), 0);
  assert.equal(activeIndex(10, 200, 0, 100), 0);
});
