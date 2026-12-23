import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy, poseAt, place, chapterAt } from '../public/js/engine/timeline.js';
import { UNITS, CHAPTERS, DURATION, MEN_PER_FIGURE, FIRE, HOLES, at, hourAt } from '../public/js/austerlitz/battle.js';

const army = buildArmy(UNITS);
const unit = (id) => army.find((u) => u.id === id);
const pose = (id, hour) => poseAt(unit(id).keys, at(hour));
const men = (side, t) => army.filter((u) => side.includes(u.side) && u.kind !== 'gun').reduce((n, u) => n + u.figures.filter((f) => f.falls > t).length * MEN_PER_FIGURE, 0);

test('every unit has a finite place at every second, on the painted ground', () => {
  for (const u of army) for (let t = 0; t <= DURATION; t++) {
    const p = poseAt(u.keys, t);
    for (const f of u.figures) {
      const [x, z] = place(p, f.u, f.v);
      assert.ok(Math.abs(x) <= 80 && Math.abs(z) <= 78, `${u.id} at ${t}s is off the field: ${x}, ${z}`);
    }
  }
});

test('keys, chapters and the clock all run forwards', () => {
  for (const u of army) u.keys.reduce((a, b) => (assert.ok(b.t > a.t, u.id), b));
  CHAPTERS.reduce((a, b) => (assert.ok(b.t > a.t, b.title), b));
  assert.equal(CHAPTERS[0].t, 0);
  assert.equal(chapterAt(CHAPTERS, DURATION), CHAPTERS.length - 1);
  for (let h = 7; h <= 16.6; h += 0.2) assert.ok(Math.abs(hourAt(at(h)) - h) < 1e-9);
});

test('every name a chapter points at has a label', () => {
  for (const c of CHAPTERS) for (const id of c.focus) assert.ok(unit(id)?.label, `${c.title}: ${id}`);
});

test('the Allies start on the heights and the French hold them by eleven', () => {
  for (const id of ['dokhturov', 'langeron', 'przy', 'milo', 'kolowrat']) assert.ok(pose(id, 7).x > -6, id);
  for (const id of ['hilaire', 'vandamme']) { assert.ok(pose(id, 7).x < -12, id); assert.ok(pose(id, 11).x > -8, id); }
  assert.ok(pose('kolowrat', 12.2).x > pose('vandamme', 12.2).x + 10, 'the fourth column is pushed east');
});

test('strengths and losses stay inside the published ranges', () => {
  const start = men(['france'], 0), allies = men(['russia', 'austria'], 0);
  assert.ok(start > 65000 && start < 75000, `French ${start}`);
  assert.ok(allies > 63000 && allies < 86000, `Allies ${allies}`);
  const lost = start - men(['france'], DURATION), alliedLost = allies - men(['russia', 'austria'], DURATION);
  assert.ok(lost > 7500 && lost < 9800, `French lost ${lost}`);
  assert.ok(alliedLost > 22000 && alliedLost < 36000, `Allies lost ${alliedLost}`);
});

test('few go through the ice: the page says the drowning story is exaggerated', () => {
  const u = unit('fugitives');
  assert.ok(u.figures.length * MEN_PER_FIGURE <= 1500);
  assert.ok(u.figures.filter((f) => f.falls > DURATION).length / u.figures.length > 0.6);
  for (const [hour] of HOLES) assert.ok(hour > 14.9 && hour < 16.2);
});

test('nobody fires before the battle or after it', () => {
  for (const f of FIRE) assert.ok(f.from >= 7 && f.to > f.from && f.to <= 16.6);
});
