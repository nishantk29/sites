import assert from 'node:assert/strict';
import test from 'node:test';
import { generate, countSolutions, holds, adjacency, isSolved, utcDay, LEVEL, CELLS, PLACEMENTS, clueText } from '../public/js/engine.js';

const DAYS = Array.from({ length: 60 }, (_, i) => utcDay(new Date(Date.UTC(2026, 11, 13) + i * 86400000)));

test('determinism: the same seed gives the same puzzle every time', () => {
  const a = generate('daily:2026-12-13');
  const b = generate('daily:2026-12-13');
  assert.deepEqual(a, b);
  assert.notDeepEqual(generate('daily:2026-12-14').solution, a.solution);
});

test('UTC date key is the calendar date in UTC', () => {
  assert.equal(utcDay(new Date('2026-12-13T23:30:00-05:00')), '2026-12-14');
});

test('every puzzle has exactly one solution (independent backtracking solver)', () => {
  for (const day of DAYS) {
    const p = generate(`daily:${day}`);
    assert.equal(countSolutions(p.rooms, p.clues), 1, day);
  }
});

test('the stored solution satisfies every clue, and the placement is a permutation', () => {
  for (const day of DAYS.slice(0, 20)) {
    const p = generate(`daily:${day}`);
    const adj = adjacency(p.rooms);
    assert.equal(new Set(p.solution.map((c) => Math.floor(c / 5))).size, 5, 'rows');
    assert.equal(new Set(p.solution.map((c) => c % 5)).size, 5, 'columns');
    for (const c of p.clues) assert.ok(holds(c, p.solution, 0, p.rooms, adj), JSON.stringify(c));
  }
});

test('clues are short and make sense: 3 to 14 clues, text for each, every room has five cells', () => {
  for (const day of DAYS.slice(0, 30)) {
    const p = generate(`daily:${day}`);
    assert.ok(p.clues.length >= 3 && p.clues.length <= 14, `${p.clues.length} clues`);
    assert.equal(p.text.length, p.clues.length);
    for (const t of p.text) assert.match(t, /[.]$/);
    for (let r = 0; r < 5; r++) assert.equal(p.rooms.filter((x) => x === r).length, 5);
  }
});

test('difficulty is one of direct, linked, counting and matches the highest clue kind needed', () => {
  const seen = new Set();
  for (const day of DAYS) {
    const p = generate(`daily:${day}`);
    assert.ok(['direct', 'linked', 'counting'].includes(p.difficulty));
    seen.add(p.difficulty);
    const maxLevel = Math.max(...p.clues.map((c) => LEVEL[c.t]));
    if (p.difficulty === 'counting') assert.equal(maxLevel, 3);
    if (p.difficulty === 'linked') assert.equal(maxLevel, 2);
  }
  assert.ok(seen.has('linked') || seen.has('counting'));
});

test('placements enumerate 5 factorial squared, each with five distinct cells', () => {
  assert.equal(PLACEMENTS, 14400);
  for (let k = 0; k < PLACEMENTS; k += 997) {
    const cells = Array.from(CELLS.subarray(k * 5, k * 5 + 5));
    assert.equal(new Set(cells).size, 5);
  }
});

test('the checker accepts only the exact placement', () => {
  const p = generate('daily:2026-12-13');
  const marks = Array(25).fill(null);
  p.solution.forEach((cell, s) => { marks[cell] = s; });
  assert.equal(isSolved(p, marks), true);
  const wrong = marks.slice();
  const off = wrong.findIndex((x) => x != null);
  wrong[off] = null;
  assert.equal(isSolved(p, wrong), false);
});

test('clue text uses the suspect and room names', () => {
  assert.equal(clueText({ t: 'in', a: 0, v: 1 }, ['Ada', 'Bram', 'Cy', 'Dorrie', 'Ezra'], ['Attic', 'Cellar', 'Gallery', 'Scullery', 'Boathouse']), 'Ada is in the Cellar.');
});
