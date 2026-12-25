// How Red Cliffs' figures move (public/js/red-cliffs/march.js, views.js): what must stay true however the night is drawn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy } from '../public/js/engine/timeline.js';
import { UNITS, DURATION, MOMENT, RIVER } from '../public/js/red-cliffs/battle.js';
import { distanceTable, walkedAt, poseFor, clockFor, STAND, WALK, RUN } from '../public/js/red-cliffs/march.js';
import { viewAt, VIEWS } from '../public/js/red-cliffs/views.js';

const army = buildArmy(UNITS, 208), unit = (id) => army.find((u) => u.id === id);

test('a unit that stands does not walk', () => {
  const table = distanceTable(unit('caoArmy').keys, DURATION);
  assert.equal(walkedAt(table, 62) - walkedAt(table, 32), 0, 'the camp does not stride while the fleet lies moored');
  assert.ok(walkedAt(table, 100) - walkedAt(table, 80) > 20, 'the retreat covers ground');
  assert.equal(poseFor(0, 0), STAND); assert.equal(poseFor(0.5, 0), WALK); assert.equal(poseFor(0.5, 0.8), RUN);
});

test('the dead stay where they fell', () => {
  assert.equal(clockFor(90, 70, 2), 70); assert.equal(clockFor(99, 70, 2), 70);
  assert.equal(clockFor(50, 70, 2), 48);
});

test('the camera stays over the river or the north bank, below the cliff, and joins the close-up on both sides', () => {
  const first = { x: 0, z: -3, dist: 190, yaw: 0.14, pitch: 0.5 };
  for (let t = 6; t <= DURATION; t += 0.5) { // after the opening descent
    const v = viewAt(t, army, first), z = v.z + Math.cos(v.yaw) * Math.cos(v.pitch) * v.dist, x = v.x + Math.sin(v.yaw) * Math.cos(v.pitch) * v.dist;
    assert.ok(z < RIVER.mid(x) + RIVER.half + 1.5, `at ${t}s the eye is inside the south cliff: ${z.toFixed(1)}`);
    assert.ok(v.dist <= 30, `at ${t}s the camera is near the water`);
  }
  assert.ok(VIEWS.some((v) => v[0] === MOMENT.from) && VIEWS.some((v) => v[0] === MOMENT.to), 'a view is set at each edge of the close-up');
});
