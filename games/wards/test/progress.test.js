import assert from 'node:assert/strict';
import test from 'node:test';
import { makeProgress } from '../public/js/progress.js';

const box = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

test('keys, the best time and the last mat are kept after a reload', () => {
  const s = box(), a = makeProgress(s); assert.equal(a.begun(), false);
  a.found('latch', 2); a.found('latch', 0); a.found('latch', 2); a.stop('latch', { mark: 9 }, 1200); const b = makeProgress(s);
  assert.deepEqual(b.all.run, { id: 'latch', from: { mark: 9 }, time: 1200 }); assert.deepEqual(b.of('latch').keys, [0, 2]);
  b.finish('latch', 4000, 1); const c = makeProgress(s); assert.equal(c.all.run, null); assert.deepEqual(c.of('latch'), { done: true, keys: [0, 2], time: 4000, falls: 1 });
});
test('a slower time doesn’t replace the best one, and the settings are kept', () => {
  const s = box(), p = makeProgress(s); assert.equal(p.finish('box', 3000, 0).best, true); assert.equal(p.finish('box', 5000, 3).best, false); assert.deepEqual(p.of('box'), { done: true, keys: [], time: 3000, falls: 0 });
  p.all.easy = true; p.write(); assert.equal(makeProgress(s).all.easy, true);
});
