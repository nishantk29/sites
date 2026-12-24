import assert from 'node:assert/strict';
import test from 'node:test';
import { generate, dailySeed, solve, rng, neighbors, checkMove, isSolved, hint, nextStreak, shareText, dayDiff, edgeKey, randomPath, hashString, LEVELS } from '../public/js/engine.js';

const DAYS = ['2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'];

test('engine determinism: the same date gives the same puzzle, and different dates differ', () => {
  assert.deepEqual(generate(dailySeed('2026-12-13')), generate(dailySeed('2026-12-13')));
  assert.equal(new Set(DAYS.map((d) => generate(dailySeed(d)).shapes.join(''))).size, DAYS.length);
});

test('rng is a stable sequence for a fixed seed', () => {
  const r = rng(42);
  const first = [r(), r(), r()];
  const again = rng(42);
  assert.deepEqual([again(), again(), again()], first);
  assert.ok(first.every((x) => x >= 0 && x < 1));
});

test('the shuffled path covers every square once in single steps, at every size', () => {
  for (const size of [5, 6, 7]) {
    for (let i = 0; i < 40; i++) {
      const path = randomPath(size, rng(hashString(`p${size}-${i}`)));
      assert.equal(new Set(path).size, size * size);
      for (let k = 1; k < path.length; k++) assert.ok(neighbors(path[k - 1], size).includes(path[k]), `step ${k + 1}`);
    }
  }
});

test('every puzzle steps circle, triangle, square, and its answer crosses no wall', () => {
  for (const level of Object.keys(LEVELS)) {
    const p = generate(dailySeed('2026-12-13'), level);
    assert.equal(p.solution.length, p.size * p.size);
    assert.equal(p.start, p.solution[0]);
    assert.equal(p.end, p.solution.at(-1));
    p.solution.forEach((cell, k) => {
      assert.equal(p.shapes[cell], k % 3, 'shape follows the order');
      if (k) assert.ok(!p.walls.includes(edgeKey(p.solution[k - 1], cell)), 'no wall on the answer');
    });
  }
});

test('every puzzle has exactly one solution', () => {
  for (const level of Object.keys(LEVELS)) {
    for (const d of DAYS) {
      const p = generate(dailySeed(d), level);
      const r = solve(p, 2, 5_000_000);
      assert.equal(r.limited, false);
      assert.equal(r.count, 1, `${level} ${d}`);
      assert.deepEqual(r.paths[0], p.solution);
    }
  }
});

test('walls are only there when the puzzle needs them', () => {
  for (const d of DAYS) {
    const p = generate(dailySeed(d), 'large');
    for (const wall of p.walls) {
      assert.ok(solve({ ...p, walls: p.walls.filter((w) => w !== wall) }, 2, 5_000_000).count > 1, `${d} ${wall}`);
    }
  }
});

test('the solver reports when it runs out of budget', () => {
  assert.equal(solve(generate(1, 'large'), 2, 5).limited, true);
});

test('checkMove walks the answer and refuses everything else', () => {
  const p = generate(dailySeed('2026-12-13'));
  const path = [p.start];
  for (const cell of p.solution.slice(1)) {
    assert.equal(checkMove(p, path, cell).ok, true);
    path.push(cell);
  }
  assert.equal(isSolved(p, path), true);
  assert.equal(checkMove(p, [], p.solution[1]).reason, 'start');
  assert.equal(checkMove(p, [p.start], p.solution[2]).ok, false);
  assert.equal(checkMove({ ...p, walls: [edgeKey(p.start, p.solution[1])] }, [p.start], p.solution[1]).reason, 'wall');
});

test('a hint cuts back to the last right square and takes one right step', () => {
  const p = generate(dailySeed('2026-12-13'));
  assert.deepEqual(hint(p, [p.start]), { path: p.solution.slice(0, 2), cut: 0 });
  const astray = [...p.solution.slice(0, 3), 99, 98];
  assert.deepEqual(hint(p, astray), { path: p.solution.slice(0, 4), cut: 2 });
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

test('share text is spoiler-free and counts hints', () => {
  const text = shareText({ puzzleNo: 1, difficulty: 'Medium', seconds: 83, streak: 3, hints: 2 });
  assert.match(text, /Threestep #1 \(Medium\): solved in 1:23, 2 hints/);
  assert.match(text, /Streak: 3 days/);
  assert.equal(text.split('\n').length, 3);
});
