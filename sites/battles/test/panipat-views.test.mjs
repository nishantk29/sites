// Where Panipat's reader stands (public/js/panipat/views.js) and the riders, men and beasts carved for close to (near.js): what must
// stay true however the path is redrawn. test/glide.test.mjs holds the way from one stop to the next.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy } from '../public/js/engine/timeline.js';
import { UNITS, CHAPTERS, DURATION, MOMENT } from '../public/js/panipat/battle.js';
import { pathsFor, figureMove, fresh, towers } from '../public/js/panipat/moves.js';
import { BONE } from '../public/js/engine/bones.js';
import { SLOTS, LOOKS, dyeTable } from '../public/js/panipat/figures.js';
import { CARVED, carve } from '../public/js/panipat/near.js';
import { VIEWS, eyeAt, floorAt } from '../public/js/panipat/views.js';

const army = buildArmy(UNITS, 1526), paths = pathsFor(army, DURATION), hidden = (t) => t >= MOMENT.from && t < MOMENT.to;
// Where Next stops: a second before each following step, and the end. One of them is inside the close-up, which covers the picture.
const STOPS = [...CHAPTERS.slice(1).map((c) => c.t - 1), DURATION].filter((t) => !hidden(t));
const aside = (e, x, z) => { const off = Math.atan2(x - e.x, z - e.z) - e.look; return Math.atan2(Math.sin(off), Math.cos(off)); };
const people = (ids, t) => army.flatMap((u, k) => (ids.includes(u.id) ? u.figures.map((f, i) => { const m = figureMove(u, i, paths[k], t, 0, fresh()); return [m.x, m.z, f.falls > t, towers(u.kind)]; }) : []));

test('the eye keeps at the height of a rider, and never looks far down', () => {
  for (let i = 1; i < VIEWS.length; i++) assert.ok(VIEWS[i].t >= VIEWS[i - 1].t, 'rows run forwards in time');
  assert.equal(VIEWS[0].t, 0); assert.equal(VIEWS.at(-1).t, DURATION);
  for (let t = 0; t <= DURATION; t += 0.5) {
    const e = eyeAt(t), up = e.y - floorAt(e.x, e.z);
    assert.ok(up >= 2.4 && up <= 5.2, `at ${t}s the eye is ${up.toFixed(1)} above the ground`);
    assert.ok(e.tilt >= -0.07 && e.tilt <= 0.2, `at ${t}s the view is tipped ${e.tilt.toFixed(2)}`);
  }
});

const half = Math.atan(0.2875 * 1.1);
test('where Next stops, what the step is about is in front of the eye and close enough to see', () => {
  // How many must be there, how near, and whether the living or the dead are meant.
  const SUBJECT = { 11: [['matchlocks'], 3, 45], 27: [['elephants'], 3, 32], 41: [['elephants'], 3, 40], 57: [['flankRight'], 5, 30], 89: [['lodiCentre', 'sultan'], 8, 26, 'dead'], 100: [['babur', 'centre'], 8, 26] };
  assert.deepEqual(STOPS, Object.keys(SUBJECT).map(Number));
  for (const t of STOPS) {
    const [ids, least, near, dead] = SUBJECT[t], e = eyeAt(t), seen = people(ids, t).filter(([x, z, alive]) => alive !== (dead === 'dead') && Math.abs(aside(e, x, z)) < half && Math.hypot(x - e.x, z - e.z) < near).length;
    assert.ok(seen >= least, `at ${t}s ${seen} of ${ids} are in the picture`);
  }
});

test('Babur, his guns and the Sultan each have their time in the picture', () => {
  const inside = (id, t, near) => people([id], t).some(([x, z]) => { const e = eyeAt(t); return Math.abs(aside(e, x, z)) < half && Math.hypot(x - e.x, z - e.z) < near; });
  for (const t of [13, 16, 19]) assert.ok(inside('babur', t, 9), `Babur at ${t}s`);
  for (const t of [59, 61, 63]) assert.ok(inside('aliQuli', t, 12), `Ali Quli’s guns at ${t}s`);
  for (const t of [77, 82, 88]) assert.ok(inside('sultan', t, 20), `the Sultan at ${t}s`);
});

test('nobody stands in the reader’s face', () => {
  for (let t = 0; t <= DURATION; t++) { const e = eyeAt(t); for (const u of army) for (const [x, z, alive, big] of people([u.id], t)) if (alive && Math.abs(aside(e, x, z)) < 0.32 && Math.hypot(x - e.x, z - e.z) < (big ? 5 : 2.3)) assert.fail(`${u.id} is ${Math.hypot(x - e.x, z - e.z).toFixed(1)} away at ${t}s`); }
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

test('Babur’s men wear warm colours and the Sultan’s cool ones, on the coat and on the horse', () => {
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), warmth = (hex) => { const [r, , b] = rgb(hex); return r - b; };
  for (const kind of ['archer', 'babur', 'matchlock', 'gunner', 'drummer']) for (const l of LOOKS[kind]) { assert.ok(warmth(l.coat) > 60, `${kind} ${l.coat}`); const cloth = l.cloth || l.bard; if (cloth) assert.ok(warmth(cloth) > 60, `${kind} horse ${cloth}`); }
  for (const kind of ['afghan', 'foot', 'sultan', 'elephant', 'crew']) for (const l of LOOKS[kind]) { assert.ok(warmth(l.coat) < 45, `${kind} ${l.coat}`); const cloth = l.cloth || l.bard; if (cloth) assert.ok(warmth(cloth) < 45, `${kind} mount ${cloth}`); }
  const { data, wide, tall } = dyeTable(); assert.equal(data.length, wide * tall * 4); assert.equal(tall, Object.values(LOOKS).flat().length);
});
