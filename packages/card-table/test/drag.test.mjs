import assert from 'node:assert/strict';
import test from 'node:test';
import { project, rubberband, soften, nearestTarget, spring, velocity } from '../drag.js';

test('project: exponential-decay throw distance', () => {
  assert.equal(project(0), 0);
  assert.ok(Math.abs(project(1000) - 499) < 1e-9);
  assert.ok(Math.abs(project(-1000) + 499) < 1e-9);
  assert.ok(Math.abs(project(1000, 0.99) - 99) < 1e-9);
});

test('rubberband: zero at the edge, always less than the pull, never past the box', () => {
  assert.equal(rubberband(0, 400), 0);
  for (const o of [5, 50, 500, 5000]) {
    const r = rubberband(o, 400);
    assert.ok(r > 0 && r < o && r < 400);
  }
  assert.ok(rubberband(200, 400) > rubberband(100, 400)); // keeps following, more weakly
  assert.ok(rubberband(100, 400) - rubberband(50, 400) > rubberband(1100, 400) - rubberband(1050, 400));
  assert.ok(Math.abs(rubberband(100, 400) - (100 * 400 * 0.55) / (400 + 55)) < 1e-9);
});

test('soften: identity inside, resisted outside both edges', () => {
  assert.equal(soften(50, 0, 100, 100), 50);
  assert.ok(soften(150, 0, 100, 100) > 100 && soften(150, 0, 100, 100) < 150);
  assert.ok(soften(-50, 0, 100, 100) < 0 && soften(-50, 0, 100, 100) > -50);
});

test('nearestTarget: inside wins, nearest within reach, else none', () => {
  const rects = [{ left: 0, top: 0, right: 100, bottom: 100 }, { left: 200, top: 0, right: 300, bottom: 100 }];
  assert.equal(nearestTarget({ x: 50, y: 50 }, rects), 0);
  assert.equal(nearestTarget({ x: 250, y: 50 }, rects), 1);
  assert.equal(nearestTarget({ x: 160, y: 50 }, rects, 60), 1);
  assert.equal(nearestTarget({ x: 150, y: 50 }, rects), -1);
  assert.equal(nearestTarget({ x: 50, y: 50 }, []), -1);
});

test('spring: critically damped, starts from the live value and velocity, no overshoot', () => {
  const s0 = spring(100, -300, 0);
  assert.equal(s0.x, 100);
  assert.equal(s0.v, -300);
  let prev = Infinity;
  for (let t = 0.05; t < 1.5; t += 0.05) {
    const { x } = spring(100, 0, t);
    assert.ok(x >= 0 && x < prev); // monotone, never crosses the target
    prev = x;
  }
  assert.ok(Math.abs(spring(100, 0, 1.5).x) < 0.01);
  assert.ok(spring(40, 4000, 0.05).x > 40); // a throw away from the target first carries on, then comes back
});

test('velocity: last 80ms only, zero when the pointer rested before release', () => {
  const s = [{ x: 0, y: 0, t: 0 }, { x: 10, y: 0, t: 100 }, { x: 30, y: 0, t: 140 }, { x: 50, y: 0, t: 180 }];
  const v = velocity(s, 180);
  assert.ok(Math.abs(v.x - 500) < 1e-9);
  assert.equal(velocity(s, 400).x, 0);
  assert.deepEqual(velocity([{ x: 1, y: 1, t: 0 }], 10), { x: 0, y: 0 });
});
