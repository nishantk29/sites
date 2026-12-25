// The soldiers of the print (public/js/gettysburg/figures.js): their steps follow the ground, and nobody slides in a firing pose.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy, poseAt } from '../public/js/engine/timeline.js';
import { UNITS, DURATION } from '../public/js/gettysburg/battle.js';
import { buildFigures, FLOATS } from '../public/js/gettysburg/figures.js';
import { CELLS, ROWS, DRAW, MEN, POSE, SMOKES } from '../public/js/gettysburg/paint.js';

const one = (id) => buildArmy(UNITS.filter((u) => u.id === id)), cells = (figures, t, yaw = 0) => { const [n] = figures.men(t, 0, yaw); return Array.from({ length: n }, (_, i) => figures.troops[i * FLOATS + 4]); };
const pose = (cell) => cell % MEN;

test('every drawing has its own cell on the sheet', () => {
  assert.ok(DRAW.horse === MEN * 2 && DRAW.colours + 8 <= DRAW.gun && DRAW.smoke + SMOKES <= CELLS * ROWS);
});

test('a man who walks goes through every step of the march, and one who stands does not', () => {
  const figures = buildFigures(one('anderson')), seen = new Set(); // west of the ridge, marching past the camera
  for (let t = 58; t < 64; t += 0.05) for (const c of cells(figures, t)) if (c < DRAW.horse && pose(c) < POSE.toward) seen.add(pose(c));
  assert.equal(seen.size, 8);
  assert.deepEqual(cells(figures, 70), cells(figures, 75), 'standing still');
});

test('nobody loads or fires while his unit is on the move', () => {
  for (const id of ['pickett', 'heth', 'hood', 'eleventh']) {
    const army = one(id), figures = buildFigures(army), keys = army[0].keys;
    for (let t = 1; t < DURATION - 1; t += 0.5) {
      const a = poseAt(keys, t - 0.35), b = poseAt(keys, t + 0.35); if (Math.hypot(b.x - a.x, b.z - a.z) < 0.35 || a.z > 200 || b.z > 200) continue;
      for (const c of cells(figures, t, 0.5)) if (c < DRAW.horse) assert.ok(pose(c) < POSE.fire || pose(c) >= POSE.hit, `${id} at ${t}s: pose ${pose(c)}`);
    }
  }
});

test('smoke and muzzle flashes always fit their buffer, and the same moment looks the same', () => {
  const figures = buildFigures(buildArmy(UNITS));
  for (let t = 0; t <= DURATION; t += 0.5) { figures.men(t, 0, 0); assert.ok(figures.fire(t, [0, 60, 60]) < figures.PUFFS); }
  figures.fire(131.5, [0, 60, 60]); const first = cells(figures, 131.5); figures.fire(20, [0, 60, 60]); cells(figures, 20); figures.fire(131.5, [0, 60, 60]);
  assert.deepEqual(cells(figures, 131.5), first);
});
