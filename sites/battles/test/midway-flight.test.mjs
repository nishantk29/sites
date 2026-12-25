import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy } from '../public/js/engine/timeline.js';
import { UNITS, CHAPTERS, DURATION, TORPEDOES } from '../public/js/midway/battle.js';
import { fleetOf } from '../public/js/midway/flight.js';
import { sailing } from '../public/js/midway/sail.js';
import { aloftOf } from '../public/js/midway/aloft.js';
import { effectsOf } from '../public/js/midway/effects.js';
import { VIEWS, viewAt } from '../public/js/midway/views.js';

const army = buildArmy(UNITS), chart = fleetOf(army), ships = chart.ships;
const sea = sailing(ships, DURATION), air = aloftOf(army, sea, DURATION), effects = effectsOf({ ships, sea, air, duration: DURATION });
const pose = new Float32Array(8), p = [0, 0, 0], q = [0, 0, 0];

test('every ship and aircraft has a finite place at every second, near the map', () => {
  for (let t = 0; t <= DURATION; t++) {
    for (const s of ships) { const at = sea.shipPose(s, t); assert.ok([at.x, at.z, at.yaw, at.heel].every(Number.isFinite) && Math.abs(at.x) < 90 && Math.abs(at.z) < 90, `${s.id} ${t}`); }
    for (const u of air.planes) for (const f of u.figures) if (air.planeAt(u, f, t, pose)) assert.ok(pose.every(Number.isFinite) && Math.abs(pose[0]) < 95 && Math.abs(pose[2]) < 95 && pose[1] > -0.8, `${u.id} at ${t}s: ${[...pose]}`);
  }
});

test('no more aircraft are in the air than the battle says are flying', () => {
  for (let t = 0; t <= DURATION; t += 2) for (const u of air.planes) {
    const flying = u.figures.filter((f) => ['up', 'falling'].includes(air.planeAt(u, f, t, pose))).length, left = u.figures.filter((f) => t <= f.falls + (f.fall || 0)).length;
    assert.ok(flying <= left, `${u.id} at ${t}s: ${flying} of ${left}`);
  }
});

test('aircraft in the air keep moving, and the nose is where they are going', () => {
  let slow = 0, all = 0;
  for (const u of air.planes) for (const f of u.figures) for (let t = air.start(u, f) + 6; t < Math.min(DURATION, f.falls, air.landed(u, f) - 9); t += 1.7) {
    air.place(u, f, t - 0.1, p); air.place(u, f, t + 0.1, q); all++;
    const x = q[0] - p[0], z = q[2] - p[2], v = Math.hypot(x, q[1] - p[1], z) / 0.2; if (v < 0.8) slow++;
    if (Math.hypot(x, z) < 0.2) continue;
    air.planeAt(u, f, t, pose); assert.ok(Math.sin(pose[3]) * x + Math.cos(pose[3]) * z > 0, `${u.id} at ${t.toFixed(1)}s flies backwards`);
  }
  // The few are far from the picture, coming about at the end of a long leg.
  assert.ok(slow / all < 0.03, `${slow} of ${all} hang in the air`);
});

test('a patrolling fighter banks into his turn, port wing down when he turns to port', () => {
  const u = air.byId.get('patrol'); let into = 0, all = 0;
  for (const f of u.figures) for (let t = 104; t < 128; t += 3) {
    if (f.falls < t + 1 || (air.chases.get(f) || []).some((c) => Math.abs(c.t - t) < 4)) continue;
    air.planeAt(u, f, t - 0.3, pose); const was = pose[3]; air.planeAt(u, f, t + 0.3, pose); const turn = Math.atan2(Math.sin(pose[3] - was), Math.cos(pose[3] - was));
    air.planeAt(u, f, t, pose); all++; if (turn * pose[5] < 0) into++;
  }
  assert.ok(all > 20 && into / all > 0.9, `${into} of ${all}`);
});

test('a lost aircraft ends in the sea, where it was going down', () => {
  assert.equal(air.deaths.length, air.planes.reduce((n, u) => n + u.lost, 0));
  for (const { u, f, end } of air.deaths) {
    air.place(u, f, end, p); assert.ok(Math.abs(p[1]) < 0.05, `${u.id} ends at ${p[1]}`);
    assert.equal(air.planeAt(u, f, end + 0.1, pose), null);
  }
});

test('the bombs fall at the same seconds as in the close-up, and as many of them hit', () => {
  const by = (list) => list.map((b) => `${b.t.toFixed(3)} ${b.hit}`).sort();
  assert.deepEqual(by(air.bombs), by(chart.bursts));
});

test('a torpedo is dropped low, by an aircraft that is still flying', () => {
  for (const f of effects.fish) assert.ok(f.h < 4 && f.h > 0.5, `dropped from ${f.h}`);
  assert.ok(effects.fish.length <= TORPEDOES.reduce((n, t) => n + t[5], 0));
  assert.equal(effects.fish.filter((f) => f.hit).length, 2);
});

test('a ship turns no faster than a ship can, leans out of the turn, and lies still when she is stopped', () => {
  for (const s of ships) for (let t = 1; t < DURATION - 1; t++) {
    const a = sea.shipPose(s, t - 0.5), b = sea.shipPose(s, t + 0.5), turn = b.yaw - a.yaw, at = sea.shipPose(s, t);
    assert.ok(Math.abs(turn) < 0.75, `${s.id} at ${t}s turns ${turn}`);
    if (Math.abs(turn) > 0.05) assert.ok(at.heel * turn > 0, `${s.id} at ${t}s leans in`);
  }
  assert.ok(sea.shipPose(air.byId.get('yorktown'), 140).speed < 0.1);
});

test('the camera always stands above the water, and cuts only at a new scene', () => {
  const find = (id, t) => { const u = air.byId.get(id); if (u.kind === 'air') return air.middle(u, t); const s = sea.shipPose(u, t); return [s.x, 0, s.z, s.yaw]; };
  for (let t = 0; t <= DURATION; t += 0.5) { const v = viewAt(t, find); assert.ok(Object.values(v).every(Number.isFinite) && v.dist * Math.sin(v.pitch) > 0.7, `at ${t}s`); }
  VIEWS.reduce((a, b) => (assert.ok(b[0] > a[0]), b));
  assert.ok(VIEWS.filter((v) => v[3]).length <= CHAPTERS.length);
});
