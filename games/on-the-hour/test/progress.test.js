import assert from 'node:assert/strict';
import test from 'node:test';
import { makeProgress } from '../public/js/progress.js';

const box = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const run = (o) => ({ clock: 1, secs: 30, time: 1200, falls: 0, knocks: 1, door: [2, 0], ...o });

test('doors, the best time and the last clock are kept after a reload', () => {
  const s = box(), a = makeProgress(s); assert.equal(a.begun(), false);
  a.stop('roofs', run()); const b = makeProgress(s);
  assert.deepEqual(b.all.run, { id: 'roofs', clock: 1, secs: 30, falls: 0, knocks: 1, time: 1200 }); assert.deepEqual(b.of('roofs').door, [0, 2]);
  b.finish('roofs', run({ door: [1], time: 4000 })); const c = makeProgress(s);
  assert.equal(c.all.run, null); assert.deepEqual(c.of('roofs'), { done: true, door: [0, 1, 2], time: 4000, falls: 0 });
});
test('a slower run keeps the best time, and still adds its doors', () => {
  const p = makeProgress(box()); assert.equal(p.finish('noon', run({ time: 3000 })).best, true);
  assert.equal(p.finish('noon', run({ time: 5000, door: [4], falls: 3 })).best, false); assert.deepEqual(p.of('noon'), { done: true, door: [0, 2, 4], time: 3000, falls: 0 });
});
