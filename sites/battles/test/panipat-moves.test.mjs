// Panipat's movement rules: the picture is a function of the battle's clock, a unit that stands does not walk,
// and the dead stay where they fell.
import test from 'node:test';
import assert from 'node:assert/strict';
import { UNITS, DURATION, MOMENT } from '../public/js/panipat/battle.js';
import { pathTable, pathAt, speedAt, horsePose, stepPose, matchlockPose, lieAt, lightAt, VOLLEY, PACE } from '../public/js/panipat/moves.js';
import { buildArmy } from '../public/js/engine/timeline.js';

const army = buildArmy(UNITS, 1526);
const unit = (id) => army.find((u) => u.id === id);

test('a unit that stands does not walk, and one that rides changes step with the ground it covers', () => {
  const centre = pathTable(unit('centre').keys, DURATION), van = pathTable(unit('lodiVan').keys, DURATION);
  assert.equal(speedAt(centre, 20), 0);
  for (const beat of [0, 0.3, 0.9]) { assert.equal(horsePose(speedAt(centre, 20), pathAt(centre, 20), beat), 'stand'); assert.equal(stepPose(0, 40, beat, PACE.foot), 0); }
  assert.match(horsePose(speedAt(van, 20), pathAt(van, 20), 0), /^gallop[01]$/);
  const seen = new Set();
  for (let t = 14; t < 26; t += 0.1) seen.add(horsePose(speedAt(van, t), pathAt(van, t), 0.5));
  assert.deepEqual([...seen].sort(), ['gallop0', 'gallop1']);
  assert.match(horsePose(0.4, 3, 0), /^walk[01]$/);
  assert.notEqual(horsePose(2, 5, 0), horsePose(2, 5, 0.5), 'two riders in one rank are out of step');
});

test('the dead stay where they fell', () => {
  const u = unit('lodiCentre'), f = u.figures.find((g) => g.falls < DURATION);
  assert.ok(f && f.falls > 0);
  const first = lieAt(u.keys, f, [0, 0]);
  assert.deepEqual(lieAt(u.keys, f, [0, 0]), first);
  assert.ok(first.every(Number.isFinite));
});

test('the matchlock men wait until the enemy is close, then load, blow and fire each in his own turn', () => {
  for (let i = 0; i < 14; i++) assert.notEqual(matchlockPose(10, i).does, 'matchlock');
  assert.ok(VOLLEY.from <= MOMENT.from && VOLLEY.to >= MOMENT.to);
  const at50 = new Set(Array.from({ length: 14 }, (_, i) => matchlockPose(50, i).does));
  assert.deepEqual([...at50].sort(), ['blow', 'load', 'matchlock']);
  assert.equal(matchlockPose(VOLLEY.from, 0).turn, 0);
});

test('the light goes from early morning to hard noon and no further', () => {
  const dawn = lightAt(0), noon = lightAt(76);
  assert.ok(dawn[2] < dawn[0] && noon.every((v, i) => v >= dawn[i]));
  assert.deepEqual(lightAt(100), noon);
});
