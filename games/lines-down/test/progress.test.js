import assert from 'node:assert/strict';
import test from 'node:test';
import { makeProgress } from '../public/js/progress.js';

const box = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };
const kept = (o = {}) => ({ post: 1, falls: 2, time: 900, glass: [1, 0, 0], lit: [0, 3], ...o });

test('a pole reached in the middle of a level is there after the page is closed', () => {
  const b = box(); makeProgress(b).stop('low-terrace', kept());
  const p = makeProgress(b); assert.deepEqual(p.all.run, { id: 'low-terrace', post: 1, falls: 2, time: 900 }); assert.ok(p.begun()); assert.deepEqual(p.of('low-terrace').lit, [0, 3]);
});
test('finishing keeps the best time and everything ever lit or found', () => {
  const b = box(), p = makeProgress(b);
  assert.ok(p.finish('x', kept()).best); assert.ok(!p.finish('x', kept({ time: 1200, lit: [5], glass: [0, 0, 1] })).best);
  assert.deepEqual(makeProgress(b).of('x'), { done: true, lit: [0, 3, 5], glass: [1, 0, 1], time: 900, falls: 0 }); assert.equal(p.all.run, null);
});
test('sound and music choices are kept, and a browser that refuses storage still plays', () => {
  const b = box(), p = makeProgress(b); p.all.music = false; p.write(); assert.equal(makeProgress(b).all.music, false);
  const no = makeProgress({ getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); }, removeItem() {} }); no.stop('x', kept()); assert.ok(no.begun());
});
