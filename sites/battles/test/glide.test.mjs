// The camera shared by the battles seen from among the men (public/js/engine/glide.js): Next, from each stop to the following
// one at Gettysburg, Ayacucho and Austerlitz. test/adwa-views.test.mjs holds the rest of what it promises.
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
import { view } from '../public/js/engine/camera.js';

const army = buildArmy(ayacucho.UNITS, 1824);
const BATTLES = [['Gettysburg', gettysburg, gettysburgEye, heightAt], ['Ayacucho', ayacucho, (t, out) => ayacuchoEye(t, army, out), height], ['Austerlitz', austerlitz, austerlitzEye, austerlitzGround, 6]];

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

test('looking at a point ahead gives the same eye, on ground below zero too, and a narrow screen steps back only a little', () => {
  const eye = { x: 3, y: -0.2, z: -8, look: 2.4, tilt: 0.02 }, cam = camOf(eye, {}, 6), back = eyeOf(cam), near = view(cam, 1.6).eye, narrow = view(cam, 0.8).eye;
  for (const k of ['x', 'y', 'z', 'tilt']) assert.ok(Math.abs(back[k] - eye[k]) < 1e-9, k);
  assert.ok(Math.hypot(near[0] - eye.x, near[1] - eye.y, near[2] - eye.z) < 1e-9);
  assert.ok(Math.hypot(narrow[0] - eye.x, narrow[1] - eye.y, narrow[2] - eye.z) < 3);
});
