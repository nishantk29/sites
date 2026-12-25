// The camera path: rows in time order, the eye always above the ground it stands on, and every frame that Next lands on
// (one second before the next chapter, and the end) held clear of a cut, so the reader never stops half way between two places.
import test from 'node:test';
import assert from 'node:assert/strict';
import { VIEWS, viewAt } from '../public/js/gettysburg/views.js';
import { CHAPTERS, DURATION, MOMENT, UNITS } from '../public/js/gettysburg/battle.js';
import { buildArmy, place, poseAt } from '../public/js/engine/timeline.js';
import { heightAt } from '../public/js/gettysburg/land.js';

const eye = (v) => [v.x + Math.sin(v.yaw) * Math.cos(v.pitch) * v.dist, Math.sin(v.pitch) * v.dist, v.z + Math.cos(v.yaw) * Math.cos(v.pitch) * v.dist];

test('the path runs from the first second to the last, in order', () => {
  assert.equal(VIEWS[0].t, 0); assert.equal(VIEWS.at(-1).t, DURATION);
  VIEWS.forEach((v, i) => { if (i) assert.ok(v.t >= VIEWS[i - 1].t, `row ${i} goes back in time`); });
});

test('the eye is always above the ground, and never tipped lower than the player allows', () => {
  for (let t = 0; t <= DURATION; t += 0.5) {
    const v = viewAt(t), [x, y, z] = eye(v);
    assert.ok(v.pitch >= 0.09, `tip at ${t}`);
    assert.ok(y > heightAt(x, z) + 0.4, `the eye is in the ground at ${t}: ${y.toFixed(2)} over ${heightAt(x, z).toFixed(2)}`);
  }
});

test('no frame that Next lands on is within half a second after a cut', () => {
  const cuts = VIEWS.filter((v, i) => i && v.t === VIEWS[i - 1].t).map((v) => v.t);
  const lands = [0, ...CHAPTERS.slice(1).map((c) => c.t - 1), DURATION].filter((t) => t < MOMENT.from || t > MOMENT.to);
  for (const t of lands) for (const c of cuts) assert.ok(!(t >= c && t - c < 0.5), `Next lands on ${t}, just after the cut at ${c}`);
});

test('the picture joins the close-up from behind the wall, looking west', () => {
  const v = viewAt(MOMENT.from - 0.5), [x, , z] = eye(v);
  assert.ok(x > 2 && Math.abs(z - 10.5) < 3, 'the eye is east of the wall at the Angle'); assert.ok(Math.abs(v.yaw - 1.5) < 0.1, 'and looks west');
});

// Greene's brigade held its log wall all evening; Johnson's men got only into the empty trenches further along.
test("at Culp's Hill the attackers stay outside Greene's log wall, and Greene's men behind it", () => {
  const army = buildArmy(UNITS, 1863), c = Math.cos(Math.PI / 3), s = Math.sin(Math.PI / 3), wall = [27.3 + s * 0.9, -4.2 - c * 0.9];
  for (const [id, side] of [['johnson', 1], ['greene', -1]]) for (let t = 109; t <= 119; t++) {
    const unit = army.find((u) => u.id === id), pose = poseAt(unit.keys, t);
    for (const f of unit.figures) {
      const [x, z] = place(pose, f.u, f.v), dx = x - wall[0], dz = z - wall[1];
      if (Math.abs(dx * c + dz * s) < 4) assert.ok((dx * s - dz * c) * side > 0, `${id} is over the wall at ${t}`);
    }
  }
});
