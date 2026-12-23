import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy, chapterAt } from '../public/js/engine/timeline.js';
import { UNITS, CHAPTERS, DURATION, HOURS, PLANES, TORPEDOES, hourAt } from '../public/js/midway/battle.js';
import { fleetOf, levelAt } from '../public/js/midway/flight.js';
import { buildModels, FLOATS } from '../public/js/midway/models.js';

const army = buildArmy(UNITS), fleet = fleetOf(army);
const unit = (id) => army.find((u) => u.id === id);
const lost = (id) => unit(id).figures.filter((f) => f.falls <= DURATION).length;
const secondAt = (h) => { let t = 0; while (hourAt(t) < h) t += 0.05; return t; };
const burning = (id, t) => levelAt(unit(id).fire, t) > 0;
const spot = new Float32Array(7);

test('every ship and aircraft has a finite place at every second, on the map', () => {
  for (let t = 0; t <= DURATION; t++) {
    for (const s of fleet.ships) {
      const p = fleet.shipPose(s, t);
      assert.ok(Math.abs(p.x) <= 75 && Math.abs(p.z) <= 72 && Number.isFinite(p.yaw), `${s.id} at ${t}s: ${p.x}, ${p.z}`);
    }
    for (const u of fleet.planes) for (const f of u.figures) {
      if (!fleet.planeAt(u, f, t, 0, spot)) continue;
      assert.ok(spot.every(Number.isFinite) && Math.abs(spot[0]) <= 75 && Math.abs(spot[2]) <= 72 && spot[1] >= 0, `${u.id} at ${t}s: ${[...spot]}`);
    }
  }
});

test('the clock, the chapters and every track run forwards', () => {
  for (const list of [HOURS, CHAPTERS, ...army.map((u) => u.keys)]) list.reduce((a, b) => (assert.ok(b.t > a.t), b));
  assert.equal(hourAt(0), 4.5);
  assert.equal(chapterAt(CHAPTERS, DURATION), CHAPTERS.length - 1);
  for (const c of CHAPTERS) for (const id of c.focus) assert.ok(unit(id)?.label, `${c.title} names ${id}`);
});

test('108 aircraft open the battle, and each unit loses what the record says', () => {
  assert.equal(PLANES.filter((u) => u.spotted).reduce((n, u) => n + u.figures, 0), 108);
  for (const u of PLANES) assert.equal(lost(u.id), u.lost, u.id);
  const squadrons = ['vt8', 'vt6', 'vt3'];
  assert.equal(squadrons.reduce((n, id) => n + unit(id).figures.length, 0), 41);
  // 35 in the attacks, and two of Yorktown's that came through but never landed on a carrier.
  assert.equal(squadrons.reduce((n, id) => n + lost(id), 0), 37);
  for (const id of squadrons) assert.equal(TORPEDOES.find(([by]) => by === id)[4], 0, `${id} scores no hit`);
});

test('at 10:20 no strike aircraft stand on the Japanese decks', () => {
  const t = secondAt(10 + 1 / 3);
  for (const u of fleet.planes) for (const f of u.figures) assert.notEqual(fleet.planeAt(u, f, t, 0, spot), 'deck', u.id);
});

test('three carriers burn by 10:30, Yorktown after noon, and Hiryū only after 5 pm', () => {
  for (const id of ['akagi', 'kaga', 'soryu']) {
    assert.ok(!burning(id, secondAt(10 + 1 / 3)), `${id} before`);
    assert.ok(burning(id, secondAt(10.5)), `${id} after`);
  }
  assert.ok(!burning('yorktown', secondAt(11.9)) && burning('yorktown', secondAt(12.5)));
  assert.ok(!burning('hiryu', secondAt(16.7)) && burning('hiryu', secondAt(17.3)));
});

test('Sōryū and Kaga sink near sunset; Akagi, Hiryū and Yorktown are still afloat at the end', () => {
  for (const id of ['soryu', 'kaga']) { const h = hourAt(unit(id).sinks); assert.ok(h > 19 && h < 20.2, `${id} ${h}`); }
  for (const id of ['akagi', 'hiryu', 'yorktown']) assert.equal(unit(id).sinks, Infinity);
});

test('the bombs that hit match the record', () => {
  const hits = { mcclusky: 4, best: 1, leslie: 3, hiryuVals: 3, gallaher: 4, henderson: 0, vindicators: 0 };
  assert.equal(fleet.bursts.filter((b) => b.hit).length, Object.values(hits).reduce((a, b) => a + b));
  for (const [id, n] of Object.entries(hits)) assert.equal(unit(id).hits, n, id);
});

test('every model is a whole, finite mesh', () => {
  for (const [name, mesh] of Object.entries(buildModels())) assert.ok(mesh.length % (FLOATS * 3) === 0 && mesh.every(Number.isFinite), name);
});
