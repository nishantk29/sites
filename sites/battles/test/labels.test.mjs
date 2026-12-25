import test from 'node:test';
import assert from 'node:assert/strict';
import { clearOf } from '../public/js/engine/player.js';

test('a label stepped past one name does not land on a name placed earlier', () => {
  const placed = [{ x: 0, y: 30, w: 40, h: 20 }, { x: 0, y: 5, w: 40, h: 20 }];
  assert.equal(clearOf(placed, { x: 10, y: 10, w: 40, h: 20 }), 52);
});
