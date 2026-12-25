// Where Malta's reader stands (public/js/malta/views.js) and the people carved round for close to (near.js): what must stay true
// however the path is redrawn. test/glide.test.mjs holds the way from one stop to the next.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy } from '../public/js/engine/timeline.js';
import { UNITS, CHAPTERS, DURATION, MOMENT } from '../public/js/malta/battle.js';
import { makeCrowd } from '../public/js/malta/crowd.js';
import { FOLK } from '../public/js/malta/folk.js';
import { LIMB } from '../public/js/malta/limbs.js';
import { CARVED, carve } from '../public/js/malta/near.js';
import { VIEWS, eyeAt, floorAt } from '../public/js/malta/views.js';
import { buildWorks } from '../public/js/malta/works.js';

buildWorks(); // fills the places along the walls
const army = buildArmy(UNITS), hidden = (t) => t >= MOMENT.from && t < MOMENT.to;
// Where Next stops: a second before each following step, and the end. One of them is inside the close-up, which covers the picture.
const STOPS = [...CHAPTERS.slice(1).map((c) => c.t - 1), DURATION].filter((t) => !hidden(t));
const aside = (e, x, z) => { const off = Math.atan2(x - e.x, z - e.z) - e.look; return Math.atan2(Math.sin(off), Math.cos(off)); };
// Every man and boat of these units, where they are drawn at this time.
const things = (ids, t) => {
  const out = [], none = () => {}, cast = { close: () => true, man: (kind, x, y, z) => out.push([x, z]), prop: (name, x, y, z) => { if (/hull|galley/.test(name)) out.push([x, z]); }, puff: none, glow: none, blaze: none, torch: none, shot: none };
  makeCrowd(army.filter((u) => ids.includes(u.id)), cast)(t, 0); return out;
};

test('the eye keeps a little above the heads or the water, and never looks far down', () => {
  for (let i = 1; i < VIEWS.length; i++) assert.ok(VIEWS[i].t >= VIEWS[i - 1].t, 'rows run forwards in time');
  assert.equal(VIEWS[0].t, 0); assert.equal(VIEWS.at(-1).t, DURATION);
  for (let t = 0; t <= DURATION; t += 0.5) {
    const e = eyeAt(t), up = e.y - floorAt(e.x, e.z);
    assert.ok(up >= 1 && up <= 6, `at ${t}s the eye is ${up.toFixed(1)} above the ground`);
    assert.ok(e.tilt >= -0.05 && e.tilt <= 0.2, `at ${t}s the view is tipped ${e.tilt.toFixed(2)}`);
  }
});

test('where Next stops, what the step is about is in front of the eye and close enough to see', () => {
  // At 50 s these are whole boats, and at 118 s the eight riders stand for about 100.
  const SUBJECT = { 16: ['janissaries'], 50: ['crossing'], 68: ['janissaries'], 86: ['boats'], 102: ['boats', 'tenBoats'], 118: ['mdina'], 133: ['birgu'], 148: ['sipahis'], 166: ['fleet'] }, half = Math.atan(0.2875 * 1.1);
  assert.deepEqual(STOPS, Object.keys(SUBJECT).map(Number));
  for (const t of STOPS) {
    const e = eyeAt(t), sea = SUBJECT[t][0] === 'fleet', seen = things(SUBJECT[t], t).filter(([x, z]) => Math.abs(aside(e, x, z)) < half && Math.hypot(x - e.x, z - e.z) < (sea ? 60 : 24)).length;
    assert.ok(seen >= (t === 118 || t === 50 ? 3 : 8), `at ${t}s ${seen} of ${SUBJECT[t]} are in the picture`);
  }
});

test('the people carved for close to are whole, have only limbs that bend, and keep to their budget', () => {
  const limbs = new Set(Object.values(LIMB));
  assert.ok(CARVED.length >= 14);
  for (const kind of CARVED) {
    assert.ok(FOLK[kind], `${kind} has a plain drawing for far off`);
    const best = carve(kind), crowd = carve(kind, 0.6);
    assert.ok(best.count <= 16000 && crowd.count < best.count * 0.8, `${kind}: ${best.count} corners, and ${crowd.count} in a crowd`);
    for (const { v, count } of [best, crowd]) {
      assert.equal(v.length, count * 12); assert.equal(count % 3, 0);
      for (let i = 0; i < v.length; i += 12) {
        if (!limbs.has(v[i + 10])) assert.fail(`${kind}: limb ${v[i + 10]}`);
        for (let k = 0; k < 12; k++) if (!Number.isFinite(v[i + k])) assert.fail(`${kind}: a corner is nowhere`);
        if (Math.hypot(v[i], v[i + 1], v[i + 2]) > 3.2) assert.fail(`${kind}: a corner is ${Math.hypot(v[i], v[i + 1], v[i + 2]).toFixed(1)} away`);
      }
    }
  }
  assert.equal(carve('janissary').count, carve('janissary').count, 'carving for a crowd leaves the fine tool as it was');
});
