// The soldiers of the print (public/js/gettysburg/figures.js): their steps follow the ground, nobody slides in a firing pose,
// and the fallen stay where they fell.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy, poseAt } from '../public/js/engine/timeline.js';
import { UNITS, DURATION, MOMENT } from '../public/js/gettysburg/battle.js';
import { buildFigures, drill, KINDS, REC, FLOATS, underFire } from '../public/js/gettysburg/figures.js';
import { CELLS, ROWS, DRAW, SMOKES, GROW } from '../public/js/gettysburg/paint.js';
import { buildModels, VERT } from '../public/js/gettysburg/men.js';
import { buildGrowth } from '../public/js/gettysburg/country.js';
import { BUILDINGS } from '../public/js/gettysburg/land.js';
import { ROADS } from '../public/js/gettysburg/ways.js';
import { eyeAt, viewAt } from '../public/js/gettysburg/views.js';
import { eyeOf } from '../public/js/engine/glide.js';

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

test('the men, horses, guns and wagons drawn round are whole, face outward and stay within their budget', () => {
  const { data, parts } = buildModels(), round = KINDS.filter((k) => /-near$|driver|hurt|wagon|towns/.test(k));
  assert.ok(round.length >= 16);
  for (const k of round) {
    const [first, count] = parts[k]; assert.equal(count % 3, 0, k); assert.ok(count > 1000 && count < 12000, `${k}: ${count} corners`);
    for (let i = first * VERT; i < (first + count) * VERT; i++) assert.ok(Number.isFinite(data[i]), k);
    for (let i = first; i < first + count; i += 97) assert.ok(Math.abs(Math.hypot(data[i * VERT + 3], data[i * VERT + 4], data[i * VERT + 5]) - 1) < 0.35, `${k}: a direction to shade it by`);
  }
});

test('only men close to the reader are drawn round, never more than a crowd of them, and nobody inside the camera', () => {
  const figures = buildFigures(buildArmy(UNITS));
  for (const t of [4, 23, 47, 53, 86, 106, 130, 166]) {
    const v = eyeAt(t), e = [v.x, v.y, v.z], fill = figures.men(t, 0, e);
    let men = 0;
    KINDS.forEach((k, i) => {
      for (let n = 0; n < fill[i]; n++) {
        const d = Math.hypot(figures.lists[i][n * REC] - e[0], figures.lists[i][n * REC + 1] - e[1], figures.lists[i][n * REC + 2] - e[2]);
        if (/(rank|officer|drum|flag)-near$/.test(k) && t > 14) { men++; assert.ok(d > 2.4 && d < 10, `${k} at ${t} s, ${d.toFixed(1)} away`); }
      }
    });
    assert.ok(men <= 54, `${men} at ${t} s`);
  }
});

test('figures outside the picture are left out, and those in it are not', () => {
  const figures = buildFigures(buildArmy(UNITS)), eye = [0, 2, 0], n = 0.1, f = 400, lens = [1, 0, 0, 0, 0, 1.5, 0, 0, 0, 0, -(f + n) / (f - n), -1, 0, -3, 0, 0]; // looking north from the middle of the field
  const all = figures.men(100, 0, eye).slice(), some = figures.men(100, 0, eye, null, lens).slice(), total = (a) => a.reduce((s, q) => s + q, 0);
  assert.ok(total(some) < total(all) * 0.7 && total(some) > 0);
  const k = KINDS.findIndex((q, i) => some[i] > 0 && /far$/.test(q));
  for (let i = 0; i < some[k]; i++) assert.ok(figures.lists[k][i * REC + 2] < 3, 'nobody from behind the reader');
});

test('nothing grows in the road, and no wall stands between the reader and the run for the town', () => {
  const g = buildGrowth(), seg = ROADS.flatMap((w) => Array.from({ length: w.length / 2 - 1 }, (_, i) => w.slice(i * 2, i * 2 + 4)));
  for (let i = 0; i < g.length; i += 12) if (g[i + 7] > 0.015) for (const [ax, az, bx, bz] of seg) { const dx = bx - ax, dz = bz - az, u = Math.min(1, Math.max(0, ((g[i] - ax) * dx + (g[i + 2] - az) * dz) / (dx * dx + dz * dz))); assert.ok(Math.hypot(ax + dx * u - g[i], az + dz * u - g[i + 2]) > 0.5); }
  for (let t = 44.2; t < 48.8; t += 0.4) { const v = eyeOf(viewAt(t)), fx = Math.sin(v.look), fz = Math.cos(v.look); for (const b of BUILDINGS) { const rx = b[0] - v.x, rz = b[1] - v.z, along = rx * fx + rz * fz, side = Math.abs(rx * fz - rz * fx); assert.ok(!(along > 0.5 && along < 6 && side < along * 0.8 + 0.6), `a house ${along.toFixed(1)} ahead at ${t.toFixed(1)} s`); } }
});

test('nobody near the reader jumps from one pose to another, and no trooper on foot turns into a rider', () => {
  const army = buildArmy(UNITS, 1863), figures = buildFigures(army), names = ['x', 'y', 'z', 'size', 'head', 'step', 'gait', 'lean', 'aim', 'ram', 'kneel', 'fell', 'luck', 'fade', 'carry'];
  const most = { head: 0.5, gait: 0.35, lean: 0.2, aim: 0.35, ram: 0.45, kneel: 0.3, fell: 0.25, fade: 0.25, carry: 0.3 }, checks = names.flatMap((n, i) => (most[n] ? [[n, i, most[n]]] : []));
  let was = null;
  for (let t = 0; t < DURATION; t += 1 / 30) {
    if (t >= MOMENT.from && t < MOMENT.to) { was = null; continue; } // the close-up covers it
    const e = eyeAt(t), fill = figures.men(t, t, [e.x, e.y, e.z]), now = new Map();
    KINDS.forEach((k, i) => {
      if (!/(rank|officer|drum|flag|rider|far|crew)/.test(k)) return;
      for (let n = 0; n < fill[i]; n++) { const o = n * REC, L = figures.lists[i]; if (Math.hypot(L[o] - e.x, L[o + 2] - e.z) > 14) continue; const id = `${k.split('-')[0]} ${L[o + 12]}`; now.set(id, now.has(id) ? null : [/rider/.test(k), ...L.slice(o, o + 15)]); }
    });
    if (was) for (const [id, b] of now) {
      const a = was.get(id); if (!a || !b || Math.hypot(a[1] - b[1], a[3] - b[3]) > 1) continue;
      const dx = b[1] - e.x, dz = b[3] - e.z, ahead = (dx * Math.sin(e.look) + dz * Math.cos(e.look)) / Math.hypot(dx, dz); // they mount behind the reader's back
      if (a[0] !== b[0]) { assert.ok(ahead < 0.4, `${id} at ${t.toFixed(2)} s is on a horse all at once`); continue; }
      for (const [name, i, top] of checks) { const by = name === 'head' ? Math.acos(Math.min(1, Math.cos(a[i + 1] - b[i + 1]))) : Math.abs(a[i + 1] - b[i + 1]); assert.ok(by <= top, `${id} at ${t.toFixed(2)} s: ${name} changes by ${by.toFixed(2)} at once`); }
    }
    was = now;
  }
});

test('units march through the points of their way: every point is reached, none is overshot, and nobody halts at one', () => {
  for (const unit of buildArmy(UNITS)) unit.keys.forEach((key, i) => {
    const at = poseAt(unit.keys, key.t), next = unit.keys[i + 1], last = unit.keys[i - 1]; for (const f of ['x', 'z', 'w', 'd', 'a']) assert.ok(Math.abs(at[f] - key[f]) < 1e-9, `${unit.id} at ${key.t}`);
    if (!next || Math.hypot(next.x - key.x, next.z - key.z) > 200) return;
    for (let u = 0.05; u < 1; u += 0.05) { const p = poseAt(unit.keys, key.t + (next.t - key.t) * u); for (const f of ['x', 'z', 'w', 'd']) assert.ok(p[f] >= Math.min(key[f], next[f]) - 1e-9 && p[f] <= Math.max(key[f], next[f]) + 1e-9, `${unit.id} ${f} after ${key.t}`); }
    if (last && last.z < 800 && (next.z - key.z) * (key.z - last.z) > 1) { const a = poseAt(unit.keys, key.t - 0.05), b = poseAt(unit.keys, key.t + 0.05); assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.01, `${unit.id} halts at ${key.t}`); }
  });
});
