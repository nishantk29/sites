// The soldiers of the print (public/js/gettysburg/figures.js): their steps follow the ground, nobody slides in a firing pose,
// and the fallen stay where they fell.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy, poseAt } from '../public/js/engine/timeline.js';
import { UNITS, DURATION } from '../public/js/gettysburg/battle.js';
import { buildFigures, drill, KINDS, REC, FLOATS, underFire } from '../public/js/gettysburg/figures.js';
import { CELLS, ROWS, DRAW, SMOKES, GROW } from '../public/js/gettysburg/paint.js';
import { buildModels, VERT } from '../public/js/gettysburg/men.js';

const one = (id) => buildArmy(UNITS.filter((u) => u.id === id));
const seen = (figures, t, clock = 0) => { const out = []; figures.men(t, clock, [0, 60, 60], out); return out; };

test('every drawing has its own cell on the sheet, and every list of figures has a model', () => {
  assert.ok(DRAW.flash < DRAW.smoke && DRAW.smoke + SMOKES <= CELLS * ROWS);
  assert.ok(new Set(Object.values(GROW).slice(2)).size === Object.keys(GROW).length - 2 && Math.max(...Object.values(GROW).slice(2)) < GROW.cols * GROW.rows, 'every tree and crop has its own cell');
  const { data, parts } = buildModels();
  for (const k of KINDS) assert.ok(parts[k.replace('crew', 'rank')]?.[1] > 0, k);
  assert.equal(data.length % VERT, 0);
  assert.ok(parts['union-far'][1] * 5 < parts['union-rank'][1], 'the far figure is much cheaper');
});

test('a man who walks takes his steps from the ground covered, and one who stands does not walk', () => {
  const figures = buildFigures(one('anderson')), steps = new Set(); // west of the ridge, marching
  let last = null;
  for (let t = 58; t < 64; t += 0.05) { const m = seen(figures, t)[0]; assert.ok(m.gait > 0); if (last !== null) assert.ok(m.step >= last, 'never backwards'); last = m.step; steps.add(Math.floor((m.step % 1) * 8)); }
  assert.equal(steps.size, 8, 'goes through the whole stride');
  const a = seen(figures, 70), b = seen(figures, 75);
  assert.ok(a.every((m) => m.gait === 0), 'standing still');
  assert.deepEqual(a.map((m) => [m.x, m.z, m.step]), b.map((m) => [m.x, m.z, m.step]));
});

test('nobody loads or fires while his unit is on the move', () => {
  for (const id of ['pickett', 'heth', 'hood', 'eleventh']) {
    const army = one(id), figures = buildFigures(army), keys = army[0].keys;
    for (let t = 1; t < DURATION - 1; t += 0.5) {
      const a = poseAt(keys, t - 0.35), b = poseAt(keys, t + 0.35); if (Math.hypot(b.x - a.x, b.z - a.z) < 0.35 || a.z > 200 || b.z > 200) continue;
      for (const m of seen(figures, t, 3)) assert.ok(m.aim === 0 && m.ram === 0, `${id} at ${t}s`);
    }
  }
});

test('a line that stands where the battle says shots were fired loads and fires, each man on his own beat', () => {
  const army = one('first'), figures = buildFigures(army);
  assert.ok(underFire(poseAt(army[0].keys, 24), 24));
  const now = seen(figures, 24).filter((m) => !m.fell);
  assert.ok(now.some((m) => m.aim === 1) && now.some((m) => m.ram === 1), 'some aim while others ram');
  assert.ok(!underFire(poseAt(army[0].keys, 70), 70));
});

test('the fallen lie where they fell, and stay', () => {
  const army = one('pickett'), figures = buildFigures(army), a = seen(figures, 158).filter((m) => m.fell === 1), b = seen(figures, 169).filter((m) => m.fell === 1);
  assert.ok(a.length > 20);
  for (const m of a) { const later = b.find((q) => q.i === m.i); assert.deepEqual([later.x, later.z], [m.x, m.z]); }
  const up = seen(figures, 140).length, alive = seen(figures, 158).filter((m) => !m.fell).length;
  assert.ok(alive < up * 0.6, 'about half of them are down after the charge');
});

test('smoke and muzzle flashes always fit their buffer, and the same moment looks the same', () => {
  const figures = buildFigures(buildArmy(UNITS));
  for (let t = 0; t <= DURATION; t += 0.5) { figures.men(t, 0); assert.ok(figures.fire(t, 0, [0, 60, 60]) < figures.PUFFS); }
  const lists = () => { figures.fire(131.5, 2, [0, 9, 20]); const fill = figures.men(131.5, 2, [0, 9, 20]); return KINDS.map((k, i) => Array.from(figures.lists[i].subarray(0, fill[i] * REC))); };
  const first = lists(); figures.fire(20, 0, [0, 60, 60]); figures.men(20, 0); assert.deepEqual(lists(), first);
  assert.equal(figures.smoke.length, figures.PUFFS * FLOATS);
});

test('foot stand in closed ranks: two deep, a shoulder apart, every man of the unit in a place of his own', () => {
  const army = one('pickett'), { slots, files, ranks } = drill(army[0]);
  assert.equal(slots.length, army[0].figures.length); assert.equal(ranks, 2); assert.equal(files, Math.ceil(slots.length / 2));
  assert.equal(new Set(slots.map(([file, rank]) => `${file}/${rank}`)).size, slots.length, 'no two men in one place');
  // Standing on Seminary Ridge before the charge, neighbours in a company are less than a man's height apart.
  const men = seen(buildFigures(army), 128).filter((m) => !m.fell), gaps = men.map((m) => Math.min(...men.filter((q) => q !== m).map((q) => Math.hypot(q.x - m.x, q.z - m.z)))).sort((a, b) => a - b);
  assert.ok(gaps[Math.floor(gaps.length / 2)] < 0.5, `middle gap ${gaps[Math.floor(gaps.length / 2)]}`);
});

test('the wagons of wounded leave on 4 July and not before, and smoke lies along a line only once it has fired', () => {
  const figures = buildFigures(buildArmy(UNITS)), wagons = (t) => figures.men(t, 0)[KINDS.indexOf('wagon')];
  assert.ok(wagons(168) > wagons(150) && wagons(150) === wagons(100));
  figures.men(129, 0); const quiet = figures.fire(129, 0, [0, 60, 60]); figures.men(133, 0); assert.ok(figures.fire(133, 0, [0, 60, 60]) > quiet + 30);
});
