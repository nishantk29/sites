import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy, place, poseAt } from '../public/js/engine/timeline.js';
import { UNITS, DURATION, MOMENT } from '../public/js/ayacucho/battle.js';
import { eyeAt } from '../public/js/ayacucho/views.js';
import { pathTable, pathAt, gait, drill, fall, ready, spot, stance, FIRE, CYCLE } from '../public/js/ayacucho/drill.js';
import { house, tree, trodden, sideOf, roundFarm, FARM } from '../public/js/ayacucho/country.js';
import { closeSoldier, closeMount } from '../public/js/ayacucho/carving.js';
import { footSoldier, lowSoldier, lowMount, mount, fieldGun, tuft, maguey, rock, tent, flagCloth, LIMB, FLOATS } from '../public/js/ayacucho/figures.js';

const army = buildArmy(UNITS, 1824);
const unit = (id) => army.find((u) => u.id === id);

test('a unit that stands still is not walking, and one that moves takes steps as long as the ground it covers', () => {
  const still = pathTable(unit('vargas').keys, DURATION);
  assert.equal(pathAt(still, 20), 0, 'the reserve has not moved at 20 s');
  const march = pathTable(unit('voltigeros').keys, DURATION);
  const covered = pathAt(march, 56) - pathAt(march, 44);
  assert.ok(covered > 20, `Córdova's column covers ground: ${covered}`);
  assert.ok(covered / CYCLE.foot > 10, 'a dozen or more full strides in twelve seconds, never a slide');
  // The path never runs backwards, so a stride never undoes itself.
  for (let i = 1; i < march.length; i++) assert.ok(march[i] >= march[i - 1]);
  assert.equal(gait(0), 0);
  assert.equal(gait(2), 1);
  assert.ok(gait(0.5) > 0 && gait(0.5) < 1);
});

test('the loading drill raises the musket, fires once with a flash, and lowers it to reload', () => {
  const level = -Math.PI / 2;
  assert.ok(Math.abs(drill(FIRE.raise).wp - level) < 1e-9, 'levelled at the top of the raise');
  const flashes = [];
  for (let c = 0; c < FIRE.cycle; c += 0.02) if (drill(c).flash > 0) flashes.push(c);
  assert.ok(flashes.length > 0 && flashes[0] >= FIRE.shot && flashes.at(-1) < FIRE.shot + 0.2, 'one flash, at the shot');
  assert.ok(drill(3).wp > -0.1, 'reloading, the musket is upright');
  assert.ok(drill(FIRE.shot + 0.1).recoil > 0 && drill(0.2).recoil === 0);
});

test('a man who is hit is thrown, goes down and lies still', () => {
  assert.deepEqual(fall(-1), { tilt: 0, bend: 0, arms: 0, drop: 0 });
  assert.ok(fall(0.14).tilt > 0, 'thrown at first');
  assert.ok(fall(1.5).tilt > 1.4 && fall(3).tilt === fall(5).tilt, 'down, then still');
  assert.ok(fall(0.4).arms > 0.5 && fall(1.6).arms < 0.2, 'arms fly up, then rest');
});

test('every carved figure builds, uses only limbs the shader moves, and stays light enough for a phone', () => {
  const known = new Set(Object.values(LIMB));
  const meshes = {
    line: footSoldier('line'), far: lowSoldier(), farHorse: lowMount(), farLancer: lowMount({ arm: 'lance' }), officer: footSoldier('officer'), drummer: footSoldier('drummer'), ensign: footSoldier('ensign'),
    villager: footSoldier('villager'), woman: footSoldier('woman'), lancer: mount({ arm: 'lance' }), horse: mount(), general: mount({ hat: 'bicorne' }),
    mule: mount({ rider: false, pack: true }), llama: mount({ rider: false, llama: true }), gun: fieldGun(), tuft: tuft(), maguey: maguey(), rock: rock(), tent: tent(),
  };
  for (const [name, mesh] of Object.entries(meshes)) {
    assert.equal(mesh.length % (FLOATS * 3), 0, `${name} is whole triangles`);
    assert.ok(mesh.every(Number.isFinite), `${name} has no NaN`);
    for (let i = 0; i < mesh.length; i += FLOATS) assert.ok(known.has(mesh[i + 10]), `${name} limb ${mesh[i + 10]}`);
    assert.ok(mesh.length / FLOATS < 2000, `${name}: ${mesh.length / FLOATS} corners`);
  }
  assert.ok(flagCloth().length % FLOATS === 0);
  // Walking soldiers have two thighs, two shins and two arms; horses have four legs.
  const limbs = (m) => new Set(Array.from({ length: m.length / FLOATS }, (_, i) => m[i * FLOATS + 10]));
  for (const code of [LIMB.legL, LIMB.legR, LIMB.shinL, LIMB.shinR, LIMB.armL, LIMB.armR, LIMB.gun, LIMB.flash]) assert.ok(limbs(meshes.line).has(code), `soldier limb ${code}`);
  // The distant soldier keeps what can be seen from far off: legs that step, arms, the musket and the flash of a shot.
  for (const code of [LIMB.legL, LIMB.legR, LIMB.armL, LIMB.armR, LIMB.gun, LIMB.flash]) assert.ok(limbs(meshes.far).has(code), `far soldier limb ${code}`);
  for (const code of [LIMB.foreL, LIMB.foreR, LIMB.hindL, LIMB.hindR, LIMB.sword]) assert.ok(limbs(meshes.farLancer).has(code), `far horse limb ${code}`);
  assert.ok(meshes.farHorse.length * 2 < meshes.horse.length, 'the distant horse costs under half of the near one');
  assert.ok(meshes.far.length * 3 < meshes.line.length, 'the distant soldier costs well under a third of the near one');
  // The flash is at the muzzle (right of centre, as the musket is), not on the man's chest.
  const flash = Array.from({ length: meshes.line.length / FLOATS }, (_, i) => i).filter((i) => meshes.line[i * FLOATS + 10] === LIMB.flash);
  assert.ok(flash.every((i) => meshes.line[i * FLOATS] > 0.1), 'the flash cone sits at the musket');
  for (const code of [LIMB.foreL, LIMB.foreR, LIMB.hindL, LIMB.hindR, LIMB.head, LIMB.tail]) assert.ok(limbs(meshes.horse).has(code), `horse limb ${code}`);
});

test('the closest carvings are whole, move on the same limbs, and only a few dozen are ever drawn', async () => {
  const known = new Set(Object.values(LIMB)), limbs = (m) => new Set(Array.from({ length: m.length / FLOATS }, (_, i) => m[i * FLOATS + 10]));
  const close = { line: closeSoldier('line'), officer: closeSoldier('officer'), drummer: closeSoldier('drummer'), ensign: closeSoldier('ensign') };
  const riders = { lancer: closeMount({ arm: 'lance' }), horse: closeMount({}), general: closeMount({ hat: 'bicorne' }) };
  for (const [name, mesh] of Object.entries({ ...close, ...riders })) {
    assert.equal(mesh.length % (FLOATS * 3), 0, `${name} is whole triangles`);
    assert.ok(mesh.every(Number.isFinite), `${name} has no NaN`);
    for (const code of limbs(mesh)) assert.ok(known.has(code), `${name} limb ${code}`);
    assert.ok(mesh.length / FLOATS < (name in riders ? 12000 : 7000), `${name}: ${mesh.length / FLOATS} corners`);
  }
  for (const code of [LIMB.legL, LIMB.legR, LIMB.shinL, LIMB.shinR, LIMB.armL, LIMB.gun, LIMB.look]) assert.ok(limbs(close.line).has(code), `soldier limb ${code}`);
  // A horse's leg bends at the knee.
  for (const code of [LIMB.foreL, LIMB.foreShinL, LIMB.hindR, LIMB.hindShinR, LIMB.head, LIMB.tail]) assert.ok(limbs(riders.horse).has(code), `horse limb ${code}`);
  const { readFileSync } = await import('node:fs');
  const draw = readFileSync(new URL('../public/js/ayacucho/huamanga.js', import.meta.url), 'utf8');
  assert.ok(Number(draw.match(/const CLOSE = (\d+)/)[1]) <= 60, 'at most 60 of a kind are drawn from the closest carving');
});

test('every carved face is lit from the outside', () => {
  // The shader turns a normal round when it sees the back of a triangle, so the corners must run the way the normal points.
  for (const [name, mesh] of Object.entries({ line: footSoldier('line'), horse: mount(), low: lowSoldier(), close: closeSoldier('line'), closeHorse: closeMount({}) })) {
    let wrong = 0;
    for (let i = 0; i < mesh.length; i += FLOATS * 3) {
      const p = (k, a) => mesh[i + k * FLOATS + a], u = [0, 1, 2].map((a) => p(1, a) - p(0, a)), v = [0, 1, 2].map((a) => p(2, a) - p(0, a));
      const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const n = [3, 4, 5].map((a) => p(0, a) + p(1, a) + p(2, a));
      if (cross[0] * n[0] + cross[1] * n[1] + cross[2] * n[2] < -1e-7) wrong++;
    }
    assert.equal(wrong, 0, `${name}: ${wrong} triangles face inward`);
  }
});

test('the officers, drummers and camp are scenery: the armies are counted as before', () => {
  const men = (side) => army.filter((u) => u.side === side && u.kind !== 'gun').reduce((n, u) => n + u.figures.length, 0);
  assert.ok(Math.abs(men('patriot') * 20 - 5780) < 200 && Math.abs(men('royalist') * 20 - 6906) < 200);
});

test('the farmhouse and the pepper trees are whole meshes, and the many trees far off are light', () => {
  const meshes = { farm: [house(false), 6500], church: [house(true), 6500], near: [tree(true), 9000], far: [tree(false), 1000] };
  for (const [name, [mesh, most]] of Object.entries(meshes)) {
    assert.equal(mesh.length % (FLOATS * 3), 0, `${name} is whole triangles`);
    assert.ok(mesh.every(Number.isFinite), `${name} has no NaN`);
    assert.ok(mesh.length / FLOATS < most, `${name}: ${mesh.length / FLOATS} corners`);
  }
});

test('nobody walks through the farmhouse at the gully: his file bends round it without a jump', () => {
  const [hx, hz, turn, size] = FARM, c = Math.cos(turn), s = Math.sin(turn); let passed = 0;
  for (const u of army) for (const f of u.figures) {
    let was = null;
    for (let t = 0; t <= DURATION; t += 0.25) {
      const p = poseAt(u.keys, t), raw = place(p, f.u, f.v);
      if (Math.hypot(raw[0] - hx, raw[1] - hz) > 16) { was = null; continue; }
      const now = roundFarm(raw[0], raw[1], sideOf(u, f), []), dx = now[0] - hx, dz = now[1] - hz;
      const inside = Math.abs(dx * c - dz * s) < size * 0.85 && Math.abs(dx * s + dz * c) < size * 0.625;
      assert.ok(!inside, `${u.id} is in the house at ${t} s`); passed++;
      if (was) { const own = Math.hypot(raw[0] - was.raw[0], raw[1] - was.raw[1]), step = Math.hypot(now[0] - was.now[0], now[1] - was.now[1]); assert.ok(step < own * 2.4 + 0.15, `${u.id} jumps ${step.toFixed(2)} at ${t} s`); }
      was = { raw, now };
    }
  }
  assert.ok(passed > 1000, 'Valdés comes this way, so the test has something to look at');
});

test('no tree is left standing where a battalion marches', () => {
  const over = trodden(army), p = poseAt(unit('centro').keys, 25);
  assert.ok(over(p.x, p.z), 'the middle of the road Valdés takes');
  assert.ok(!over(-60, 40), 'the edge of the field');
});

test('nobody near the reader jumps from one pose to another: he turns, falls in, levels his musket and is hit over several frames', () => {
  // The most each thing may change in a thirtieth of a second. `axis` is the way a man falls, which only shows once he is falling.
  const most = { x: 0.2, z: 0.2, ground: 0.25, spin: 0.22, axis: 0.6, leg: 0.12, swing: 0.15, weapon: 0.35, arm: 0.35, right: 0.4, tilt: 0.12, bend: 0.2, y: 0.06, step: 0.9 };
  const men = buildArmy(UNITS, 1824); let was = new Map(), seen = 0;
  for (const u of men) ready(u, DURATION);
  for (let t = 0; t < DURATION; t += 1 / 30) {
    if (t >= MOMENT.from && t < MOMENT.to) { was = new Map(); continue; } // the close-up covers it
    const e = eyeAt(t, men), now = new Map();
    for (const u of men) u.figures.forEach((f, i) => {
      const m = spot(u, f, t, t, {}); if (Math.hypot(m.x - e.x, m.z - e.z) > 16) return;
      stance(u, f, t, t, m); now.set(`${u.id} man ${i}`, m); seen++;
    });
    for (const [id, b] of now) {
      const a = was.get(id); if (!a) continue;
      for (const k in most) {
        if (k === 'axis' && Math.abs(b.tilt) < 0.12) continue;
        const by = k === 'spin' || k === 'axis' ? Math.acos(Math.min(1, Math.cos(a[k] - b[k]))) : Math.abs(a[k] - b[k]);
        assert.ok(by <= most[k], `${id} at ${t.toFixed(2)} s: ${k} changes by ${by.toFixed(2)} at once`);
      }
    }
    was = now;
  }
  assert.ok(seen > 1e5, 'the reader stands among the men');
});

test('units march through the points of their way: every point is reached, none is overshot, and nobody halts at one or sprints on foot', () => {
  for (const u of army) u.keys.forEach((key, i) => {
    const at = poseAt(u.keys, key.t), next = u.keys[i + 1], last = u.keys[i - 1];
    for (const f of ['x', 'z', 'w', 'd', 'a']) assert.ok(Math.abs(at[f] - key[f]) < 1e-9, `${u.id} at ${key.t}`);
    if (!next) return;
    for (let k = 0.05; k < 1; k += 0.05) { const p = poseAt(u.keys, key.t + (next.t - key.t) * k); for (const f of ['x', 'z', 'w', 'd']) assert.ok(p[f] >= Math.min(key[f], next[f]) - 1e-9 && p[f] <= Math.max(key[f], next[f]) + 1e-9, `${u.id} ${f} after ${key.t}`); }
    const pace = (a, b) => (b.x - a.x) / Math.max(0.1, b.t - a.t);
    if (last && pace(last, key) * pace(key, next) > 0.05) { const a = poseAt(u.keys, key.t - 0.05), b = poseAt(u.keys, key.t + 0.05); assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.01, `${u.id} halts at ${key.t}`); }
    if (u.kind === 'foot') assert.ok(Math.hypot(next.x - key.x, next.z - key.z) / (next.t - key.t) < 5, `${u.id} sprints from ${key.t}: ${(Math.hypot(next.x - key.x, next.z - key.z) / (next.t - key.t)).toFixed(1)}`);
  });
});
