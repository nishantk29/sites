// Where Agincourt's reader stands (public/js/agincourt/views.js) and the people carved for close to (near.js, engine/bones.js): what must
// stay true however the path is redrawn. test/glide.test.mjs holds the way from one stop to the next.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy } from '../public/js/engine/timeline.js';
import { UNITS, CHAPTERS, DURATION, MOMENT } from '../public/js/agincourt/battle.js';
import { tables, posesAt, figureMove, fresh } from '../public/js/agincourt/moves.js';
import { company } from '../public/js/agincourt/extras.js';
import { BONE } from '../public/js/engine/bones.js';
import { SLOTS, LOOKS, dyeTable } from '../public/js/agincourt/figures.js';
import { CARVED, carve } from '../public/js/agincourt/near.js';
import { VIEWS, eyeAt, floorAt } from '../public/js/agincourt/views.js';

const army = buildArmy(UNITS, 1415), paced = tables(army, DURATION), hidden = (t) => t >= MOMENT.from && t < MOMENT.to;
// Where Next stops: a second before each following step, and the end. One of them is inside the close-up, which covers the picture.
const STOPS = [...CHAPTERS.slice(1).map((c) => c.t - 1), DURATION].filter((t) => !hidden(t));
const aside = (e, x, z) => { const off = Math.atan2(x - e.x, z - e.z) - e.look; return Math.atan2(Math.sin(off), Math.cos(off)); };
// Everyone of these units, or of the people outside the armies, where they stand at this time.
const people = (ids, t) => {
  const out = [];
  army.forEach((u, i) => { if (ids.includes(u.id) && t >= (u.from ?? 0)) for (const f of u.figures) { const m = figureMove(u, f, paced[i], posesAt(u, t), t, 0, fresh()); out.push([m.x, m.z, f.falls > t]); } });
  company((kind, look, p) => { if (ids.includes(kind) && p.shown > 0.5) out.push([p.x, p.z, true]); }, t, 0); return out;
};

test('the eye keeps at the height of the heads, and never looks far down', () => {
  for (let i = 1; i < VIEWS.length; i++) assert.ok(VIEWS[i].t >= VIEWS[i - 1].t, 'rows run forwards in time');
  assert.equal(VIEWS[0].t, 0); assert.equal(VIEWS.at(-1).t, DURATION);
  for (let t = 0; t <= DURATION; t += 0.5) {
    const e = eyeAt(t), up = e.y - floorAt(e.x, e.z);
    assert.ok(up >= 2.5 && up <= 5.5, `at ${t}s the eye is ${up.toFixed(1)} above the ground`);
    assert.ok(e.tilt >= -0.07 && e.tilt <= 0.2, `at ${t}s the view is tipped ${e.tilt.toFixed(2)}`);
  }
});

test('where Next stops, what the step is about is in front of the eye and close enough to see', () => {
  // The two heralds of dusk are only two; everyone else comes in numbers.
  const SUBJECT = { 11: ['vanCentre'], 27: ['archersWest'], 41: ['horseWest'], 62: ['king', 'vanCentre', 'wedgeWest', 'wedgeEast'], 104: ['prisoners'], 120: ['herald'] }, half = Math.atan(0.2875 * 1.1);
  assert.deepEqual(STOPS, Object.keys(SUBJECT).map(Number));
  for (const t of STOPS) {
    const e = eyeAt(t), seen = people(SUBJECT[t], t).filter(([x, z]) => Math.abs(aside(e, x, z)) < half && Math.hypot(x - e.x, z - e.z) < 24).length;
    assert.ok(seen >= (t === 120 ? 2 : t === 104 ? 4 : t === 41 ? 5 : 8), `at ${t}s ${seen} of ${SUBJECT[t]} are in the picture`);
  }
});

test('at the start King Henry stands before the reader, and nobody blocks him from close to', () => {
  const e = eyeAt(0), men = people(['king'], 0).filter(([x, z]) => Math.abs(aside(e, x, z)) < 0.3);
  assert.ok(men.length >= 3 && men.every(([x, z]) => Math.hypot(x - e.x, z - e.z) > 4));
});

test('the parts carved for close to are whole, hang on real bones, and get lighter with distance', () => {
  const bones = new Set(Object.values(BONE));
  assert.ok(CARVED.length >= 25);
  for (const name of CARVED) {
    const [fine, crowd, far] = [1, 0.36, 0.2].map((g) => carve(name, g));
    assert.ok(fine.count / 3 <= 5200 && far.count / 3 <= 600 && far.count <= crowd.count && crowd.count <= fine.count, `${name}: ${[fine, crowd, far].map((m) => m.count / 3)} faces`);
    for (const { v, count } of [fine, far]) {
      assert.equal(v.length, count * 10); assert.equal(count % 3, 0);
      for (let i = 0; i < v.length; i += 10) {
        for (let k = 0; k < 10; k++) if (!Number.isFinite(v[i + k])) assert.fail(`${name}: a corner is nowhere`);
        if (!(v[i + 6] >= 0 && v[i + 6] < SLOTS.length)) assert.fail(`${name}: colour ${v[i + 6]}`);
        if (!bones.has(v[i + 8])) assert.fail(`${name}: bone ${v[i + 8]}`);
      }
    }
  }
});

test('the English wear the red cross and the French do not', () => {
  for (const l of LOOKS.englishArms) assert.equal(l.arms, 'cross');
  for (const l of LOOKS.archer) assert.equal(l.arms, 'small');
  for (const kind of ['frenchArms', 'crossbow', 'knight', 'rider']) for (const l of LOOKS[kind]) assert.ok(!['cross', 'small'].includes(l.arms), kind);
  const { data, wide, tall } = dyeTable(); assert.equal(data.length, wide * tall * 4); assert.equal(tall, Object.values(LOOKS).flat().length);
});
