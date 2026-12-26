// Where Austerlitz's reader stands (public/js/austerlitz/views.js) and the carved figures he sees close to (near.js): what must
// stay true however the path is redrawn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy } from '../public/js/engine/timeline.js';
import { UNITS, DURATION, MOMENT, CHAPTERS } from '../public/js/austerlitz/battle.js';
import { drillBook, orders, stand } from '../public/js/austerlitz/ranks.js';
import { eyeAt, VIEWS } from '../public/js/austerlitz/views.js';
import { buildModels, near, FLOATS, JOINT } from '../public/js/austerlitz/figures.js';
import { SPAN } from '../public/js/austerlitz/strokes.js';
import { drawCountry } from '../public/js/austerlitz/country.js';
import { ground } from './fixtures/austerlitz-ground.mjs';

const army = buildArmy(UNITS); for (const u of army) u.book = drillBook(u);
const unit = (id) => army.find((u) => u.id === id), hidden = (t) => t >= MOMENT.from && t < MOMENT.to;
// Where Next stops: a second before each following chapter, and the end. Two of them are inside the close-up, which covers the picture.
const STOPS = [...CHAPTERS.slice(1).map((c) => c.t - 1), DURATION].filter((t) => !hidden(t));
const turnTo = (e, x, z) => { const off = Math.atan2(x - e.x, z - e.z) - e.look; return Math.atan2(Math.sin(off), Math.cos(off)); };

test('the eye rides a little above the heads, on open ground', () => {
  for (let i = 1; i < VIEWS.length; i++) assert.ok(VIEWS[i].t >= VIEWS[i - 1].t, 'rows run forwards in time');
  for (let t = 0; t <= DURATION; t += 0.5) {
    const e = eyeAt(t), up = e.y - ground(e.x, e.z);
    assert.ok(up >= 1.3 && up <= 3.9, `at ${t}s the eye is ${up.toFixed(1)} above the ground`);
    assert.ok(e.tilt >= 0 && e.tilt <= 0.14, `at ${t}s the view is tipped ${e.tilt.toFixed(2)}`);
  }
});

test('where Next stops, the unit the step is about is in front of the eye and close enough to see', () => {
  const SUBJECT = { 19: 'hilaire', 83: 'hilaire', 105.4: 'tsarHorse', 127.2: 'przy', 145: 'fugitives', 160: 'napoleon' }, half = Math.atan(0.2875 * 1.12);
  assert.deepEqual(STOPS.map((t) => +t.toFixed(1)), Object.keys(SUBJECT).map(Number).sort((a, b) => a - b));
  for (const t of STOPS) {
    const e = eyeAt(t), u = unit(SUBJECT[+t.toFixed(1)]), o = orders(u, t), xy = [0, 0];
    const seen = u.figures.filter((f, i) => { if (f.falls <= t) return false; stand(o, f, i, xy); return Math.abs(turnTo(e, ...xy)) < half && Math.hypot(xy[0] - e.x, xy[1] - e.z) < 16; }).length;
    assert.ok(seen >= (u.id === 'napoleon' ? 1 : 8), `at ${t}s ${seen} of ${u.id} are in the picture`);
  }
});

test('Napoleon himself is in the last picture', () => {
  for (const t of [150, DURATION]) { const e = eyeAt(t), u = unit('napoleon'), [x, z] = stand(orders(u, t), u.figures[0], 0, [0, 0]); assert.ok(Math.abs(turnTo(e, x, z)) < 0.3 && Math.hypot(x - e.x, z - e.z) < 6, `at ${t}s`); }
});

test('nobody walks through the reader', () => {
  const xy = [0, 0];
  for (let t = 0; t <= DURATION; t += 0.5) {
    if (hidden(t)) continue;
    const e = eyeAt(t), up = e.y - ground(e.x, e.z);
    if (up > 2.9) continue;                                             // the wide view looks down over their hats
    for (const u of army) {
      const o = orders(u, t); if (Math.hypot(o.pose.x - e.x, o.pose.z - e.z) > 22) continue;
      u.figures.forEach((f, i) => { if (f.falls > t) { stand(o, f, i, xy); const far = Math.hypot(xy[0] - e.x, xy[1] - e.z); assert.ok(far > 1.4 || Math.abs(turnTo(e, ...xy)) > 1, `at ${t}s a man of ${u.id} is ${far.toFixed(1)} away`); } });
    }
  }
});

test('no house stands in the reader’s way, and nobody near him walks through a wall', () => {
  // The country is drawn with a pen on a canvas; here the pen draws nothing and only the list of houses is read.
  const pen = new Proxy({}, { get: (o, k) => o[k] ?? (() => pen), set: (o, k, v) => { o[k] = v; return true; } });
  globalThis.document = { createElement: () => ({ getContext: () => pen }) };
  const { houses } = drawCountry(ground, () => false), xy = [0, 0]; delete globalThis.document;
  const apart = ([hx, , hz, turn, wide, , long], x, z) => { const c = Math.cos(turn), s = Math.sin(turn), dx = x - hx, dz = z - hz; return Math.hypot(Math.max(0, Math.abs(c * dx - s * dz) - wide / 2), Math.max(0, Math.abs(s * dx + c * dz) - long / 2)); };
  assert.ok(houses.length > 100);
  for (let t = 0; t <= DURATION; t += 0.5) {
    if (hidden(t)) continue;
    const e = eyeAt(t), close = houses.filter((h) => Math.hypot(h[0] - e.x, h[2] - e.z) < 12);
    for (const h of close) {
      const gap = apart(h, e.x, e.z), at = `at ${t}s a house at ${h[0].toFixed(1)}, ${h[2].toFixed(1)}`;
      assert.ok(gap > 1 || Math.abs(turnTo(e, h[0], h[2])) > 1.2, `${at} is ${gap.toFixed(1)} from the eye`);
      assert.ok(gap > 7 || Math.abs(turnTo(e, h[0], h[2])) > 0.24, `${at} fills the picture`);
    }
    for (const u of army) {
      const o = orders(u, t); if (Math.hypot(o.pose.x - e.x, o.pose.z - e.z) > 30) continue;
      u.figures.forEach((f, i) => { if (f.falls <= t) return; stand(o, f, i, xy); if (Math.abs(turnTo(e, ...xy)) < 0.35) for (const h of close) assert.ok(apart(h, ...xy) > 0, `at ${t}s a man of ${u.id} stands in the house at ${h[0].toFixed(1)}, ${h[2].toFixed(1)}`); });
    }
  }
});

test('the figures carved for close to are whole, near his feet and within their budget', () => {
  const joints = new Set(Object.values(JOINT)); for (let i = 0; i < 4; i++) { joints.add(JOINT.up + i); joints.add(JOINT.low + i); } for (const j of ['thigh', 'shin', 'arm', 'fore']) joints.add(JOINT[j] + 1);
  let made = 0;
  for (const name of Object.keys(buildModels().parts)) {
    if (name.endsWith(':far')) continue;
    const v = near(name); if (!v) continue; made++;
    assert.equal(v.length % (FLOATS * 3), 0, name); assert.ok(v.length / FLOATS <= 15000, `${name} has ${v.length / FLOATS} corners`);
    for (let i = 0; i < v.length; i += FLOATS) {
      if (!joints.has(v[i + 9])) assert.fail(`${name}: joint ${v[i + 9]}`);
      for (let k = 0; k < 9; k++) if (!Number.isFinite(v[i + k])) assert.fail(`${name}: a corner is nowhere`);
      if (Math.max(Math.abs(v[i]), Math.abs(v[i + 1]), Math.abs(v[i + 2])) > SPAN) assert.fail(`${name} reaches past ${SPAN}`);
    }
  }
  assert.ok(made > 30, `${made} figures`);
});
