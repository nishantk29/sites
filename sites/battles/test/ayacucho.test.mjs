import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy, poseAt, place, chapterAt } from '../public/js/engine/timeline.js';
import { UNITS, CHAPTERS, DURATION, MEN_PER_FIGURE, VOLLEYS } from '../public/js/ayacucho/battle.js';
import { SLAB, height, northZ, southZ, gullyX, onPlain } from '../public/js/ayacucho/ground.js';

const army = buildArmy(UNITS, 1824);
const unit = (id) => army.find((u) => u.id === id);
const at = (id, t) => poseAt(unit(id).keys, t);
const men = (side) => army.filter((u) => u.side === side && u.kind !== 'gun');
const count = (side) => men(side).reduce((n, u) => n + u.figures.length, 0);
const standing = (side, t) => men(side).reduce((n, u) => n + u.figures.filter((f) => f.falls > t).length, 0);

test('every figure has a place at every second, on the field and out of the ravines', () => {
  for (const u of army) for (let t = 0; t <= DURATION; t++) {
    const pose = poseAt(u.keys, t);
    for (const f of u.figures) {
      const [x, z] = place(pose, f.u, f.v);
      assert.ok(Math.abs(x) <= 75 && Math.abs(z) <= 72, `${u.id} at ${t}s is off the field: ${x}, ${z}`);
      assert.ok(Number.isFinite(height(x, z)));
      // The broken vanguard is the one body that scatters into the northern ravine.
      if (u.division !== 'valdes' || t < 70) assert.ok(z > northZ(x) + 4.5 && z < southZ(x) - 5.5, `${u.id} at ${t}s is in a ravine`);
    }
  }
});

test('keys run forwards in time and chapters cover the whole battle', () => {
  for (const u of army) u.keys.reduce((a, b) => (assert.ok(b.t > a.t, u.id), b));
  assert.equal(CHAPTERS[0].t, 0);
  assert.ok(CHAPTERS.at(-1).t < DURATION);
  assert.equal(chapterAt(CHAPTERS, DURATION), CHAPTERS.length - 1);
  for (const c of CHAPTERS) for (const id of c.focus) assert.ok(unit(id).label, `${id} has a name tag`);
  for (const v of VOLLEYS) assert.ok(v.t0 < v.t1 && v.t1 <= DURATION);
});

test('the ground matches the accounts: a plain between two ravines, a gully across it, a mountain to the east', () => {
  assert.ok(onPlain(0, 0));
  assert.ok(height(0, northZ(0)) < height(0, 0) - 5, 'northern ravine');
  assert.ok(height(0, southZ(0)) < height(0, northZ(0)), 'the southern ravine is the deeper one');
  assert.ok(height(gullyX(-10), -10) < height(gullyX(-10) + 5, -10) - 1.5, 'the gully cuts the north of the plain');
  assert.ok(Math.abs(height(gullyX(18), 18) - height(gullyX(18) + 5, 18)) < 1, 'and stops short of the south side');
  assert.ok(height(90, 0) > height(40, 0) + 20, 'Condorcunca');
  assert.ok(height(SLAB.x0, 0) < height(30, 0), 'the plain falls towards Quinua');
});

test('the armies are the sizes the sources give', () => {
  assert.ok(Math.abs(count('patriot') * MEN_PER_FIGURE - 5780) < 200, 'Sucre: 5,780');
  assert.ok(Math.abs(count('royalist') * MEN_PER_FIGURE - 6906) < 200, 'the royal return: 6,906');
});

test('the patriots face east with Córdova on the right, and the royal army starts higher up', () => {
  assert.ok(at('bogota', 0).z > at('colombianHorse', 0).z && at('colombianHorse', 0).z > at('peru1', 0).z, 'right is south, left is north');
  assert.ok(at('vargas', 0).x < at('voltigeros', 0).x, 'the reserve stands behind');
  for (const id of ['centro', 'monet3', 'villalobos2', 'viceroy']) assert.ok(height(at(id, 0).x, at(id, 0).z) > height(at('voltigeros', 0).x, at('voltigeros', 0).z) + 4, id);
});

test('Valdés crosses the gully and drives La Mar back before he is thrown back himself', () => {
  assert.ok(at('centro', 12).x > gullyX(-17) && at('centro', 40).x < gullyX(-17));
  assert.ok(at('peru1', 58).x < at('peru1', 20).x - 5, 'La Mar gives ground');
  assert.ok(at('centro', 90).x > gullyX(-17), 'the vanguard ends back across the gully');
  assert.ok(at('vargas', 64).z < at('vargas', 40).z && at('junin', 70).x > at('junin', 50).x, 'the reserve and the Húsares de Junín come in');
});

test('Rubín de Celis is broken alone, before Córdova moves', () => {
  assert.ok(at('celis', 38).x < 10 && at('villalobos1', 38).x > 30, 'his battalion is far ahead of the rest');
  assert.ok(unit('celis').figures.filter((f) => f.falls < 44).length / unit('celis').figures.length > 0.6);
  assert.equal(at('voltigeros', 40).x, at('voltigeros', 0).x);
  assert.ok(at('voltigeros', 56).x > at('voltigeros', 44).x + 20, 'then Córdova advances');
});

test('Monet is caught inside the gully, and the viceroy is taken where he rode in', () => {
  const monet = at('monet3', 66);
  assert.ok(Math.abs(monet.x - gullyX(monet.z)) < 2.5 && monet.wild > 0.8);
  assert.ok(at('viceroy', 100).x < at('viceroy', 0).x - 10 && at('viceroy', 100).alive === 1);
});

test('losses follow Sucre’s report: about a sixth of the patriots and a third of the royal army fall', () => {
  const lost = (side) => 1 - standing(side, DURATION) / count(side);
  assert.ok(lost('patriot') > 0.12 && lost('patriot') < 0.2, String(lost('patriot')));
  assert.ok(lost('royalist') > 0.3 && lost('royalist') < 0.42, String(lost('royalist')));
  assert.equal(standing('patriot', 0), count('patriot'));
});

test('the same moment always looks the same', () => {
  assert.deepEqual(buildArmy(UNITS, 1824), buildArmy(UNITS, 1824));
});
