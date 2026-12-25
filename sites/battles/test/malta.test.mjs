import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy, poseAt, place, chapterAt } from '../public/js/engine/timeline.js';
import { UNITS, CHAPTERS, DURATION, MEN_PER_FIGURE, SHIPS_PER_GALLEY, BATTERIES, NIGHTS, RUIN, dateAt, dayAt, ruinAt, nightAt } from '../public/js/malta/battle.js';
import { isLand, keepTo } from '../public/js/malta/harbour.js';
import { TOKENS, tokenAt } from '../public/js/malta/island.js';

const army = buildArmy(UNITS);
const unit = (id) => army.find((u) => u.id === id);
const standing = (id, t) => unit(id).figures.filter((f) => f.falls > t).length;
const at = (id, t) => poseAt(unit(id).keys, t);
const shown = (u, t) => !u.show || u.show.some(([a, b]) => t >= a && t <= b);
const near = (a, [x, z]) => Math.hypot(a.x - x, a.z - z);
const ELMO = [23.6, -42.6], CASTILE = [47, 15], MICHAEL = [24, 24];

test('every unit is at a finite place inside the picture while it is shown, and far away when it is not', () => {
  for (const u of army) for (let t = 0; t <= DURATION; t += 0.5) {
    const pose = poseAt(u.keys, t);
    if (!shown(u, t)) { assert.ok(pose.z > 1000, `${u.id} should be gone at ${t}s`); continue; }
    if (u.id === 'fleet' && t < 15) continue; // it sails out of the picture's edge on purpose, and fades there
    for (const f of u.figures) {
      const [x, z] = place(pose, f.u, f.v);
      assert.ok(Math.abs(x) <= 95 && Math.abs(z) <= 90, `${u.id} at ${t}s is out of the picture: ${x}, ${z}`);
    }
  }
});

test('ships keep to the water and men who do not cross by boat keep to the land', () => {
  const out = [0, 0];
  for (const u of army) {
    if (u.ferry) continue;
    for (let t = 0; t <= DURATION; t++) {
      if (!shown(u, t)) continue;
      const pose = poseAt(u.keys, t);
      for (const f of u.figures) {
        const [x, z] = place(pose, f.u, f.v);
        if (Math.abs(x) > 72 || Math.abs(z) > 68) continue;
        keepTo(u.afloat ? -1 : 1, x, z, u.afloat ? 1.7 : 0.8, out);
        assert.equal(isLand(out[0], out[1]), !u.afloat, `${u.id} at ${t}s is on the wrong side of the shore: ${x}, ${z}`);
      }
    }
  }
});

test('keys run forwards in time and ten chapters cover the whole siege', () => {
  for (const u of army) u.keys.reduce((a, b) => (assert.ok(b.t > a.t, u.id), b));
  CHAPTERS.reduce((a, b) => (assert.ok(b.t > a.t), b));
  assert.equal(CHAPTERS[0].t, 0);
  assert.equal(chapterAt(CHAPTERS, DURATION), 9);
  for (const c of CHAPTERS) for (const id of c.focus) assert.ok(unit(id)?.label, `${id} has a name to show`);
});

test('the calendar only runs forwards and lands on the days the accounts give', () => {
  for (let t = 0; t < DURATION; t += 0.5) assert.ok(dayAt(t + 0.5) >= dayAt(t));
  assert.equal(dateAt(0), '18 May');
  assert.equal(dateAt(65), '23 June'); // St Elmo falls
  assert.equal(dateAt(95), '15 July'); // the attack on Senglea by land and water
  assert.equal(dateAt(113), '7 August'); // the double assault
  assert.equal(dateAt(122), '18 August'); // the breach at Castile
  assert.equal(dateAt(141), '7 September'); // the relief lands
  assert.equal(dateAt(DURATION), '13 September');
});

test('St Elmo is stormed and its garrison lost before the fleet moves into Marsamxett', () => {
  assert.ok(near(at('janissaries', 64), ELMO) < 7);
  assert.equal(standing('elmo', 68), 0);
  assert.ok(near(at('fleet', 65), [-13, -43]) > 1000, 'the fleet is not in the harbour yet');
  assert.ok(near(at('fleet', 77), [-13, -43]) < 2);
});

test('the turning points: Senglea, the riders at the camp, and the breach', () => {
  assert.ok(near(at('hasan', 97), MICHAEL) < 6);
  assert.ok(standing('tenBoats', 99) <= 1, 'nine of the ten boats are sunk');
  assert.ok(near(at('mdina', 116), [-46, 52]) < 3, 'the riders are in the camp');
  assert.ok(near(at('janissaries', 118), MICHAEL) > 12, 'and the assault has fallen back');
  assert.ok(near(at('janissaries', 129), CASTILE) < 8);
  assert.ok(ruinAt('castile', 124) > 0.9);
});

test('by the end the besiegers are off the island, their fleet is sailing away, and the defenders still hold both towns', () => {
  for (const u of army.filter((u) => u.side === 'ottoman' && u.id !== 'fleet')) assert.ok(at(u.id, DURATION).z > 1000, u.id);
  const last = at('fleet', DURATION), before = at('fleet', DURATION - 4);
  assert.ok(near(last, ELMO) > 40 && near(last, ELMO) > near(before, ELMO) + 8, 'the fleet is out at sea and still going');
  assert.ok(standing('birgu', DURATION) > 0 && standing('senglea', DURATION) > 0);
});

test('the numbers in the picture match what the page says', () => {
  const men = (side, t) => army.filter((u) => u.side === side && !['boats', 'tenBoats', 'fleet'].includes(u.id)).reduce((n, u) => n + standing(u.id, t), 0) * MEN_PER_FIGURE;
  assert.equal(unit('fleet').figures.length * SHIPS_PER_GALLEY, 170);
  const [came, left] = [men('ottoman', -1), men('ottoman', DURATION)];
  assert.ok(Math.abs(came - 23000) <= 500, `besiegers ${came}`);
  assert.ok(Math.abs(came - left - 11000) <= 500, `fallen ${came - left}`);
  assert.ok(Math.abs(men('order', -1) - 8500) <= 500, `defenders ${men('order', -1)}`);
});

test('guns, nights and ruins run in order', () => {
  for (const b of BATTERIES) {
    assert.ok(isLand(b.x, b.z), `${b.id} stands on land`);
    for (const [a, z] of b.fire) assert.ok(a < z && a >= b.from && z <= b.until, b.id);
  }
  for (const [a, b, c, d] of NIGHTS) { assert.ok(a < b && b < c && c < d); assert.equal(nightAt((b + c) / 2), 1); assert.equal(nightAt(a - 1), 0); }
  for (const id in RUIN) for (let t = 0; t < DURATION; t++) assert.ok(ruinAt(id, t + 1) >= ruinAt(id, t) && ruinAt(id, t) <= 1, id);
});

test('marks on the island map stay on the map, and appear only when they should', () => {
  for (const k of TOKENS) {
    k.path.reduce((a, b) => (assert.ok(b[0] > a[0], k.id), b));
    for (const [, x, y] of k.path) assert.ok(x >= 0 && x <= 320 && y >= 0 && y <= 303, k.id);
  }
  assert.equal(tokenAt(TOKENS.find((k) => k.id === 'relief'), 100), null);
});

test('the same moment always looks the same', () => assert.deepEqual(buildArmy(UNITS), buildArmy(UNITS)));
