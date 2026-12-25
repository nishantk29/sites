// How Austerlitz's figures move (public/js/austerlitz/ranks.js): what must stay true however the picture is drawn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy } from '../public/js/engine/timeline.js';
import { UNITS, DURATION, at } from '../public/js/austerlitz/battle.js';
import { slots, drillBook, orders, stand, track, walked, gait, heading, volley, roles, trodden, mounted, ROUND } from '../public/js/austerlitz/ranks.js';
import { buildModels, FLOATS, JOINT, KINDS } from '../public/js/austerlitz/figures.js';

const army = buildArmy(UNITS); for (const u of army) { u.book = drillBook(u); u.path = track(u, DURATION); }
const unit = (id) => army.find((u) => u.id === id), xy = [0, 0];

test('a unit that stands does not walk, and one that marches steps with the ground it covers', () => {
  const v = unit('vandamme'), stood = walked(v.path, at(8.5)) - walked(v.path, at(7.2));
  assert.ok(stood < 0.01, `Vandamme waits in the mist but walks ${stood}`);
  assert.equal(gait(0), 0); assert.equal(gait(0.03), 0); assert.ok(gait(1) > 0.9 && gait(4) <= 1.6);
  const d = unit('dokhturov'), gone = walked(d.path, at(8)) - walked(d.path, at(7));
  assert.ok(gone > 30 && gone < 50, `Dokhturov's column covers about 32 units and wheels a little: ${gone}`);
});

test('every man has his own place in every order, and nobody is thrown about between one moment and the next', () => {
  for (const u of army) {
    for (const o of new Set(u.book)) assert.equal(new Set(Array.from({ length: u.figures.length }, (_, i) => `${o.at[i * 2].toFixed(4)},${o.at[i * 2 + 1].toFixed(4)}`)).size, u.figures.length, u.id);
    let was = null;
    for (let t = 0; t <= DURATION; t += 0.5) {
      const o = orders(u, t), now = u.figures.map((f, i) => [...stand(o, f, i, xy)]);
      if (was) now.forEach(([x, z], i) => assert.ok(Math.hypot(x - was[i][0], z - was[i][1]) < 5, `${u.id} man ${i} jumps at ${t}s`));
      for (const [x, z] of now) assert.ok(Math.abs(x) < 86 && Math.abs(z) < 86, `${u.id} leaves the painted ground at ${t}s`);
      was = now;
    }
  }
});

test('ranks stand in companies with gaps between them', () => {
  const s = slots(128, 4, 14), rows = [...new Set(Array.from(s).filter((_, i) => i % 2))].sort((a, b) => a - b), steps = rows.slice(1).map((v, i) => v - rows[i]);
  assert.ok(Math.max(...steps) > Math.min(...steps) * 1.8, 'a gap after every third rank');
});

test('men look where they march, face the enemy when they step back, and turn round when they run', () => {
  const north = 0; // facing 0 looks along -z
  assert.ok(Math.abs(heading(north, 1, 0, 1.5, 0.5) - Math.PI / 2) < 1e-6);
  assert.equal(heading(north, 0, 0.05, 0.05, 0.5), north);
  assert.ok(Math.abs(heading(north, 0, 1, 0.4, 0.9)) < 1e-6, 'slowly backwards: still facing north');
  assert.ok(Math.abs(Math.cos(heading(north, 0.001, 1, 2, 0.9)) + 1) < 1e-3, 'fast: turned about');
});

test('a volley comes from a levelled musket, and the ramrod only after it is lowered', () => {
  assert.ok(volley(ROUND.shot).up > 0.99);
  for (let c = 0; c < ROUND.long; c += 0.05) { const r = volley(c); assert.ok(r.up >= 0 && r.up <= 1 && r.load >= 0 && r.load <= 1); if (r.load > 0.5) assert.ok(r.up < 0.05, `loading while aiming at ${c}`); }
});

test('each foot unit has its colours, a drummer and an officer, and no unit gains a man by it', () => {
  for (const u of army) { const r = roles(u); assert.equal(r.length, u.figures.length); if (!mounted(u.kind) && u.kind !== 'gun') for (const job of ['flag', 'drum', 'officer']) assert.ok(r.includes(job), `${u.id}: ${job}`); }
});

test('ground is trodden only where men have been, and not before they come', () => {
  const size = 100, map = trodden(army, DURATION, size), at2 = (x, z) => { const k = (Math.round((z / 200 + 0.5) * size) * size + Math.round((x / 200 + 0.5) * size)) * 2; return [map[k], map[k + 1]]; };
  assert.ok(at2(-22, -9)[0] < 6, 'Saint-Hilaire stands here from the start');
  assert.equal(at2(80, 60)[1], 0, 'nobody comes here');
  assert.ok(at2(-26, 63)[0] > 200, 'the shore past the dyke is reached only at the end');
});

test('every model hangs together: known joints, whole triangles, and few enough corners', () => {
  const { data, parts } = buildModels(), joints = new Set(Object.values(JOINT)); for (let i = 0; i < 4; i++) { joints.add(JOINT.up + i); joints.add(JOINT.low + i); } for (const j of ['thigh', 'shin', 'arm', 'fore']) joints.add(JOINT[j] + 1);
  for (const [name, [, count]] of Object.entries(parts)) { assert.equal(count % 3, 0, name); assert.ok(count <= (name.endsWith(':far') ? 320 : 1200), `${name} has ${count}`); }
  for (let i = 0; i < data.length; i += FLOATS) { assert.ok(joints.has(data[i + 9])); for (let k = 0; k < 9; k++) assert.ok(Number.isFinite(data[i + k])); }
  for (const u of UNITS) if (u.kind !== 'gun') assert.ok(KINDS[`${u.side}-${u.kind}`], `${u.side} ${u.kind} has a model`);
});
