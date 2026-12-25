// What moves in the Siege of Malta's usual picture, and why: nothing here may claim more than battle.js does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy, poseAt } from '../public/js/engine/timeline.js';
import { UNITS, BATTERIES, DURATION } from '../public/js/malta/battle.js';
import { DO, stepTable, stepsAt } from '../public/js/malta/limbs.js';
import { HITS, RUINS, TOPS, buildWorks, stands } from '../public/js/malta/works.js';
import { ASSAULTS, makeCrowd } from '../public/js/malta/crowd.js';
import { GUNS, sinceShot } from '../public/js/malta/smoke.js';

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
