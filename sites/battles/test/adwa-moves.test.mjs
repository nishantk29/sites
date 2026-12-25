// How Adwa's figures move: rules worth keeping, asked of moves.js without drawing anything.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy } from '../public/js/engine/timeline.js';
import { UNITS, DURATION } from '../public/js/adwa/battle.js';
import { tables, unitMove, figureMove, STAND } from '../public/js/adwa/moves.js';
import { trails } from '../public/js/adwa/extras.js';
import { hour } from '../public/js/adwa/ground.js';

const army = buildArmy(UNITS, 1896), paced = tables(army, DURATION);
const at = (id, t) => { const i = army.findIndex((u) => u.id === id); return { unit: army[i], move: unitMove(army[i], paced[i], t) }; };

test('a unit that stands does not walk', () => {
  // The Shewan reserve waits in camp until the fourteenth second of the clock.
  const { unit, move } = at('shewa', 6);
  for (const f of unit.figures) {
    const m = figureMove(unit, f, move, 6, {});
    assert.equal(m.state, 'standing'); assert.equal(m.frame, STAND); assert.equal(m.lift, 0);
  }
});

test('a marching unit steps with the ground it covers, each man on his own beat', () => {
  const { unit, move } = at('albertone', 9);
  const frames = new Set(unit.figures.map((f) => figureMove(unit, f, move, 9, {})).map((m) => (assert.equal(m.state, 'walking'), m.frame)));
  assert.ok(frames.size > 1, 'the rank is not stamped: some are mid-step while others are not');
});

test('the dead stay where they fell, lying down', () => {
  const { unit } = at('dabormida', 0);
  const f = unit.figures.reduce((a, b) => (a.falls < b.falls ? a : b));
  const i = army.indexOf(unit), spots = [f.falls + 2, f.falls + 8, DURATION].map((t) => ({ ...figureMove(unit, f, unitMove(unit, paced[i], t), t, {}) }));
  for (const m of spots) { assert.equal(m.state, 'dead'); assert.ok(m.lean > 1.3); assert.equal(m.x, spots[0].x); assert.equal(m.z, spots[0].z); }
});

test('trodden ground is only left where a unit has been, and never before it', () => {
  const marks = trails(army, DURATION);
  assert.ok(marks.length > 50 && marks.length < 900, `${marks.length} marks`);
  assert.ok(marks.every((m, k) => m.t > 0 && (k === 0 || m.t >= marks[k - 1].t)));
});

test('the march is by night and the first fight comes with the dawn', () => {
  assert.equal(hour(0).night, 1); assert.ok(hour(12).night < 0.1); assert.ok(hour(10).dawn > 0.8);
  assert.equal(hour(60).dusk, 0); assert.ok(hour(110).dusk > 0.9);
});
