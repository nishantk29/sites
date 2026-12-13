import assert from 'node:assert/strict';
import test from 'node:test';
import { generate, dailySeed, countSolutions, rng, neighbors, checkMove, isSolved, nextStreak, shareText, dayDiff, rate } from '../public/js/engine.js';

const DAYS = ['2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'];

test('engine determinism: the same date gives the same puzzle, and different dates differ', () => {
  const a = generate(dailySeed('2026-12-13'));
  const b = generate(dailySeed('2026-12-13'));
  assert.deepEqual(a, b);
  const seen = new Set(DAYS.map((d) => JSON.stringify(generate(dailySeed(d)).clues)));
  assert.ok(seen.size > 1, 'dates should not all share one puzzle');
});

test('rng is a stable sequence for a fixed seed', () => {
  const r = rng(42);
  const first = [r(), r(), r()];
  const again = rng(42);
  assert.deepEqual([again(), again(), again()], first);
  assert.ok(first.every((x) => x >= 0 && x < 1));
});

test('every generated puzzle is a full path with its clues on the right cells', () => {
  for (const d of DAYS) {
    const p = generate(dailySeed(d));
    assert.equal(p.solution.length, 25);
    assert.equal(new Set(p.solution).size, 25, 'every cell once');
    p.solution.forEach((cell, k) => {
      if (k > 0) assert.ok(neighbors(p.solution[k - 1]).includes(cell), 'steps are adjacent');
      if (p.clues[cell]) assert.equal(p.clues[cell], k + 1, 'clue matches its step');
    });
    assert.equal(p.clues[p.solution[0]], 1, 'start is shown');
    assert.equal(p.clues[p.solution[24]], 25, 'end is shown');
    assert.equal(p.givens, p.clues.filter(Boolean).length);
  }
});

test('uniqueness solver: every generated puzzle has exactly one solution', () => {
  for (const d of DAYS) {
    const p = generate(dailySeed(d));
    const r = countSolutions(5, p.clues, 2);
    assert.equal(r.limited, false);
    assert.equal(r.count, 1, `${d} should have one solution`);
  }
});

test('uniqueness solver: a puzzle with only the two ends shown has more than one solution', () => {
  const clues = new Array(25).fill(0);
  clues[0] = 1;
  clues[24] = 25;
  assert.equal(countSolutions(5, clues, 2).count, 2);
});

test('uniqueness solver respects the node budget and reports it', () => {
  const clues = new Array(25).fill(0);
  clues[0] = 1;
  const r = countSolutions(5, clues, 2, 50);
  assert.equal(r.limited, true);
});

test('difficulty rating follows the number of givens', () => {
  assert.equal(rate(9), 'Easy');
  assert.equal(rate(7), 'Medium');
  assert.equal(rate(6), 'Hard');
});

test('checkMove and isSolved accept only the intended path', () => {
  const p = generate(dailySeed('2026-12-13'));
  const path = [];
  for (const cell of p.solution) {
    const r = checkMove(p, path, cell);
    assert.equal(r.ok, true, `step ${path.length + 1} should be allowed`);
    path.push(cell);
  }
  assert.equal(isSolved(p, path), true);
  assert.equal(checkMove(p, [], p.solution[1]).ok, false, 'a path starts on 1');
});

test('the daily seed moves with the UTC date', () => {
  assert.equal(dayDiff('2026-12-13', '2026-12-15'), 2);
  assert.notEqual(dailySeed('2026-12-13'), dailySeed('2026-12-14'));
});

test('streak: consecutive days grow it, a gap resets it, the same day does not double-count', () => {
  let s = nextStreak(null, '2026-12-13');
  assert.equal(s.count, 1);
  s = nextStreak(s, '2026-12-14');
  assert.equal(s.count, 2);
  assert.equal(nextStreak(s, '2026-12-14').count, 2);
  s = nextStreak(s, '2026-12-16');
  assert.equal(s.count, 1);
  assert.equal(s.best, 2);
});

test('share text is spoiler-free: no path and no clue layout', () => {
  const p = generate(dailySeed('2026-12-13'));
  const text = shareText({ puzzleNo: 1, difficulty: p.difficulty, seconds: 83, streak: 3 });
  assert.match(text, /Number path #1 \(Easy\): solved in 1:23/);
  assert.match(text, /Streak: 3 days/);
  assert.doesNotMatch(text, /\d+,\d+|[→↓←↑]/);
  assert.equal(text.split('\n').length, 3);
  assert.doesNotMatch(text, /\b\d+(?:\s*[,\-]\s*\d+){3,}/, 'no run of numbers that could be a path');
});
