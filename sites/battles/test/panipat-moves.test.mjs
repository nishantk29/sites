// Panipat's movement rules, asked of moves.js and extras.js without drawing anything: the picture is a function of the battle's
// clock, a unit that stands does not walk, and the dead stay where they fell.
import test from 'node:test';
import assert from 'node:assert/strict';
import { UNITS, DURATION, MOMENT, SHOTS } from '../public/js/panipat/battle.js';
import { pathsFor, figureMove, fresh, horseOf, matchlock, lastShot, morningTo, along, MAN, shot, looseTime, isArcher, rides, towers, SHOOTING, VOLLEY, POSE, POSES, STRIDE } from '../public/js/panipat/moves.js';
import { GUNS, recoil, company, bearersOf } from '../public/js/panipat/extras.js';
import { buildArmy } from '../public/js/engine/timeline.js';
import { eyeAt } from '../public/js/panipat/views.js';
import { nearby, nobodySnaps } from './snaps.mjs';

const army = buildArmy(UNITS, 1526), paths = pathsFor(army, DURATION), index = (id) => army.findIndex((u) => u.id === id), unit = (id) => army[index(id)];
const ask = (id, i, t, clock = 0) => figureMove(unit(id), i, paths[index(id)], t, clock, fresh());

test('a unit that stands does not walk, and one that rides changes step with the ground it covers', () => {
  for (const beat of [0, 0.3, 0.9]) unit('centre').figures.forEach((f, i) => { const m = ask('centre', i, 20, beat); assert.equal(m.stride, 0); assert.equal(m.state, 'standing'); });
  const seen = new Set(unit('lodiVan').figures.map((f, i) => ask('lodiVan', i, 20).state));
  assert.deepEqual([...seen], ['galloping']);
  const path = paths[index('lodiVan')][4], ground = path.dist[80] - path.dist[72]; // from 18 s to 20 s
  assert.ok(Math.abs((ask('lodiVan', 4, 20).phase - ask('lodiVan', 4, 18).phase) * STRIDE.horse - ground) < 0.01, 'one stride covers one stride of ground');
  const steps = unit('lodiVan').figures.map((f, i) => ((ask('lodiVan', i, 20).phase % 1) + 1) % 1);
  assert.ok(Math.max(...steps) - Math.min(...steps) > 0.7, 'riders in one rank are out of step');
});

test('nobody slides: man and beast cover only the ground their legs can', () => {
  army.forEach((u, k) => paths[k].forEach((p, i) => { const long = STRIDE[towers(u.kind) ? 'elephant' : rides(u.kind) ? 'horse' : 'foot'];
    for (let n = 4; n < p.x.length && n / 4 < u.figures[i].falls; n += 4) { const steps = Math.hypot(p.x[n] - p.x[n - 4], p.z[n] - p.z[n - 4]) / long; if (steps > 2.4) assert.fail(`${u.id} ${i} takes ${steps.toFixed(1)} strides in the second before ${n / 4}s`); }
  }));
});

test('the dead stay where they fell, lying down', () => {
  for (const id of ['lodiCentre', 'lodiFoot', 'lodiVan', 'elephants']) unit(id).figures.forEach((f, i) => {
    if (!(f.falls < 90)) return;
    const a = { ...ask(id, i, f.falls + 4) }, b = { ...ask(id, i, DURATION, 9) };
    assert.deepEqual([a.x, a.z], [b.x, b.z], id); assert.equal(b.state, 'dead'); assert.equal(b.stride, 0);
    assert.ok(towers(unit(id).kind) ? Math.abs(b.roll) > 1.2 : Math.abs(b.tilt) > 1.2, `${id} ${i} is not down`);
  });
});

test('a fallen rider’s horse lies by him or runs off without him', () => {
  const u = unit('lodiCentre'), seen = new Set();
  u.figures.forEach((f, i) => { if (!(f.falls < 90)) return; const m = { ...ask('lodiCentre', i, f.falls + 3) }, n = horseOf(m, f, fresh()); seen.add(m.horse); assert.ok(n && n.rider === 0 && Number.isFinite(n.x + n.z)); if (m.horse === 'loose') { assert.ok(Math.hypot(n.x - m.x, n.z - m.z) > 3); assert.equal(horseOf({ ...ask('lodiCentre', i, f.falls + 6) }, f, fresh()), null); } });
  assert.deepEqual([...seen].sort(), ['down', 'loose']);
});

test('the matchlock men wait until the enemy is close, then load, blow and fire each in his own turn', () => {
  for (let i = 0; i < 14; i++) { assert.notEqual(matchlock(10, i).does, 'aim'); assert.equal(lastShot(VOLLEY.from - 0.1, i), null); }
  assert.ok(VOLLEY.from <= MOMENT.from && VOLLEY.to >= MOMENT.to);
  assert.deepEqual([...new Set(Array.from({ length: 14 }, (_, i) => matchlock(50, i).does))].sort(), ['aim', 'blow', 'load']);
  assert.equal(matchlock(VOLLEY.from, 0).turn, 0);
  assert.ok(new Set(Array.from({ length: 14 }, (_, i) => lastShot(60, i).toFixed(1))).size > 8, 'they do not fire as one');
});

test('archers shoot only while their unit does, and let go at the full draw', () => {
  for (const id in SHOOTING) unit(id).figures.forEach((f, i) => { if (!isArcher(unit(id), i)) return; assert.equal(shot(unit(id), f, SHOOTING[id][0] - 0.1), null); assert.equal(shot(unit(id), f, SHOOTING[id][1] + 0.1), null); });
  const f = unit('right').figures[2], at = looseTime(unit('right'), f, 3), before = { ...ask('right', 2, at - 0.05) }, after = { ...ask('right', 2, at + 0.05) }, full = ['fullA', 'fullL', 'fullR', 'fullB'].map((n) => POSE[n]), loosed = ['loosedA', 'loosedL', 'loosedR', 'loosedB'].map((n) => POSE[n]);
  assert.ok(full.includes(before.a) && loosed.includes(after.b));
});

test('a gun jumps back when it fires and is run up again before the next shot', () => {
  for (const g of GUNS) for (const s of SHOTS[g.who]) { const at = s + g.late; assert.ok(recoil(g, at + 0.2) > 0.6); assert.equal(recoil(g, at + 3.3), 0); }
});

test('the light goes from early morning to hard noon and no further', () => {
  assert.equal(morningTo(0), 0); assert.equal(morningTo(76), 1); assert.equal(morningTo(DURATION), 1);
  for (let t = 1; t <= DURATION; t++) assert.ok(morningTo(t) >= morningTo(t - 1));
});

test('every figure is somewhere and in a real pose at every moment, and so are the people outside the armies', () => {
  const real = (m, who) => { for (const k of ['x', 'z', 'yaw', 'phase', 'stride', 'k', 'w', 'turn', 'neck', 'rear', 'tilt', 'roll', 'drop', 'faded', 'gallop']) if (!Number.isFinite(m[k])) assert.fail(`${who}: ${k} is ${m[k]}`); for (const k of ['a', 'b', 'c']) if (!POSES[m[k]]) assert.fail(`${who}: pose ${k} is ${m[k]}`); };
  for (let t = 0; t <= DURATION; t += 4) { army.forEach((u) => u.figures.forEach((f, i) => real(ask(u.id, i, t, 3), `${u.id} ${i} at ${t}s`))); company((kind, look, m) => real(m, `${kind} at ${t}s`), t, 3, paths[index('babur')][0]); }
});

test('Babur’s own people keep beside him, and a standard is carried by a man who lives', () => {
  for (const t of [5, 62, 98]) { const b = { ...ask('babur', 0, t) }; let shade = 0; company((kind, look, m) => { if (kind === 'archer') { shade++; assert.ok(Math.hypot(m.x - b.x, m.z - b.z) < 2.5); } }, t, 0, paths[index('babur')][0]); assert.equal(shade, 1); }
  for (const u of army) for (const i of bearersOf(u)) assert.equal(u.figures[i].falls, Infinity, u.id);
  assert.ok(rides('archer') && !rides('foot'));
});

test('nobody near the reader snaps from one pose to another: hands and feet go no faster than a blow, and nobody starts, stops or turns at once', () => {
  const m = fresh(), near = (ui, i, t, e, reach) => { if (army[ui].kind === 'gun') return null; const p = paths[ui][i], at = Math.min(t, army[ui].figures[i].falls); return Math.hypot(along(p.x, at) - e.x, along(p.z, at) - e.z) < reach + 2 ? figureMove(army[ui], i, paths[ui], t, t, m) : null; };
  nobodySnaps({ men: nearby({ army, eye: eyeAt, metres: 0.0175 / MAN, move: near }), poses: POSES, man: 0.0175, until: DURATION, cuts: (t) => t >= MOMENT.from && t < MOMENT.to, where: () => 'Panipat' });
});
