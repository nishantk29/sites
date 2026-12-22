import test from 'node:test';
import assert from 'node:assert/strict';
import { generate, countSolutions, holds, adjacency, CELLS, LEVELS, utcDay } from '../public/js/engine.js';
import { makeCtx, clueState, holdsFull, conflicts, clueTargets, candidates, hint, summary } from '../public/js/clues.js';
import { TUTORIAL, STEPS } from '../public/js/tutorial.js';

const T = makeCtx(TUTORIAL); // Ada = 0, Bram = 1; rooms are the three rows: Library, Kitchen, Cellar
const st = (i, cells) => clueState(TUTORIAL.clues[i], cells, T);

test('the guided puzzle has exactly one answer', () => {
  const sols = [];
  for (let a = 0; a < 9; a++) for (let b = 0; b < 9; b++) {
    if (a === b || ((a / 3) | 0) === ((b / 3) | 0) || a % 3 === b % 3) continue;
    if (TUTORIAL.clues.every((c) => holdsFull(c, [a, b], T))) sols.push([a, b]);
  }
  assert.deepEqual(sols, [TUTORIAL.solution]);
  assert.equal(candidates(TUTORIAL.clues, [null, null], T).length, 1);
});

test('a clue is open until its suspects are placed, then holds or breaks', () => {
  assert.equal(st(0, [null, null]).state, 'open');
  assert.equal(st(0, [4, null]).state, 'ok');
  const bad = st(0, [0, null]);
  assert.equal(bad.state, 'broken');
  assert.match(bad.why, /Ada must be in the Kitchen, but is in the Library/);
  assert.equal(st(1, [4, null]).state, 'broken');
  assert.match(st(1, [4, null]).why, /outside wall/);
  assert.equal(st(1, [3, null]).state, 'ok');
});

test('relative clues explain which way round they are wrong', () => {
  const above = (cells) => st(3, cells);
  assert.equal(above([null, null]).state, 'open');
  assert.equal(above([3, 2]).state, 'ok');       // Bram row 1, Ada row 2
  const wrong = above([3, 8]);                    // Bram below Ada
  assert.equal(wrong.state, 'broken');
  assert.match(wrong.why, /Ada|Bram/);
  assert.equal(wrong.why, 'Bram must be above Ada, but Bram is below Ada.');
  assert.match(above([2, 5]).why, /same row|below/); // different row but still wrong: Ada row 1
});

test('a clue breaks early when no placement of the rest could save it', () => {
  // Bram must be above Ada: Ada in the first row is already impossible.
  const c = TUTORIAL.clues[3];
  assert.equal(clueState(c, [0, null], T).state, 'broken');
  assert.match(clueState(c, [0, null], T).why, /first row/);
  assert.equal(clueState(c, [null, 8], T).state, 'broken');
});

test('suspects sharing a row or column are flagged with a plain reason', () => {
  const r = conflicts([3, 5], T);
  assert.deepEqual([...r.cells].sort(), [3, 5]);
  assert.match(r.notes[0], /Ada and Bram share row 2/);
  assert.equal(conflicts([3, 2], T).cells.size, 0);
});

test('clues light up what they talk about', () => {
  assert.deepEqual(clueTargets(TUTORIAL.clues[2], [null, null], T).cols, [2]);
  assert.deepEqual(clueTargets(TUTORIAL.clues[0], [null, null], T).cells, [3, 4, 5]);
  assert.equal(clueTargets(TUTORIAL.clues[1], [null, null], T).cells.length, 8); // every square except the centre
});

test('clue state agrees with the engine on full placements', () => {
  for (const day of ['2026-12-01', '2026-12-02', '2026-12-03']) {
    const p = generate(`daily:${day}`), ctx = makeCtx(p), adj = adjacency(p.rooms);
    for (let k = 0; k < 14400; k += 311) {
      const cells = Array.from(CELLS.subarray(k * 5, k * 5 + 5));
      for (const c of p.clues) {
        const s = clueState(c, cells, ctx).state;
        assert.equal(s === 'ok', holds(c, CELLS, k * 5, p.rooms, adj), `${c.t} ${k}`);
        assert.equal(holdsFull(c, cells, ctx), holds(c, CELLS, k * 5, p.rooms, adj));
      }
    }
  }
});

test('the real solution makes every clue hold', () => {
  for (const level of LEVELS) {
    const p = generate('daily:2026-12-05', level), ctx = makeCtx(p);
    const sum = summary(p.clues, p.solution, ctx);
    assert.equal(sum.ok, p.clues.length, level);
    assert.equal(sum.broken, 0);
  }
});

test('every difficulty still has exactly one answer, and Hard is the original puzzle', () => {
  for (const seed of ['daily:2026-12-05', 'practice:3', 'practice:9']) {
    for (const level of LEVELS) {
      const p = generate(seed, level);
      assert.equal(countSolutions(p.rooms, p.clues), 1, `${seed} ${level}`);
      if (level === 'easy') {
        assert.equal(p.clues.filter((c) => c.t === 'at').length, 2);
        assert.ok(p.clues.every((c) => ['at', 'in', 'notin', 'row', 'col', 'wall', 'nowall'].includes(c.t)));
      }
      if (level === 'medium') assert.ok(p.clues.every((c) => c.t !== 'count'));
    }
    const hard = generate(seed), same = generate(seed, 'hard');
    assert.deepEqual(hard, same);
  }
});

test('hints explain a forced square, and warn when a placement cannot be right', () => {
  const h1 = hint(TUTORIAL.clues, [null, null], TUTORIAL);
  assert.equal(h1.kind, 'cell');
  assert.match(h1.text, /only one square left/);
  const wrong = hint(TUTORIAL.clues, [4, null], T);
  assert.equal(wrong.kind, 'wrong');
  assert.match(wrong.text, /Ada/);
  const done = hint(TUTORIAL.clues, [3, 2], T);
  assert.equal(done.kind, 'done');
  const p = generate('daily:2026-12-05'), ctx = makeCtx(p);
  const h5 = hint(p.clues, Array(5).fill(null), ctx);
  assert.ok(['cell', 'narrow'].includes(h5.kind));
  assert.ok(h5.cells.length >= 1 && h5.text.length > 20);
});

test('tutorial steps advance in order as the player acts', () => {
  assert.equal(STEPS[0].done([null, null], {}, false, false), false);
  assert.equal(STEPS[0].done([4, null], {}, false, false), true);
  assert.equal(STEPS[1].done([4, null], {}, false, false), false);
  assert.equal(STEPS[1].done([3, null], {}, false, false), true);
  assert.equal(STEPS[2].done([3, null], { clueTapped: true }, false, false), true);
  assert.equal(STEPS[3].done([3, 2], {}, true, false), true);
});
