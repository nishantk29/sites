import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy, poseAt, place, chapterAt } from '../public/js/engine/timeline.js';
import { UNITS, CHAPTERS, DURATION, CLOCK, hourAt } from '../public/js/gettysburg/battle.js';
import { at as spot, heightAt, HALF } from '../public/js/gettysburg/land.js';

const army = buildArmy(UNITS);
const unit = (id) => army.find((u) => u.id === id);
const at = (id, t) => poseAt(unit(id).keys, t);
const height = (lat, lon) => { const p = spot(lat, lon); return heightAt(p.x, p.z); };
const near = (id, t, lat, lon, within) => {
  const p = at(id, t), q = spot(lat, lon), gap = Math.hypot(p.x - q.x, p.z - q.z);
  assert.ok(gap < within, `${id} at ${t}s is ${gap.toFixed(1)} units from where it should be`);
};

test('every unit is on the map or waiting well off it, at every second', () => {
  for (const u of army) for (let t = 0; t <= DURATION; t++) {
    const pose = poseAt(u.keys, t);
    if (pose.z > 200) { assert.equal(pose.z, 900, `${u.id} is caught halfway to the waiting place at ${t}s`); continue; }
    assert.ok(Math.abs(pose.x) <= HALF.x && Math.abs(pose.z) <= HALF.z, `${u.id} at ${t}s is off the map: ${pose.x}, ${pose.z}`);
    for (const f of u.figures) assert.ok(place(pose, f.u, f.v).every(Number.isFinite), u.id);
  }
});

test('keys, chapters and the clock run forwards, and named units exist', () => {
  for (const u of army) u.keys.reduce((a, b) => (assert.ok(b.t > a.t, u.id), b));
  CHAPTERS.reduce((a, b) => (assert.ok(b.t > a.t), b));
  assert.equal(CHAPTERS[0].t, 0);
  assert.equal(chapterAt(CHAPTERS, DURATION), CHAPTERS.length - 1);
  for (const c of CHAPTERS) for (const id of c.focus || []) assert.ok(unit(id)?.label, `${c.title}: ${id}`);
  CLOCK.reduce((a, b) => (assert.ok(b[0] > a[0] && b[1] * 24 + b[2] > a[1] * 24 + a[2]), b));
  assert.deepEqual(hourAt(0), { day: 1, hour: 5.5 });
  assert.equal(hourAt(136).hour, 15);
  // Next stops a second before the following step, so the clock there must still read the day the step is about.
  CHAPTERS.forEach((c, i) => { const day = /^(\d) July/.exec(c.title)?.[1], stop = (CHAPTERS[i + 1]?.t ?? DURATION + 1) - 1; if (day) assert.equal(hourAt(stop).day, Number(day), `${c.title} ends on another day`); });
});

test('the high ground is high: hills stand in their real order', () => {
  const big = height(39.7866, -77.2394), little = height(39.7919, -77.2363), cemetery = height(39.8218, -77.2297), town = height(39.8309, -77.2311);
  assert.ok(big > little, 'Big Round Top over Little Round Top');
  assert.ok(little > cemetery, 'Little Round Top over Cemetery Hill');
  assert.ok(cemetery > town, 'Cemetery Hill over the town');
});

test('by 2 July the Union line is a fishhook with the Confederates outside it', () => {
  const t = 69;
  assert.ok(at('greene', t).x > at('eleventh', t).x && at('eleventh', t).x > at('hays', t).x, 'barb, bend, shank from east to west');
  assert.ok(at('birney', t).z > at('gibbon', t).z && at('gibbon', t).z > at('eleventh', t).z, 'the shank runs south from the bend');
  assert.ok(at('anderson', t).x < at('gibbon', t).x, 'west');
  assert.ok(at('rodes', t).z < at('eleventh', t).z, 'north');
  assert.ok(at('johnson', t).x > at('greene', t).x, 'east');
});

test('Vincent is on Little Round Top before Hood reaches it, and Hood stops below him', () => {
  near('vincent', 88, 39.7919, -77.2363, 6);
  assert.ok(at('hood', 88).x < -10, 'Hood is still in the valley');
  for (let t = 88; t <= 104; t++) assert.ok(at('hood', t).x < at('vincent', t).x, `at ${t}s`);
});

test('Pickett starts on Seminary Ridge, reaches the Angle, and goes back', () => {
  assert.ok(at('pickett', 135).x < -18);
  near('pickett', 149, 39.8126, -77.2358, 5);
  assert.ok(at('pickett', 157).x < -18);
});

test('losses follow the division tables: about a quarter of the Union army and a third of the Confederate', () => {
  const lost = (side) => {
    const units = army.filter((u) => u.side === side && u.kind !== 'gun'), all = units.flatMap((u) => u.figures);
    return all.filter((f) => f.falls <= DURATION).length / all.length;
  };
  assert.ok(Math.abs(lost('union') - 0.25) < 0.03, `Union ${lost('union')}`);
  assert.ok(Math.abs(lost('confederate') - 0.33) < 0.03, `Confederate ${lost('confederate')}`);
});

test('the same moment always looks the same', () => {
  assert.deepEqual(buildArmy(UNITS), buildArmy(UNITS));
});
