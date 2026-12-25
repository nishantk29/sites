import assert from 'node:assert/strict';
import test from 'node:test';
import { makeProgress } from '../public/js/progress.js';

const box = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
test('the best place, the best time and a clean round are kept after a reload, each from its own race', () => {
  const s = box(), p = makeProgress(s); assert.equal(p.begun(), false); p.finish('dairy', { place: 4, time: 5000, clean: true }); assert.equal(p.of('dairy').done, false, 'fourth doesn’t open the next track');
  p.finish('dairy', { place: 2, time: 5400, clean: false }); assert.deepEqual(makeProgress(s).of('dairy'), { done: true, place: 2, time: 5000, clean: true, own: 0, run: null });
});
test('only a quicker run replaces your best one, and the settings are kept', () => {
  const s = box(), p = makeProgress(s); assert.equal(p.alone('pier', 4000, 'a').best, true); assert.equal(p.alone('pier', 4100, 'b').best, false); p.all.cart = 'ice'; p.all.help = false; p.write();
  const q = makeProgress(s); assert.deepEqual([q.of('pier').own, q.of('pier').run, q.all.cart, q.all.help, q.of('pier').done], [4000, 'a', 'ice', false, false]);
});
