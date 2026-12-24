import assert from 'node:assert/strict';
import test from 'node:test';
import { generate, solve, truth, nextDoor, statementText, isSolved, hint, utcDay, LEVELS } from '../public/js/engine.js';

const DAYS = Array.from({ length: 30 }, (_, i) => utcDay(new Date(Date.UTC(2026, 11, 13) + i * 86400000)));

test('determinism: the same seed gives the same puzzle every time', () => {
  assert.deepEqual(generate('daily:2026-12-13'), generate('daily:2026-12-13'));
  assert.notDeepEqual(generate('daily:2026-12-14').text, generate('daily:2026-12-13').text);
});

test('UTC date key is the calendar date in UTC', () => {
  assert.equal(utcDay(new Date('2026-12-13T23:30:00-05:00')), '2026-12-14');
});

test('every puzzle has exactly one answer, with only the liar saying false things', () => {
  for (const level of LEVELS) {
    for (const day of DAYS) {
      const p = generate(`daily:${day}`, level);
      const answers = solve(p, 3);
      assert.equal(answers.length, 1, `${level} ${day}`);
      assert.deepEqual(answers[0], p.solution);
      for (const st of p.statements) assert.equal(truth(st, p.solution.where, p.cols), st.by !== p.solution.liar);
      for (let s = 0; s < p.names.length; s++) {
        const said = p.statements.filter((st) => st.by === s).length;
        assert.ok(said >= 1 && said <= 2, `each suspect says one or two things (${said})`);
      }
      assert.equal(new Set(p.text.map((t, i) => `${p.statements[i].by}: ${t}`)).size, p.text.length);
      assert.equal(new Set(p.solution.where).size, p.names.length, 'one person to a room');
    }
  }
});

test('levels differ in people and rooms', () => {
  assert.deepEqual(LEVELS.map((l) => { const p = generate('x', l); return [p.names.length, p.roomNames.length]; }), [[4, 4], [5, 6], [6, 6]]);
});

test('rooms share a wall side by side or one above the other, never corner to corner', () => {
  assert.equal(nextDoor(0, 1, 3), true);
  assert.equal(nextDoor(0, 3, 3), true);
  assert.equal(nextDoor(0, 4, 3), false);
  assert.equal(nextDoor(2, 3, 3), false);
});

test('a statement is unknown until everyone in it is placed', () => {
  assert.equal(truth({ by: 0, t: 'next', a: 0, b: 1 }, [0, null], 2), null);
  assert.equal(truth({ by: 0, t: 'up', a: 0 }, [1, null], 2), true);
  assert.equal(truth({ by: 0, t: 'left', a: 0, b: 1 }, [2, 1], 2), true);
});

test('suspects speak of themselves as I and me', () => {
  const names = ['Ada', 'Bram'];
  assert.equal(statementText({ by: 0, t: 'up', a: 0 }, names, []), 'I was upstairs.');
  assert.equal(statementText({ by: 0, t: 'next', a: 0, b: 1 }, names, []), 'Bram and I were in rooms that share a wall.');
  assert.equal(statementText({ by: 1, t: 'left', a: 0, b: 1 }, names, []), 'Ada was further left than me.');
});

test('solved needs the right liar and everyone in the right room; hints get there', () => {
  const p = generate('daily:2026-12-13');
  const where = p.names.map(() => null);
  let steps = 0;
  for (let h = hint(p, where); h; h = hint(p, where)) {
    const there = where.indexOf(h.room);
    if (there !== -1) where[there] = null;
    where[h.suspect] = h.room;
    assert.ok(++steps <= p.names.length);
  }
  assert.equal(isSolved(p, where, p.solution.liar), true);
  assert.equal(isSolved(p, where, (p.solution.liar + 1) % p.names.length), false);
  assert.equal(isSolved(p, p.names.map(() => null), p.solution.liar), false);
});
