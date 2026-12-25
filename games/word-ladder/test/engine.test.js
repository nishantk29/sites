import assert from 'node:assert/strict';
import test from 'node:test';
import { WORDS } from '../public/js/words.js';
import { generate, dailySeed, bfs, par, neighborsOf, oneLetterApart, checkStep, isSolved, hintStep, changedAt, shareText, nextStreak, rng, PAR_MIN, PAR_MAX, isWord } from '../public/js/engine.js';

const DAYS = ['2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'];

// An independent layered search, used to check the BFS par without sharing its code.
function layeredDistance(a, b) {
  let frontier = new Set([a]);
  const seen = new Set([a]);
  for (let d = 0; d < 50; d++) {
    if (frontier.has(b)) return d;
    const next = new Set();
    for (const w of frontier) for (const n of neighborsOf(w)) if (!seen.has(n)) { seen.add(n); next.add(n); }
    if (!next.size) return null;
    frontier = next;
  }
  return null;
}

test('engine determinism: the same date gives the same puzzle, and dates differ', () => {
  assert.deepEqual(generate(dailySeed('2026-12-13')), generate(dailySeed('2026-12-13')));
  const pairs = new Set(DAYS.map((d) => { const p = generate(dailySeed(d)); return `${p.start}-${p.end}`; }));
  assert.ok(pairs.size > 1, 'dates should not all share one pair');
});

test('rng is a stable sequence for a fixed seed', () => {
  const a = rng(7);
  const first = [a(), a(), a()];
  const b = rng(7);
  assert.deepEqual([b(), b(), b()], first);
  assert.ok(first.every((x) => x >= 0 && x < 1));
});

test('every daily puzzle has a ladder whose par is in range and whose steps are real one-letter changes', () => {
  for (const d of DAYS) {
    const p = generate(dailySeed(d));
    assert.ok(p.par >= PAR_MIN && p.par <= PAR_MAX, `par ${p.par} in range`);
    assert.equal(p.solution.length, p.par + 1);
    assert.equal(p.solution[0], p.start);
    assert.equal(p.solution[p.solution.length - 1], p.end);
    for (let k = 1; k < p.solution.length; k++) {
      assert.ok(isWord(p.solution[k]), `${p.solution[k]} is a word`);
      assert.ok(oneLetterApart(p.solution[k - 1], p.solution[k]), 'one letter apart');
    }
  }
});

test('BFS par matches an independent layered search', () => {
  for (const d of DAYS) {
    const p = generate(dailySeed(d));
    assert.equal(par(p.start, p.end), layeredDistance(p.start, p.end));
    assert.equal(bfs(p.start, p.end).length - 1, p.par);
  }
  assert.equal(par('cold', 'cold'), 0);
});

test('checkStep rejects non-words, repeats, wrong lengths and changes of more than one letter', () => {
  const path = ['cold', 'bold'];
  assert.deepEqual(checkStep(path, 'bolt'), { ok: true });
  assert.equal(checkStep(path, 'zzzz').reason, 'not-a-word');
  assert.equal(checkStep(path, 'cold').reason, 'repeat');
  assert.equal(checkStep(path, 'bolts').reason, 'length');
  assert.equal(checkStep(path, 'bolt').ok, true);
  assert.equal(checkStep(path, 'bile').reason, 'not-one-letter');
});

test('a ladder is solved when its last word is the end word', () => {
  const p = generate(dailySeed('2026-12-13'));
  assert.equal(isSolved(p, [p.start]), false);
  assert.equal(isSolved(p, p.solution), true);
});

test('share text shows the score and never a word from the ladder', () => {
  const p = generate(dailySeed('2026-12-13'));
  const text = shareText({ puzzleNo: 1, steps: p.par + 2, parSteps: p.par, streak: 3 });
  assert.match(text, /Word Ladder #1/);
  assert.match(text, new RegExp(`${p.par + 2} steps, par ${p.par} \\(\\+2\\)`));
  assert.match(text, /3-day streak/);
  for (const w of p.solution) assert.doesNotMatch(text.toLowerCase(), new RegExp(`\\b${w}\\b`));
});

test('local streak counts consecutive UTC days and ignores a second solve in one day', () => {
  let s = nextStreak(null, '2026-12-13');
  assert.equal(s.count, 1);
  s = nextStreak(s, '2026-12-13');
  assert.equal(s.count, 1);
  s = nextStreak(s, '2026-12-14');
  assert.equal(s.count, 2);
  s = nextStreak(s, '2026-12-16');
  assert.equal(s.count, 1);
});

test('the word list has four-letter words only and no duplicates', () => {
  assert.equal(new Set(WORDS).size, WORDS.length);
  for (const w of WORDS) assert.match(w, /^[a-z]{4}$/);
  assert.ok(WORDS.length > 1000);
});

test('hint leads to the end in par steps, never repeats a word, and says when the way is used up', () => {
  for (const d of DAYS) {
    const p = generate(dailySeed(d));
    const path = [p.start];
    while (!isSolved(p, path)) {
      const next = hintStep(path, p.end);
      assert.deepEqual(checkStep(path, next), { ok: true });
      path.push(next);
    }
    assert.equal(path.length - 1, p.par);
  }
  assert.equal(hintStep(['cold', ...neighborsOf('cold')].reverse(), 'warm'), null);
  assert.equal(changedAt('cold', 'cord'), 2);
  assert.match(shareText({ puzzleNo: 1, steps: 4, parSteps: 4, hints: 2 }), /2 hints/);
});
