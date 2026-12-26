import test from 'node:test';
import assert from 'node:assert/strict';
import { finely } from '../public/js/engine/finely.js';

const run = (tell, seconds, gap, least) => { let share; for (let ms = 0; ms < seconds * 1000; ms += gap) share = tell(gap, least); return share; };

test('a device that keeps up draws every dot, at sixty pictures a second or at the thirty of a phone that saves power', () => {
  assert.equal(run(finely(), 60, 17), 1);
  assert.equal(run(finely(), 60, 34), 1);
});

test('a device that cannot keep up gets fewer dots, but never fewer than the floor', () => {
  const tell = finely();
  assert.ok(run(tell, 2, 80, 0.6) < 1);
  assert.equal(run(tell, 20, 80, 0.6), 0.6);
});

test('after a stutter while the page loads the picture grows sharp again within ten seconds', () => {
  const tell = finely();
  assert.equal(run(tell, 4, 150), 0.5);
  assert.equal(run(tell, 10, 17), 1);
});

test('time away from the page, and pictures drawn with no known pace, count for nothing', () => {
  const tell = finely();
  for (let i = 0; i < 50; i++) { assert.equal(tell(4000), 1); assert.equal(tell(), 1); }
});

test('where the dots are too many for the device, it tries again less and less often', () => {
  const tell = finely(); let share = 1, drops = 0, ms = 0;
  // Every dot takes this device 60 milliseconds, three quarters of them 30.
  while (ms < 180000) { const gap = share > 0.8 ? 60 : 30, next = tell(gap); if (next < share) drops++; share = next; ms += gap; }
  assert.ok(drops >= 2 && drops <= 5, `${drops} drops in three minutes`);
});
