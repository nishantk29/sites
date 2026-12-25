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

test('the renderer’s own pose sums agree with the timeline’s', async () => {
  const { poseAt } = await import('../public/js/engine/timeline.js'), { poseInto } = await import('../public/js/red-cliffs/march.js');
  for (const u of army) for (let t = 0; t <= DURATION; t += 3.7) {
    const a = poseAt(u.keys, t), b = poseInto(u.keys, t, {});
    for (const k of Object.keys(a)) assert.ok(Math.abs(a[k] - b[k]) < 1e-9, `${u.id} ${k} at ${t}s`);
  }
});

test('the opening looks down the channel with both fleets in the picture', () => {
  const v = viewAt(0, army), eye = [v.x + Math.sin(v.yaw) * Math.cos(v.pitch) * v.dist, v.z + Math.cos(v.yaw) * Math.cos(v.pitch) * v.dist];
  const look = Math.atan2(v.z - eye[1], v.x - eye[0]), half = Math.atan(Math.tan(0.28) * 1.13); // the narrowest picture, a phone's
  for (const id of ['caoFleet', 'zhouFleet']) {
    const k = unit(id).keys[0], off = Math.atan2(k.z - eye[1], k.x - eye[0]) - look;
    assert.ok(Math.abs(off) < half, `${id} is ${(off * 57.3).toFixed(0)} degrees off the middle of the opening picture`);
  }
  assert.ok(Math.sin(v.pitch) * v.dist < 4, 'the opening is low over the water');
});

test('in the marsh the camera stands off the road, so nobody walks through it', async () => {
  const { ROAD } = await import('../public/js/red-cliffs/land.js'), end = unit('caoArmy').keys.at(-1);
  assert.deepEqual(ROAD.at(0), [end.x, end.z], 'the road the ground shows ends where the column does');
  for (let t = 91; t <= DURATION; t += 0.5) {
    const v = viewAt(t, army), x = v.x + Math.sin(v.yaw) * Math.cos(v.pitch) * v.dist, z = v.z + Math.cos(v.yaw) * Math.cos(v.pitch) * v.dist;
    assert.ok(Math.abs((x - ROAD.x) * ROAD.dz - (z - ROAD.z) * ROAD.dx) > 3.5, `at ${t}s the eye is on the road`);
  }
});

test('figures are turned, jointed and cheap enough to draw in hundreds', async () => {
  const { MAN, MAN_FAR, HORSE, HORSE_FAR } = await import('../public/js/red-cliffs/figures.js');
  const parts = (mesh) => new Set(Array.from({ length: mesh.length / 7 }, (_, i) => mesh[i * 7 + 6]));
  for (const m of [20, 21, 50, 51, 25, 26, 53, 54, 22, 23]) assert.ok(parts(MAN).has(m) && parts(MAN_FAR).has(m), `a man has part ${m}`);
  for (const m of [30, 31, 32, 33, 60, 61, 62, 63, 66, 35, 67]) assert.ok(parts(HORSE).has(m) && parts(HORSE_FAR).has(m), `a horse has part ${m}`);
  assert.ok(MAN_FAR.length / 7 < 650 && MAN.length / 7 < 1600 && HORSE.length / 7 < 2600, 'vertex counts stay small');
});
