// The camera shared by the battles seen from among the men (public/js/engine/glide.js): Next, from each stop to the following
// one at Gettysburg, Ayacucho, Austerlitz, Malta, Agincourt and Panipat. test/adwa-views.test.mjs holds the rest of what it promises.
import test from 'node:test';
import assert from 'node:assert/strict';
import { glider, legs, eyeOf, camOf } from '../public/js/engine/glide.js';
import { buildArmy } from '../public/js/engine/timeline.js';
import * as gettysburg from '../public/js/gettysburg/battle.js';
import { eyeAt as gettysburgEye } from '../public/js/gettysburg/views.js';
import { heightAt } from '../public/js/gettysburg/land.js';
import * as ayacucho from '../public/js/ayacucho/battle.js';
import { eyeAt as ayacuchoEye } from '../public/js/ayacucho/views.js';
import { height } from '../public/js/ayacucho/ground.js';
import * as austerlitz from '../public/js/austerlitz/battle.js';
import { eyeAt as austerlitzEye } from '../public/js/austerlitz/views.js';
import { ground as austerlitzGround } from './fixtures/austerlitz-ground.mjs';
import * as malta from '../public/js/malta/battle.js';
import { eyeAt as maltaEye, floorAt } from '../public/js/malta/views.js';
import * as agincourt from '../public/js/agincourt/battle.js';
import { eyeAt as agincourtEye, floorAt as agincourtFloor } from '../public/js/agincourt/views.js';
import * as panipat from '../public/js/panipat/battle.js';
import { eyeAt as panipatEye, floorAt as panipatFloor } from '../public/js/panipat/views.js';
import * as midway from '../public/js/midway/battle.js';
import { eyeAt as midwayEye, floorAt as midwayFloor } from '../public/js/midway/stages.js';
import { view } from '../public/js/engine/camera.js';
import { drawBack } from '../public/js/engine/player.js';

const army = buildArmy(ayacucho.UNITS, 1824);
const BATTLES = [['Gettysburg', gettysburg, gettysburgEye, heightAt], ['Ayacucho', ayacucho, (t, out) => ayacuchoEye(t, army, out), height], ['Austerlitz', austerlitz, austerlitzEye, austerlitzGround, 6], ['Malta', malta, maltaEye, floorAt, 6], ['Agincourt', agincourt, agincourtEye, agincourtFloor, 14], ['Panipat', panipat, panipatEye, panipatFloor, 14]];

test('a time written twice begins a new stretch of the path', () => {
  const leg = legs([0, 13, 13, 40, 40, 60]);
  assert.deepEqual([0, 12.9, 13, 39, 40, 60].map(leg), [0, 0, 1, 1, 2, 2]);
});

test('Next goes over the heads: never a jump, never into a hill, and it lands where the path says', () => {
  for (const [name, { CHAPTERS, DURATION }, eyeAt, ground, ahead] of BATTLES) {
    const stops = [0, ...CHAPTERS.slice(2).map((c) => c.t - 1), DURATION];
    stops.slice(1).forEach((t, i) => {
      const from = stops[i], glide = glider(eyeAt, ground, ahead), goal = eyeAt(t);
      let cam = camOf(eyeAt(from), {}, ahead), last = eyeOf(cam), high = 0; const far = Math.hypot(goal.x - last.x, goal.z - last.z);
      for (let ms = 0; ms < 3600; ms += 16) {
        cam = glide(t, cam, ms); const e = eyeOf(cam), off = e.y - ground(e.x, e.z);
        assert.ok(Math.hypot(e.x - last.x, e.y - last.y, e.z - last.z) < 2.5, `${name}: a jump on the way from ${from}s to ${t}s`);
        assert.ok(off > 0.6, `${name}: ${off.toFixed(2)} off the ground on the way from ${from}s to ${t}s`);
        high = Math.max(high, off); last = e;
      }
      if (far > 25) assert.ok(high > 6, `${name}: only ${high.toFixed(1)} up on the way from ${from}s to ${t}s, through the men`);
      assert.ok(Math.hypot(last.x - goal.x, last.y - goal.y, last.z - goal.z) < 1e-6, `${name}: lands at ${t}s`);
    });
  }
});

test('on a device that needs most of a second for each picture, Next still arrives, and so does Follow after a drag', () => {
  for (const [name, { CHAPTERS }, eyeAt, ground, ahead] of BATTLES) {
    const t = CHAPTERS[2].t - 1, goal = eyeAt(t), glide = glider(eyeAt, ground, ahead); let cam = camOf(eyeAt(0), {}, ahead);
    for (let ms = 0; ms <= 4200; ms += 700) cam = { ...glide(t, cam, ms) };
    const off = () => { const e = eyeOf(cam); return Math.hypot(e.x - goal.x, e.y - goal.y, e.z - goal.z); };
    assert.ok(off() < 1e-6, `${name}: still ${off().toFixed(1)} away`);
    cam = { ...cam, dist: cam.dist + 60, pitch: 0.8 }; const before = eyeOf(cam); cam = { ...glide(t, cam, 9000) }; const after = eyeOf(cam);
    assert.ok(Math.hypot(after.x - before.x, after.y - before.y, after.z - before.z) < 1e-6, `${name}: Follow starts from where the reader left the camera`);
  }
});

test('Midway is told in separate places: Next sets the reader down in the next one at once, and the eye moves smoothly inside each', () => {
  const { CHAPTERS, DURATION } = midway, stops = [0, ...CHAPTERS.slice(1).map((c) => c.t - 1), DURATION], glide = glider(midwayEye, midwayFloor, 6), off = (cam, goal) => { const e = eyeOf(cam); return Math.hypot(e.x - goal.x, e.y - goal.y, e.z - goal.z); }; let cam = camOf(midwayEye(0), {}, 6), ms = 0;
  cam = { ...glide(0, cam, ms) }; for (const t of stops.slice(1)) { cam = { ...glide(t, cam, ms += 16) }; assert.ok(off(cam, midwayEye(t)) < 1e-6, `at ${t}s the reader is still on the way`); }
  for (let t = 0; t < DURATION; t += 0.05) { const a = midwayEye(t), b = midwayEye(t + 0.05); if (a.leg === b.leg) assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.4, `the eye jumps at ${t.toFixed(2)}s`); }
});

test('looking at a point ahead gives the same eye, on ground below zero too, and a narrow screen steps back only a little', () => {
  const eye = { x: 3, y: -0.2, z: -8, look: 2.4, tilt: 0.02 }, cam = camOf(eye, {}, 6), back = eyeOf(cam), near = view(cam, 1.6).eye, narrow = view(cam, 0.8).eye;
  for (const k of ['x', 'y', 'z', 'tilt']) assert.ok(Math.abs(back[k] - eye[k]) < 1e-9, k);
  assert.ok(Math.hypot(near[0] - eye.x, near[1] - eye.y, near[2] - eye.z) < 1e-9);
  assert.ok(Math.hypot(narrow[0] - eye.x, narrow[1] - eye.y, narrow[2] - eye.z) < 3);
});

test('Farther rises from among the men to a view over the whole field, and Closer comes back down to the same place', () => {
  const wide = { x: 20, z: -12, dist: 200, pitch: 0.9 }, start = { x: -40, y: 2.4, z: 50, dist: 6, yaw: 0.6, pitch: 0.03 }, cam = { ...start };
  let up = 0;
  for (let n = 0; n < 24; n++) { drawBack(cam, Math.min(wide.dist, cam.dist * 1.25), wide); const e = eyeOf(cam); assert.ok(e.y > up || cam.dist === wide.dist, `press ${n + 1} goes up`); up = e.y; }
  assert.ok(Math.hypot(cam.x - wide.x, cam.z - wide.z) < 3 && Math.abs(cam.pitch - wide.pitch) < 0.05 && cam.dist === wide.dist, 'the whole field is in front');
  drawBack(cam, start.dist, wide);
  for (const k of Object.keys(start)) assert.ok(Math.abs(cam[k] - start[k]) < 1e-6, k);
});
