// How Austerlitz's figures move (public/js/austerlitz/ranks.js): what must stay true however the picture is drawn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy } from '../public/js/engine/timeline.js';
import { UNITS, DURATION, MOMENT, FIRE, at } from '../public/js/austerlitz/battle.js';
import { mountTroops } from '../public/js/austerlitz/troops.js';
import { eyeAt } from '../public/js/austerlitz/views.js';
import { ground } from './fixtures/austerlitz-ground.mjs';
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

test('nobody near the reader jumps from one pose to another, and guns and horses turn round', () => {
  // A graphics card that draws nothing and hands back the figures it is sent.
  let sent = null; const gl = new Proxy({}, { get: (_, k) => (k === 'bufferSubData' ? (_a, _b, data, from, n) => { sent = data.subarray(0, n); } : /^[A-Z_\d]+$/.test(String(k)) ? 1 : () => ({})) });
  const idle = globalThis.requestIdleCallback; globalThis.requestIdleCallback = () => {}; // no carving ahead of time
  const troops = mountTroops(gl, { program: () => ({ set() {} }), army: buildArmy(UNITS, 1805), heightAt: ground, isWet: () => false, fires: FIRE.map((f) => ({ ...f, t0: at(f.from), t1: at(f.to) })), taken: at, duration: DURATION });
  const EACH = 16, WHO = 12, most = { 0: ['x', 0.3], 2: ['z', 0.3], 4: ['way', 0.4], 6: ['legs', 0.35], 8: ['aim', 0.35], 9: ['thrust', 0.3], 10: ['ram', 0.4], 11: ['fell', 0.25] };
  let was = null;
  for (let t = 0; t < DURATION; t += 1 / 30) {
    if (t >= MOMENT.from && t < MOMENT.to) { was = null; continue; } // the close-up covers it
    const e = eyeAt(t), now = new Map(), cp = Math.cos(e.tilt), f = [Math.sin(e.look) * cp, -Math.sin(e.tilt), Math.cos(e.look) * cp], r = [-Math.cos(e.look), 0, Math.sin(e.look)], up = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const to = (v) => v[0] * e.x + v[1] * e.y + v[2] * e.z; // looking along f, 1.4 times as wide as it is deep
    troops.muster(t, new Float32Array([r[0], 1.4 * up[0], f[0], f[0], r[1], 1.4 * up[1], f[1], f[1], r[2], 1.4 * up[2], f[2], f[2], -to(r), -1.4 * to(up), -to(f) - 0.2, -to(f)]), 1, []);
    for (let o = 0; o < sent.length; o += EACH) if (Math.hypot(sent[o] - e.x, sent[o + 2] - e.z) < 14) { const id = sent[o + WHO].toFixed(7); now.set(id, now.has(id) ? null : sent.slice(o, o + EACH)); }
    if (was) for (const [id, b] of now) {
      const a = was.get(id); if (!a || !b) continue;
      for (const i in most) { const [name, top] = most[i], by = name === 'way' ? Math.acos(Math.min(1, Math.cos(a[i] - b[i]))) : Math.abs(a[i] - b[i]); assert.ok(by <= top, `${id} at ${t.toFixed(2)} s: ${name} changes by ${by.toFixed(2)} at once`); }
    }
    was = now;
  }
  globalThis.requestIdleCallback = idle;
});
