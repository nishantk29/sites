import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy, poseAt, place, chapterAt } from '../public/js/engine/timeline.js';
import { UNITS, CHAPTERS, DURATION } from '../public/js/cannae/battle.js';

const army = buildArmy(UNITS);
const unit = (id) => army.find((u) => u.id === id);
const standing = (id, t) => unit(id).figures.filter((f) => f.falls > t).length;
const at = (id, t) => poseAt(unit(id).keys, t);

test('every unit has a finite place at every second, inside the mosaic', () => {
  for (const u of army) for (let t = 0; t <= DURATION; t++) {
    const pose = poseAt(u.keys, t);
    for (const f of u.figures) {
      const [x, z] = place(pose, f.u, f.v);
      assert.ok(Math.abs(x) <= 75 && Math.abs(z) <= 72, `${u.id} at ${t}s is off the field: ${x}, ${z}`);
    }
  }
});

test('keys run forwards in time and chapters cover the whole battle', () => {
  for (const u of army) u.keys.reduce((a, b) => (assert.ok(b.t > a.t, u.id), b));
  assert.equal(CHAPTERS[0].t, 0);
  assert.ok(CHAPTERS.at(-1).t < DURATION);
  assert.equal(chapterAt(CHAPTERS, DURATION), CHAPTERS.length - 1);
});

test('the Carthaginian centre starts bowed forward and ends bent back', () => {
  assert.ok(at('centre', 0).b > 0);
  assert.ok(at('centre', 63).b < 0);
});

test('by the encirclement the legions are closed in on all four sides', () => {
  const rome = at('legions', 76);
  assert.ok(at('centre', 76).z > rome.z, 'south');
  assert.ok(at('africaWest', 76).x < rome.x, 'west');
  assert.ok(at('africaEast', 76).x > rome.x, 'east');
  assert.ok(at('heavyHorse', 76).z < rome.z, 'north');
});

test('losses follow the ancient accounts: Rome is destroyed, Hannibal loses far fewer', () => {
  const share = (side) => {
    const units = army.filter((u) => u.side === side);
    return units.reduce((n, u) => n + standing(u.id, DURATION), 0) / units.reduce((n, u) => n + u.figures.length, 0);
  };
  assert.ok(share('rome') < 0.25);
  assert.ok(share('carthage') > 0.8);
  assert.equal(standing('legions', 0), 320);
});

test('the same moment always looks the same', () => {
  assert.deepEqual(buildArmy(UNITS), buildArmy(UNITS));
});
