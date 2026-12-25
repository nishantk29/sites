// Where Ayacucho's camera stands (public/js/ayacucho/views.js): what must stay true however the path is redrawn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy, poseAt } from '../public/js/engine/timeline.js';
import { UNITS, DURATION, MOMENT, CHAPTERS } from '../public/js/ayacucho/battle.js';
import { height, northZ, southZ, gullyX, gullyReach } from '../public/js/ayacucho/ground.js';
import { eyeAt, viewAt, VIEWS } from '../public/js/ayacucho/views.js';

const army = buildArmy(UNITS, 1824), unit = (id) => army.find((u) => u.id === id);
// Where Next stops: a second before each following chapter, and the end.
const STOPS = [...CHAPTERS.slice(1).map((c) => c.t - 1), DURATION];

test('the eye rides at the height of a man on horseback, on firm ground, and never stands in a ravine or the gully', () => {
  for (let t = 0; t <= DURATION; t += 0.5) {
    if (t > 4 && t < 8.4) continue;                                    // the one wide view, from above
    if (t >= MOMENT.from && t < MOMENT.to) continue;                   // covered by the close-up
    const e = eyeAt(t, army);
    assert.ok(e.up >= 2.6 && e.up <= 4, `at ${t}s the eye is ${e.up.toFixed(1)} above the ground`);
    assert.ok(e.tilt >= 0.07 && e.tilt <= 0.2, `at ${t}s the view is tipped ${e.tilt.toFixed(2)}`);
    assert.ok(Math.abs(e.z - northZ(e.x)) > 6 && Math.abs(e.z - southZ(e.x)) > 7, `at ${t}s the eye is in a ravine`);
    assert.ok(gullyReach(e.z) < 0.5 || Math.abs(e.x - gullyX(e.z)) > 2.6, `at ${t}s the eye is in the gully`);
    assert.ok(e.y > height(e.x, e.z) + 2, `at ${t}s the eye is in the ground`);
  }
});

test('no officer rides so close to the reader that his back fills the picture', () => {
  for (const u of army.filter((q) => q.kind === 'general')) for (let t = 10; t <= DURATION; t += 0.25) {
    if (t >= MOMENT.from && t < MOMENT.to) continue;
    const e = eyeAt(t, army), p = poseAt(u.keys, t);
    assert.ok(Math.hypot(p.x - e.x, p.z - e.z) > 4, `${u.id} is ${Math.hypot(p.x - e.x, p.z - e.z).toFixed(1)} from the eye at ${t}s`);
  }
});

test('the wide view is short, and a view is set at each edge of the close-up', () => {
  const high = VIEWS.filter((v) => v[5] > 10);
  assert.ok(high.length && high.at(-1)[0] - high[0][0] <= 2, 'one wide view of two seconds');
  assert.ok(VIEWS.some((v) => v[0] === MOMENT.from) && VIEWS.some((v) => v[0] === MOMENT.to));
  for (let i = 1; i < VIEWS.length; i++) assert.ok(VIEWS[i][0] >= VIEWS[i - 1][0], 'rows run forwards in time');
});

test('where Next stops, what the step speaks of is in front of the eye in the narrowest picture', () => {
  const SUBJECT = { 9: ['sucre', 'viceroy'], 29: ['centro', 'peru1'], 43: ['celis', 'voltigeros'], 56: ['voltigeros', 'colombianHorse'], 83: ['centro', 'vargas'], 100: ['sucre', 'viceroy'] };
  const half = Math.atan(Math.tan(0.28) * 1.13);                       // 390 x 344; 375 x 220 and 1280 x 560 are wider
  for (const t of STOPS) {
    if (!SUBJECT[t]) continue;                                         // 67 is inside the close-up
    const e = eyeAt(t, army);
    for (const id of SUBJECT[t]) {
      const p = poseAt(unit(id).keys, t), off = Math.atan2(p.x - e.x, p.z - e.z) - e.look, turn = Math.atan2(Math.sin(off), Math.cos(off));
      assert.ok(Math.abs(turn) < half, `at ${t}s ${id} is ${(turn * 57.3).toFixed(0)} degrees off the middle`);
      assert.ok(Math.hypot(p.x - e.x, p.z - e.z) > 4, `at ${t}s the eye stands inside ${id}`);
    }
  }
});

test('the camera the player is handed looks from that eye', () => {
  for (const t of [0, 29, 43, 83, 100]) {
    const e = eyeAt(t, army, {}), v = viewAt(t, army);
    const x = v.x + Math.sin(v.yaw) * Math.cos(v.pitch) * v.dist, z = v.z + Math.cos(v.yaw) * Math.cos(v.pitch) * v.dist;
    assert.ok(Math.hypot(x - e.x, z - e.z) < 1e-6 && Math.abs(Math.sin(v.pitch) * v.dist - e.y) < 1e-6, `at ${t}s`);
  }
});
