// The rules one at a time, on roads laid for the purpose.
import assert from 'node:assert/strict';
import test from 'node:test';
import { begin, keep, press, step } from '../public/js/core/step.js';
import { level } from '../public/js/core/track.js';

const road = (build, about = {}) => level({ id: 'test', name: 'Test', place: 'Test', hour: 1, ...about }, (r) => { build(r); r.flat(30).end(); });
const go = (L, s, n, how = () => ({})) => { const seen = []; for (let i = 0; i < n; i++) { step(L, s, press(how(s, i))); seen.push(...s.events.map((e) => ({ ...e }))); } return seen; };
const till = (L, s, x, how) => { const seen = []; for (let i = 0; i < 3000 && s.x < x && s.mode !== 'lost'; i++) seen.push(...go(L, s, 1, how)); return seen; };

test('he runs by himself, and tucking downhill is much faster than not', () => {
  const L = road((r) => r.flat(20).slope(60, -20)), a = begin(L), b = begin(L);
  till(L, a, 78); till(L, b, 78, (s) => ({ tuck: s.x > 20 })); assert.ok(b.v > a.v + 4, `${a.v} and ${b.v}`);
});
test('tucking on the flat slows him down', () => {
  const L = road((r) => r.flat(120)), a = begin(L), b = begin(L); go(L, a, 240); go(L, b, 240, () => ({ tuck: true })); assert.ok(b.v < a.v - 2);
});
test('holding jump goes higher than tapping it', () => {
  const L = road((r) => r.flat(120)), top = (hold) => { const s = begin(L); let y = 0; for (let i = 0; i < 90; i++) { step(L, s, press({ jump: i >= 20 && i < 20 + hold })); y = Math.max(y, s.y); } return y; };
  assert.ok(top(24) > top(2) + 0.8);
});
test('the watch loses a second a second, and a small light gives one back', () => {
  const L = road((r) => r.flat(60).ticks(-30, 5)), s = begin(L), at = s.secs; const seen = till(L, s, 60), ticks = seen.filter((e) => e.k === 'tick').length;
  assert.equal(ticks, 5); assert.equal(s.secs, at - s.time + ticks * 60);
});
test('a knock spills seconds, never the last ones, and they can be caught again', () => {
  const L = road((r) => r.flat(40).cart(-10)), s = begin(L), seen = till(L, s, 60), hit = seen.find((e) => e.k === 'knock');
  assert.ok(hit.lost > 0 && hit.lost <= 9); assert.ok(seen.some((e) => e.k === 'snatch'));
  const t = begin(L, { secs: 5 }); assert.ok((till(L, t, 45).find((e) => e.k === 'knock')?.lost ?? 0) <= 2);
});
test('a beam is a knock standing and nothing tucked', () => {
  const L = road((r) => r.flat(60).bar(-20)), up = begin(L), down = begin(L);
  assert.ok(till(L, up, 55).some((e) => e.k === 'knock')); assert.ok(!till(L, down, 55, () => ({ tuck: true })).some((e) => e.k === 'knock'));
});
test('when the watch stops he goes back to the last clock with time to spare, and the doors stay reached', () => {
  const L = road((r) => r.flat(40).door(-10).flat(20).clock(-5).flat(80)), s = begin(L); till(L, s, 60); assert.equal(s.clock, 1); assert.equal(s.door[0], 1);
  s.secs = 30; const seen = go(L, s, 120); assert.ok(seen.some((e) => e.k === 'stopped') && seen.some((e) => e.k === 'back')); assert.equal(s.falls, 1); assert.equal(s.door[0], 1); assert.ok(s.x >= L.clocks[1].x - 0.1 && s.secs > 300);
  assert.deepEqual(keep(s).door, [0]); assert.equal(begin(L, keep(s)).x, L.clocks[1].x);
});
test('the same presses always make the same run', () => {
  const L = road((r) => r.flat(30).cart(-8).slope(30, -8).gap(5, 0).flat(20)), how = (s, i) => ({ jump: i % 50 > 40, tuck: i % 70 < 12 }), a = begin(L), b = begin(L); go(L, a, 500, how); go(L, b, 500, how); assert.deepEqual([a.x, a.y, a.secs], [b.x, b.y, b.secs]);
});
