// How Agincourt's figures move: rules worth keeping, asked of moves.js, ground.js and shafts.js without drawing anything.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy, poseAt } from '../public/js/engine/timeline.js';
import { UNITS, DURATION, MOMENT } from '../public/js/agincourt/battle.js';
import { eyeAt } from '../public/js/agincourt/views.js';
import { nearby, nobodySnaps } from './snaps.mjs';
import { tables, posesAt, figureMove, riderOf, fresh, looseTime, POSE, POSES, STRIDE, VOLLEY, STAKES, read, MAN } from '../public/js/agincourt/moves.js';
import { flights, stakes, SHAFT } from '../public/js/agincourt/shafts.js';
import { trodden } from '../public/js/agincourt/ground.js';
import { walk } from '../public/js/agincourt/extras.js';

const army = buildArmy(UNITS, 1415), paced = tables(army, DURATION), index = (id) => army.findIndex((u) => u.id === id);
const ask = (id, f, t, clock = 0) => { const i = index(id); return figureMove(army[i], f, paced[i], posesAt(army[i], t), t, clock, fresh()); };
const alive = (id, t) => army[index(id)].figures.filter((f) => f.falls > t);

test('a unit that stands does not walk, and one that marches steps with the ground it covers', () => {
  for (const f of alive('king', 8)) { const m = ask('king', f, 8); assert.equal(m.stride, 0); assert.equal(m.state, 'standing'); }
  const i = index('king'), far = read(paced[i].dist, 20) - read(paced[i].dist, 16), f = army[i].figures[3];
  assert.ok(ask('king', f, 18).stride > 0.9);
  assert.ok(Math.abs((ask('king', f, 20).phase - ask('king', f, 16).phase) * STRIDE.foot - far) < 0.6, 'one stride covers one stride of ground');
});

test('the men of a rank are not stamped: they are at different points of the step', () => {
  const steps = alive('archersWest', 18).map((f) => ask('archersWest', f, 18).phase % 1);
  assert.ok(Math.max(...steps) - Math.min(...steps) > 0.7);
});

test('the dead stay where they fell, lying down', () => {
  for (const id of ['vanCentre', 'horseWest', 'main']) for (const f of army[index(id)].figures.filter((q) => q.falls < 100)) {
    const a = ask(id, f, f.falls + 2), b = ask(id, f, DURATION, 9);
    assert.equal(a.x, b.x); assert.equal(a.z, b.z); assert.equal(b.state, 'dead');
    assert.ok(Math.abs(b.tilt || b.roll) > 1.4 && b.faded === 1 && b.stride === 0);
  }
});

test('stakes go in before the first arrow, and every arrow leaves the bow of a standing archer', () => {
  const list = flights(army), planted = stakes();
  for (let i = 0; i < planted.length; i += SHAFT) assert.ok(planted[i + 3] >= STAKES.from && planted[i + 3] < VOLLEY.from);
  assert.ok(list.length / SHAFT > 800 && list.length / SHAFT < 2000, `${list.length / SHAFT} arrows`);
  for (let i = 0; i < list.length; i += SHAFT) assert.ok(list[i + 3] > 27 && list[i + 3] < VOLLEY.to && list[i + 6] < list[i + 2], 'shot north, inside the volley window');
  const u = army[index('archersWest')], f = u.figures[5], n = 2, at = looseTime(u, f, n);
  assert.equal(ask('archersWest', f, at - 0.05).a, POSE.full); assert.equal(ask('archersWest', f, at + 0.05).b, POSE.loosed);
});

test('some horses rear at the stakes, and some bolt without their riders', () => {
  const seen = { rearing: 0, loose: 0 };
  for (const f of army[index('horseWest')].figures) { for (let t = 35; t < 40; t += 0.2) if (f.falls > t && ask('horseWest', f, t).state === 'rearing') { seen.rearing++; break; } if (f.falls > 42 && !ask('horseWest', f, 42).rider) seen.loose++; }
  assert.ok(seen.rearing >= 5 && seen.loose >= 2, JSON.stringify(seen));
});

test('mud is only where men have been, and not before them', () => {
  const { map, wide } = trodden(army, paced, DURATION), at = (x, z) => { const k = (Math.round((z + 60) * 1.5) * wide + Math.round((x + 66) * 1.5)) * 2; return [(map[k] / 254) * DURATION, map[k + 1]]; };
  const [first, weight] = at(0, 30); // the ground the king's men cross as they go forward
  assert.ok(first > 12 && first < 26 && weight > 20, `${first} ${weight}`);
  assert.equal(at(60, -50)[1], 0);
});

test('every pose is finite, and the people outside the armies walk no faster than they step', () => {
  for (const p of POSES) for (const k of ['fL', 'fR', 'hL', 'hR', 'w']) assert.ok(p[k].length === 3 && p[k].every(Number.isFinite));
  assert.equal(walk([[0, 0, 0], [10, 5, 0], [20, 5, 0]], 15).stride, 0);
  assert.ok(walk([[0, 0, 0], [10, 5, 0], [20, 5, 0]], 5).stride > 0.5);
  assert.ok(poseAt(army[0].keys, 0).z > 0);
});

test('a rider who is hit, or thrown at the stakes, comes off his saddle where his horse is and lies there', () => {
  let hit = 0, thrown = 0;
  for (const id of ['horseWest', 'horseEast']) for (const f of army[index(id)].figures) {
    const i = index(id), man = (t) => { const n = riderOf(army[i], f, paced[i], t, fresh()); return n && { ...n }; }; let at = 0; while (at < DURATION && !man(at)) at += 0.05; if (at >= DURATION) continue;
    if (at > f.falls - 0.01) hit++; else thrown++;
    const horse = ask(id, f, at), first = man(at), last = man(DURATION); assert.equal(horse.rider, 0, 'nobody sits in the saddle he fell from'); assert.equal(ask(id, f, at - 0.1).rider, 1);
    const back = Math.hypot(first.x - horse.x, first.z - horse.z); assert.ok(at > f.falls - 0.01 ? back < 0.6 : back > 2 && back < 3.6 && first.tilt < -0.6, `${id}: he starts from the saddle, which is tipped back when the horse rears`); assert.ok(first.drop < -40 && first.w < 0.05);
    assert.ok(Math.abs(last.tilt) > 1.4 && last.drop === 0); const a = man(at + 2); assert.deepEqual([a.x, a.z], [last.x, last.z]);
  }
  assert.ok(hit > 3 && thrown > 3, `${hit} hit, ${thrown} thrown`);
});

test('nobody near the reader snaps from one pose to another: hands and feet go no faster than a blow, and nobody starts, stops or turns at once', () => {
  const m = fresh(); let now = -1, poses = [];
  const move = (ui, i, t) => { if (t !== now) { now = t; poses = army.map((u) => posesAt(u, t)); } return figureMove(army[ui], army[ui].figures[i], paced[ui], poses[ui], t, t, m); };
  nobodySnaps({ men: nearby({ army, eye: eyeAt, metres: 0.0175 / MAN, move }), poses: POSES, man: 0.0175, until: DURATION, cuts: (t) => t >= MOMENT.from && t < MOMENT.to, where: () => 'Agincourt' });
});
