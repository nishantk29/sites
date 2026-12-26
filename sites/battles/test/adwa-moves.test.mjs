// How Adwa's figures move: rules worth keeping, asked of moves.js without drawing anything.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy } from '../public/js/engine/timeline.js';
import { UNITS, FOLK, DURATION } from '../public/js/adwa/battle.js';
import { tables, unitMove, unitMoves, figureMove, FALL } from '../public/js/adwa/moves.js';
import { trails } from '../public/js/adwa/extras.js';
import { hour } from '../public/js/adwa/ground.js';

const army = buildArmy(UNITS, 1896), paced = tables(army, DURATION);
const at = (id, t) => { const i = army.findIndex((u) => u.id === id); return { unit: army[i], moves: unitMoves(army[i], paced[i], t), later: unitMove(army[i], paced[i], t + 1) }; };

test('a unit that stands does not walk', () => {
  // The Shewan reserve waits in camp until the fourteenth second of the clock.
  const { unit, moves, later } = at('shewa', 6);
  assert.equal(moves[0].beat, later.beat, 'his legs count no steps');
  for (const f of unit.figures) {
    const m = figureMove(unit, f, moves, 6, {});
    assert.equal(m.state, 'standing'); assert.equal(m.go, 0); assert.equal(m.down, 0); assert.equal(m.flash, 0);
  }
});

test('a marching unit steps with the ground it covers, each man on his own beat', () => {
  const { unit, moves, later } = at('albertone', 9), now = moves[0];
  assert.ok(Math.abs((later.path - now.path) / (later.beat - now.beat) - now.stride) < now.stride * 0.1, 'one stride of the legs is one stride of ground');
  const steps = unit.figures.map((f) => { const m = figureMove(unit, f, moves, 9, {}); assert.equal(m.state, 'walking'); return (((m.move.beat + f.phase / (Math.PI * 2)) % 1) + 1) % 1; });
  for (let k = 0; k < 4; k++) assert.ok(steps.some((s) => Math.floor(s * 4) === k), 'the rank is not stamped: at any moment some are in every quarter of the step');
});

test('the dead stay where they fell, lying down', () => {
  const { unit } = at('dabormida', 0);
  const f = unit.figures.reduce((a, b) => (a.falls < b.falls ? a : b));
  const i = army.indexOf(unit), spots = [f.falls + 2, f.falls + 8, DURATION].map((t) => ({ ...figureMove(unit, f, unitMoves(unit, paced[i], t), t, {}) }));
  for (const m of spots) { assert.equal(m.state, 'dead'); assert.ok(m.lean > 1.3); assert.equal(m.x, spots[0].x); assert.equal(m.z, spots[0].z); }
});

test('a shot goes off from men who stand and fight, never from the dead or from people who carry no weapon', () => {
  const people = [...army, ...buildArmy(FOLK, 7)], tempo = tables(people, DURATION); let shots = 0;
  for (let t = 0; t <= DURATION; t += 0.5) people.forEach((unit, i) => {
    const moves = unitMoves(unit, tempo[i], t);
    for (const f of unit.figures) {
      const m = figureMove(unit, f, moves, t, {}); if (!m.flash && m.puff < 0) continue;
      shots++; assert.ok(t < f.falls && m.go < 0.3 && !['court', 'staff', 'water', 'captive'].includes(unit.kind), `${unit.id} at ${t}s`);
    }
  });
  assert.ok(shots > 500, `${shots} shots`);
});

test('in the evening the prisoners and the women with water have reached the camps, and nobody stirs among the fallen', () => {
  for (const unit of FOLK) { const last = unit.keys[unit.keys.length - 1]; assert.ok(last.t === DURATION && last.x < -28, unit.id); }
  const early = {}, late = {};
  army.forEach((unit, i) => { for (const f of unit.figures) {
    if (f.falls > 96) continue;
    figureMove(unit, f, unitMoves(unit, paced[i], 99), 99, early); figureMove(unit, f, unitMoves(unit, paced[i], DURATION), DURATION, late);
    assert.ok(early.x === late.x && early.z === late.z && early.down === 1 && late.down === 1, unit.id);
  } });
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
