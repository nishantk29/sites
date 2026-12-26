// Where Adwa's eye stands (public/js/adwa/views.js) and how it gets from place to place (public/js/engine/glide.js):
// what must stay true however the path is redrawn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy, poseAt } from '../public/js/engine/timeline.js';
import { UNITS, DURATION, MOMENT, CHAPTERS } from '../public/js/adwa/battle.js';
import { tables, unitMoves, figureMove } from '../public/js/adwa/moves.js';
import { heightAt } from '../public/js/adwa/land.js';
import { eyeAt, VIEWS } from '../public/js/adwa/views.js';
import { scenery } from '../public/js/adwa/extras.js';
import { glider, eyeOf, camOf } from '../public/js/engine/glide.js';

const army = buildArmy(UNITS, 1896), paced = tables(army, DURATION), unit = (id) => army.find((u) => u.id === id);
// Where Next stops: the start, a second before each following chapter, and the end. The one inside the close-up shows no path.
const STOPS = [0, ...CHAPTERS.slice(2).map((c) => c.t - 1), DURATION].filter((t) => t < MOMENT.from || t >= MOMENT.to);

test('the eye rides a little above the heads, on open ground', () => {
  for (let i = 1; i < VIEWS.length; i++) assert.ok(VIEWS[i][0] >= VIEWS[i - 1][0], 'rows run forwards in time');
  for (let t = 0; t <= DURATION; t += 0.5) {
    const e = eyeAt(t), up = e.y - heightAt(e.x, e.z);
    assert.ok(up >= 3.4 && up <= 4.2, `at ${t}s the eye is ${up.toFixed(1)} above the ground`);
    assert.ok(e.tilt >= 0.06 && e.tilt <= 0.12, `at ${t}s the view is tipped ${e.tilt.toFixed(2)}`);
  }
});

test('where Next stops, the units it names are in front of the eye and nobody stands in its face', () => {
  const SUBJECT = { 0: 'albertone', 25: 'albertone', 41: 'albertone', 55: 'albertone', 83: 'arimondi', 99: 'dabormida', 112: 'court' };
  const half = Math.atan(Math.tan(0.28) * 1.12);                        // the narrowest picture the player draws
  for (const t of STOPS) {
    const e = eyeAt(t), p = poseAt(unit(SUBJECT[t]).keys, t), off = Math.atan2(p.x - e.x, p.z - e.z) - e.look, turn = Math.atan2(Math.sin(off), Math.cos(off));
    assert.ok(Math.abs(turn) < half, `at ${t}s ${SUBJECT[t]} is ${(turn * 57.3).toFixed(0)} degrees off the middle`);
    army.forEach((u, i) => {
      const moves = unitMoves(u, paced[i], t);
      for (const f of u.figures) {
        const m = figureMove(u, f, moves, t, {}), dx = m.x - e.x, dz = m.z - e.z, deep = dx * Math.sin(e.look) + dz * Math.cos(e.look), side = Math.abs(dz * Math.sin(e.look) - dx * Math.cos(e.look));
        // painting.js thins a man out between 9.2 and 8 in front of the eye; on a still picture he would be a ghost.
        assert.ok(m.state === 'dead' || deep < 8 || deep > 9.2 || side > deep * Math.tan(half), `at ${t}s a man of ${u.id} is half gone`);
      }
    });
  }
});

test('the emperor and the empress are seen as the reserve goes in and at the end', () => {
  for (const t of [44, DURATION]) {
    const e = eyeAt(t), p = poseAt(unit('court').keys, t), off = Math.atan2(p.x - e.x, p.z - e.z) - e.look;
    assert.ok(Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < 0.25 && Math.hypot(p.x - e.x, p.z - e.z) < 24, `at ${t}s`);
  }
});

test('a camera and an eye are the same view told two ways', () => {
  const cam = { x: 3, z: -8, dist: 60, yaw: 1.2, pitch: 0.4 }, back = camOf(eyeOf(cam));
  for (const k in cam) assert.ok(Math.abs(back[k] - cam[k]) < 1e-9, k);
});

test('on the path the picture keeps to it; at a break the eye goes over the heads; with motion off it is simply there', () => {
  const start = camOf(eyeAt(41)), glide = glider(eyeAt, heightAt);
  glide(41, start, 0); for (let ms = 16; ms < 4000; ms += 16) glide(41, start, ms);
  assert.deepEqual(eyeOf(glide(41.1, start, 4000)).x.toFixed(3), eyeAt(41.1).x.toFixed(3));
  let cam = camOf(eyeAt(41.1)), high = 0, last = eyeOf(cam);
  for (let ms = 4016; ms < 7600; ms += 16) {
    cam = glide(99, cam, ms); const e = eyeOf(cam);
    assert.ok(Math.hypot(e.x - last.x, e.y - last.y, e.z - last.z) < 2, 'it never jumps'); assert.ok(e.y > heightAt(e.x, e.z) + 2.9, 'and never meets the ground');
    high = Math.max(high, e.y); last = e;
  }
  assert.ok(high > 12, `it rose to ${high.toFixed(1)}`);
  assert.ok(Math.hypot(last.x - eyeAt(99).x, last.z - eyeAt(99).z) < 1e-6, 'and lands where the path says');
  const still = glider(eyeAt, heightAt);
  assert.ok(Math.abs(eyeOf(still(99, start, 0, true)).x - eyeAt(99).x) < 1e-9);
});

test('no tree or house has to fade away before the reader as the eye comes up to it', () => {
  // painting.js takes away whatever stands nearer than 14 in front of the eye. At a break it is simply not there; along the way it would be a ghost.
  const planted = scenery(), basket = (t) => t > 56 && t < 68; let looked = 0;
  for (let i = 1; i < VIEWS.length; i++) {
    const [from] = VIEWS[i - 1], [to] = VIEWS[i]; if (to === from || basket((from + to) / 2)) continue;
    const near = (t, [, x, z, high]) => { const e = eyeAt(t), dx = x - e.x, dz = z - e.z, deep = dx * Math.sin(e.look) + dz * Math.cos(e.look), off = Math.abs(dx * Math.cos(e.look) - dz * Math.sin(e.look)); return deep > 6 && deep < 14 && off < deep * 0.44 + high * 0.4; };
    for (const thing of planted) { let was = near(from + 0.01, thing); for (let t = from + 0.1; t < to - 0.02; t += 0.1, looked++) { const is = near(t, thing); assert.ok(is <= was, `${thing[0]} at ${thing[1].toFixed(1)}, ${thing[2].toFixed(1)}, ${t.toFixed(1)}s`); was = is; } }
  }
  assert.ok(looked > 10000);
});
