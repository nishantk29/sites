// "Fire on the water" as cut lacquer (public/js/red-cliffs/qiangjin.js): the gold must follow the battle's own numbers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { whole } from '../public/js/engine/parts.js';
import { buildArmy, poseAt } from '../public/js/engine/timeline.js';
import { UNITS } from '../public/js/red-cliffs/battle.js';
import { spread, layoutFor, engrave, boatsAt, LIT } from '../public/js/red-cliffs/qiangjin.js';
import { NEVER, STRIDE, KIND } from '../public/js/red-cliffs/engrave.js';

const army = buildArmy(UNITS, 208), fire = spread(army), fleet = army.find((u) => u.id === 'caoFleet');
const sizes = { phone: [390, 344], small: [375, 220], laptop: [860, 740], side: [800, 390] };

test('no ship is cut before the fire ships reach the row, and the first cut is where they touch', () => {
  assert.ok(fire.reach > LIT && fire.reach < 64, `they reach the row at ${fire.reach}`);
  let first = [NEVER, 0];
  for (let x = fire.x0 + 0.1; x < fire.x1; x += 0.5) { const at = fire.at(x); assert.ok(at >= fire.reach); if (at < first[0]) first = [at, x]; }
  assert.ok(Math.min(...fire.touch.map((x) => Math.abs(x - first[1]))) < 1, 'the fire starts at a fire ship');
});

test('the gold spreads outwards along the row and never jumps a gap', () => {
  const far = (x) => Math.min(...fire.touch.map((tx) => Math.abs(x - tx)));
  for (let x = fire.x0 + 1; x < fire.x1 - 1; x += 1) for (const y of [x - 0.9, x + 0.9]) if (far(y) > far(x) + 0.5) assert.ok(fire.at(y) >= fire.at(x), `at ${x}`);
});

test('the share of the row that is alight is the share of the fleet the battle has lost', () => {
  const whole = poseAt(fleet.keys, LIT).alive;
  for (const t of [64, 66, 70, 73.9]) {
    let lit = 0, n = 0;
    for (let x = fire.x0 + 0.13; x < fire.x1; x += 0.26) { n++; if (fire.at(x) <= t) lit++; }
    const lost = 1 - poseAt(fleet.keys, t + 1).alive / whole;
    assert.ok(Math.abs(lit / n - lost) < 0.03, `at ${t}: ${lit / n} alight, ${lost} lost`);
  }
});

for (const [name, [w, h]] of Object.entries(sizes)) test(`${name}: the row fills the picture, and a phone has fewer, bigger hulls`, () => {
  const lay = layoutFor(w, h), cut = whole(engrave(lay, army, 0.2));
  assert.ok(lay.hulls >= 5 && lay.hulls <= 9);
  assert.ok(lay.hulls * lay.pitch > lay.W * 0.9, 'bow to stern from side to side');
  assert.ok(lay.s * lay.unit * 32 >= 60, 'a hull is at least 60 points long');
  assert.equal(cut.row.length, lay.hulls);
  assert.ok(cut.data.length / STRIDE < 110000, `${cut.data.length / STRIDE} corners`);
  assert.ok(cut.data.every(Number.isFinite));
  // Hulls catch in order of their distance from the fire ships, and some are still red when the chapter ends.
  const alight = cut.row.filter((hull) => hull.t < 74).length;
  assert.ok(alight >= 2 && alight < lay.hulls, `${alight} of ${lay.hulls} alight by the end`);
  // Only Cao Cao's ships, his camp and the flames are ever cut; the allies' lines carry no time of their own in the row.
  const [from, count] = cut.parts.row;
  for (let i = from; i < from + count; i++) assert.notEqual(cut.data[i * STRIDE + 5], KIND.ALLY);
});

test('the fire ships run in to the row and their crews drop back towards the viewer', () => {
  const lay = layoutFor(860, 740), cut = whole(engrave(lay, army, 0.2)), unit = army.find((u) => u.id === 'fireShips');
  for (const i of lay.boats) {
    const f = unit.figures[i], start = boatsAt(lay, cut, unit, f, 60), hit = boatsAt(lay, cut, unit, f, 64), late = boatsAt(lay, cut, unit, f, 66);
    assert.ok(start.ship[1] > hit.ship[1] + 10, 'the ship closes on the row');
    assert.ok(hit.ship[1] < lay.water + 28 * lay.s, 'and lies against it, or against the rank ahead');
    assert.ok(late.crew[1] > start.crew[1], 'the crew falls behind');
  }
});
