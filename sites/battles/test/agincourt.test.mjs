import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy, poseAt, place, chapterAt } from '../public/js/engine/timeline.js';
import { UNITS, CHAPTERS, DURATION, ESTIMATES, MEN_PER_FIGURE } from '../public/js/agincourt/battle.js';

const army = buildArmy(UNITS, 1415);
const unit = (id) => army.find((u) => u.id === id);
const at = (id, t) => poseAt(unit(id).keys, t);
const front = (u) => { const a = (poseAt(u.keys, 0).a * Math.PI) / 180; return -Math.cos(a); }; // which way a unit faces along z

test('every unit has a finite place on the page at every second it is there', () => {
  for (const u of army) for (let t = u.from ?? 0; t <= DURATION; t++) {
    const pose = poseAt(u.keys, t);
    for (const f of u.figures) {
      const [x, z] = place(pose, f.u, f.v);
      assert.ok(Math.abs(x) <= 75 && Math.abs(z) <= 72, `${u.id} at ${t}s is off the page: ${x}, ${z}`);
    }
  }
});

test('keys run forwards in time, chapters cover the battle, and every name tag asked for exists', () => {
  for (const u of army) u.keys.reduce((a, b) => (assert.ok(b.t > a.t, u.id), b));
  assert.equal(CHAPTERS[0].t, 0);
  assert.equal(chapterAt(CHAPTERS, DURATION), CHAPTERS.length - 1);
  for (const c of CHAPTERS) for (const id of c.focus) assert.ok(unit(id)?.label, `${c.title}: ${id}`);
});

test('each estimate puts the number of soldiers it states on the page', () => {
  ESTIMATES.forEach((e, i) => {
    const men = (side) => army.filter((u) => u.side === side && !u.from).reduce((n, u) => n + u.counts[i], 0) * MEN_PER_FIGURE;
    assert.equal(men('france'), e.french, e.id);
    assert.ok(Math.abs(men('england') - e.english) <= 50, e.id);
  });
  for (const u of army) assert.ok(Math.max(...u.counts) === u.figures.length, u.id);
});

test('the armies start facing each other, the English to the south', () => {
  assert.ok(at('king', 0).z > at('vanCentre', 0).z);
  assert.equal(Math.round(front(unit('king'))), -1);
  for (const u of army.filter((x) => x.side === 'france' && !x.from)) assert.equal(Math.round(front(u)), 1, u.id);
});

test('the turns of the battle happen in the order the chroniclers give', () => {
  assert.ok(at('king', 26).z < at('king', 10).z, 'the English advance first');
  assert.equal(at('vanCentre', 26).z, at('vanCentre', 0).z, 'while the French stand');
  assert.ok(at('horseWest', 38).z > 0 && at('vanCentre', 38).z < -20, 'the horsemen reach the stakes before the vanguard sets off');
  assert.ok(at('horseWest', 46).z < -15, 'and are thrown back');
  assert.ok(at('king', 61).z > at('king', 57).z, 'the line is pushed back');
  assert.ok(Math.abs(at('archersWest', 84).x) < Math.abs(at('archersWest', 60).x), 'the archers close in');
  assert.ok(at('prisoners', 104).alive < 0.5 && at('prisoners', 92).alive === 1);
});

test('the two wings mirror each other', () => {
  for (const id of ['archers', 'horse', 'wedge']) for (let t = 0; t <= DURATION; t += 7) {
    assert.ok(Math.abs(at(id + 'West', t).x + at(id + 'East', t).x) < 1e-9);
    assert.equal(at(id + 'West', t).z, at(id + 'East', t).z);
  }
});

test('losses follow the sources: about 6,000 French dead on the middle estimate, a few hundred English', () => {
  const dead = (side) => army.filter((u) => u.side === side).reduce((n, u) => n + u.figures.filter((f) => f.falls <= DURATION).length, 0) * MEN_PER_FIGURE;
  assert.ok(dead('france') >= 5000 && dead('france') <= 7500, `French dead: ${dead('france')}`);
  assert.ok(dead('england') >= 100 && dead('england') <= 700, `English dead: ${dead('england')}`);
});
