// What moves in the Siege of Malta's usual picture, and why: nothing here may claim more than battle.js does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy, poseAt } from '../public/js/engine/timeline.js';
import { UNITS, BATTERIES, DURATION, PACE, nightAt } from '../public/js/malta/battle.js';
import { DO, stepTable, stepsAt } from '../public/js/malta/limbs.js';
import { HITS, RUINS, TOPS, buildWorks, stands } from '../public/js/malta/works.js';
import { ASSAULTS, makeCrowd } from '../public/js/malta/crowd.js';
import { GUNS, layStones, makeSmoke, sinceShot } from '../public/js/malta/smoke.js';
import { makeScenes } from '../public/js/malta/scenes.js';
import { makeSteady } from '../public/js/malta/steady.js';
import { eyeAt } from '../public/js/malta/views.js';
import { BRAND } from '../public/js/malta/beasts.js';
import { carve } from '../public/js/malta/near.js';
import { TOWER } from '../public/js/malta/battle.js';

buildWorks(); // fills TOPS, the places along the walls
const army = buildArmy(UNITS), unit = (id) => army.find((u) => u.id === id);
const drawn = (t, clock = 0) => {
  const men = [], cast = { close: () => true, man: (kind, x, y, z, turn, size, what, beat, gait) => men.push({ kind, x, y, z, what, beat, gait }), prop() {}, puff() {}, glow() {}, blaze() {}, torch() {}, shot() {} };
  makeCrowd(army, cast)(t, clock); return men;
};

test('a unit that stands does not walk, and one that marches does', () => {
  const { keys } = unit('janissaries'), steps = stepTable(poseAt, keys, -1, 170);
  assert.equal(stepsAt(steps, 28).beat, stepsAt(steps, 35).beat, 'the janissaries stand before St Elmo from 27 to 36 s');
  assert.ok(stepsAt(steps, 21).beat - stepsAt(steps, 19).beat > 3, 'and march before that');
  for (let t = 0; t < DURATION; t += 0.5) { const a = stepsAt(steps, t).beat, b = stepsAt(steps, t + 0.5).beat; assert.ok(b >= a - 1e-3 && b - a < Math.PI * 2 * 2.2 * 0.5, `no more steps than legs can take at ${t}s`); }
});

test('the dead lie where they fell, though their unit moves on', () => {
  const lying = (t) => drawn(t).filter((m) => m.kind === 'janissary' && m.what === DO.dead).map((m) => `${m.x.toFixed(3)} ${m.z.toFixed(3)}`);
  const then = new Set(lying(117)), later = lying(121);
  assert.ok(then.size > 0);
  for (const place of then) assert.ok(later.includes(place), `${place} was moved`);
});

test('with the clock stopped the same moment is drawn the same, and the standing men do not walk', () => {
  assert.deepEqual(drawn(92, 0), drawn(92, 0));
  for (const m of drawn(105, 3).filter((m) => m.kind === 'janissary')) assert.equal(m.gait, 0);
});

test('walls break where the guns beat on them, and never mend', () => {
  const castile = RUINS.indexOf('castile'), [x, z] = HITS[castile];
  assert.ok(stands(castile, x, z, 0.95) < 0.35, 'the breach at Castile is open after the mine');
  assert.equal(stands(castile, x, z, 0), 1);
  for (const p of Object.values(TOPS).flat()) for (let r = 0; r < 1; r += 0.1) assert.ok(stands(p.group, p.x, p.z, r + 0.1) <= stands(p.group, p.x, p.z, r) + 1e-9);
  for (const a of ASSAULTS) assert.ok(TOPS[a.wall].length > 10 && a.units.every(unit), a.wall);
});

test('guns fire only inside the spans the battle gives them', () => {
  for (const g of GUNS) for (let t = 0; t < DURATION; t += 0.7) {
    const age = sinceShot(g, t, t * 1.3); if (age === 99) continue;
    assert.ok(BATTERIES.find((b) => b.id === g.b.id).fire.some(([a, b]) => t - age >= a && t - age <= b), `${g.b.id} at ${t}s`);
  }
});

test('nobody near the reader jumps from one job, place or facing to another, and nobody sprints past him', () => {
  layStones();
  const steady = makeSteady(), e = {}, most = { place: 0.3, turn: 0.32, gait: 0.35, job: 0.12, fall: 0.35 }; let men, was = new Map(), leg = -1, clock = 0, seen = 0, changes = 0;
  const no = () => {}, far = (x, z) => Math.hypot(x - e.x, z - e.z), cast = { close: (x, z, d) => far(x, z) < Math.min(d, 26), depth: far, prop: no, puff: no, glow: no, blaze: no, torch: no, shot: no,
    man(kind, x, y, z, turn, size, what, beat, gait, { id = 0, fall = 0 } = {}) {
      const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz); if (!id || kind === 'rider' || kind === 'bearer' || d > 20 || (dx * Math.sin(e.look) + dz * Math.cos(e.look)) / d < 0.7) return;
      const m = steady.man(id, x, y, z, turn, what, beat, gait); men.set(`${kind} ${id}`, { x: m.x, z: m.z, turn: m.turn, gait: m.gait, what, old: m.old, mix: m.mix, fall });
    } };
  const people = makeCrowd(army, cast), scenes = makeScenes(cast), smoke = makeSmoke(cast), share = (m, job) => (m.what === job ? 1 - m.mix : 0) + (m.old === job ? m.mix : 0);
  for (const [from, to] of [[10.6, 27], [38.6, 41.4], [48, 58], [60, 69], [92, 95], [103, 118], [119, 156]]) {
    was = new Map();
    for (let t = from; t < to; t += (PACE.find((p) => t >= p.t0 && t < p.t1)?.rate ?? 1) / 30) {
      clock += 1 / 30; eyeAt(t, e); men = new Map(); steady.begin(t, clock); people(t, clock); scenes(t, clock, nightAt(t)); smoke(t, clock); seen += men.size;
      if (e.leg !== leg) { was = new Map(); leg = e.leg; }
      for (const [who, b] of men) {
        const a = was.get(who); if (!a) continue; if (a.what !== b.what) changes++;
        const by = { place: Math.hypot(a.x - b.x, a.z - b.z), turn: Math.abs(a.turn - b.turn), gait: Math.abs(a.gait - b.gait), job: Math.abs(share(a, b.what) - share(b, b.what)), fall: Math.abs(a.fall - b.fall) };
        for (const k in most) assert.ok(by[k] <= most[k], `${who} at ${t.toFixed(2)}s: ${k} changes by ${by[k].toFixed(2)} at once`);
      }
      was = men;
    }
  }
  assert.ok(seen > 5e4 && changes > 500, `${seen} men looked at, ${changes} changes of job`);
});

test('a man who walks is drawn where he is, not behind it, and one who is set down elsewhere runs there', () => {
  const steady = makeSteady(); let m;
  for (let i = 0; i < 90; i++) { steady.begin(i / 30, i / 30); m = steady.man(1, i < 30 ? 0 : ((i - 30) / 30) * 4, 0, 0, 0, DO.march, i, 1); }
  assert.ok(Math.abs(m.x - (59 / 30) * 4) < 0.05, `lags by ${((59 / 30) * 4 - m.x).toFixed(2)}`);
  let was = m.x, far = 0;
  for (let i = 90; i < 150; i++) { steady.begin(i / 30, i / 30); m = steady.man(1, 11, 0, 0, 0, DO.fight, i, 0); far = Math.max(far, Math.abs(m.x - was)); was = m.x; }
  assert.ok(far < 0.3 && Math.abs(m.x - 11) < 0.05, `${far.toFixed(2)} at once, ends at ${m.x.toFixed(2)}`);
});

test('a rider’s torch burns at the end of a stick he is holding', () => {
  const { v } = carve('bearer'); let top = null, hand = false;
  for (let i = 0; i < v.length; i += 12) {
    if (!top || v[i + 1] > top[1]) top = [v[i], v[i + 1], v[i + 2]];
    if (Math.hypot(v[i] - 0.13, v[i + 1] - 1.36, v[i + 2] + 0.19) < 0.06 && v[i + 10] === 17) hand = true;
  }
  assert.ok(Math.hypot(top[0] - BRAND[0], top[1] - BRAND[1], top[2] - BRAND[2]) < 0.05, `the stick ends at ${top.map((n) => n.toFixed(2))}`);
  assert.ok(hand, 'his hand is round it');
});
