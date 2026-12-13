import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildPuzzle, newGame, guess, revealRest, isWon, isLost, isOver, shareText, nextStreak, shuffled, rng, MAX_MISTAKES, TIERS, dailyPuzzle,
} from '../public/js/engine.js';

const puzzle = buildPuzzle(5, 77);
const idsOfTier = (t) => puzzle.tiles.filter((x) => x.tier === t).map((x) => x.id);
const wrongPick = () => [...idsOfTier(0).slice(0, 3), idsOfTier(1)[0]]; // three right, one wrong: one away
const farPick = () => [idsOfTier(0)[0], idsOfTier(1)[0], idsOfTier(2)[0], idsOfTier(3)[0]];

test('a correct group is solved and leaves the board', () => {
  const r = guess(puzzle, newGame(puzzle), idsOfTier(2));
  assert.equal(r.kind, 'solved');
  assert.equal(r.tier, 2);
  assert.deepEqual(r.game.solved, [2]);
  assert.equal(r.game.order.length, 12);
  assert.equal(r.game.mistakes, 0);
});

test('three of four right is one away and costs a mistake', () => {
  const r = guess(puzzle, newGame(puzzle), wrongPick());
  assert.equal(r.kind, 'away');
  assert.equal(r.game.mistakes, 1);
  assert.equal(r.game.order.length, 16);
});

test('a scattered guess is wrong, and the same four again is a repeat that costs nothing', () => {
  const g0 = newGame(puzzle);
  const a = guess(puzzle, g0, farPick());
  assert.equal(a.kind, 'wrong');
  assert.equal(a.game.mistakes, 1);
  const b = guess(puzzle, a.game, farPick().reverse());
  assert.equal(b.kind, 'repeat');
  assert.equal(b.game.mistakes, 1);
});

test('fewer than four, duplicates, or a finished game are invalid', () => {
  const g = newGame(puzzle);
  assert.equal(guess(puzzle, g, [0, 1, 2]).kind, 'invalid');
  assert.equal(guess(puzzle, g, [0, 0, 1, 1]).kind, 'invalid');
});

test('finding three groups reveals the fourth without a guess, and wins', () => {
  let g = newGame(puzzle);
  for (const t of [3, 0, 1]) g = guess(puzzle, g, idsOfTier(t)).game;
  assert.deepEqual(g.solved, [3, 0, 1, 2]);
  assert.equal(g.order.length, 0);
  assert.equal(isWon(g), true);
  assert.equal(g.guesses.length, 3);
});

test('four mistakes lose, and the rest are revealed in level order', () => {
  let g = newGame(puzzle);
  const picks = [farPick(), wrongPick(), [...idsOfTier(1).slice(0, 3), idsOfTier(2)[0]], [...idsOfTier(2).slice(0, 3), idsOfTier(3)[0]]];
  for (const p of picks) g = guess(puzzle, g, p).game;
  assert.equal(g.mistakes, MAX_MISTAKES);
  assert.equal(isLost(g), true);
  assert.equal(isOver(g), true);
  const shown = revealRest(puzzle, g);
  assert.deepEqual(shown.solved, [0, 1, 2, 3]);
  assert.equal(guess(puzzle, g, idsOfTier(0)).kind, 'invalid');
});

test('shuffle keeps every word and is repeatable for one seed', () => {
  const order = newGame(puzzle).order;
  const a = shuffled(order, rng(3));
  assert.deepEqual(a.slice().sort((x, y) => x - y), order.slice().sort((x, y) => x - y));
  assert.deepEqual(a, shuffled(order, rng(3)));
});

test('share text has the puzzle number, mistakes and tier letters, and never a word', () => {
  let g = newGame(puzzle);
  g = guess(puzzle, g, wrongPick()).game;
  for (const t of [0, 1, 2]) g = guess(puzzle, g, idsOfTier(t)).game;
  const text = shareText({ no: 12, game: g, streak: 3 });
  assert.match(text, /^Four groups #12\nSolved with 1 mistake\n/);
  assert.match(text, /E E E M/);
  assert.match(text, /3-day streak/);
  assert.match(text, /fourgroups\.hatethespurs\.com/);
  assert.doesNotMatch(text, /[\u{1F300}-\u{1FAFF}☀-➿]/u, 'no emoji');
  for (const t of puzzle.tiles) assert.ok(!text.toUpperCase().includes(` ${t.text} `), `leaks ${t.text}`);
  for (const gr of puzzle.groups) assert.ok(!text.includes(gr.title));
  const lost = shareText({ no: 1, game: { ...newGame(puzzle), guesses: [[0, 1, 2, 3]], mistakes: 4 } });
  assert.match(lost, /Not solved this time/);
});

test('the streak counts consecutive days and holds on a repeat', () => {
  assert.deepEqual(nextStreak(null, '2026-12-13'), { date: '2026-12-13', count: 1 });
  assert.deepEqual(nextStreak({ date: '2026-12-13', count: 1 }, '2026-12-14'), { date: '2026-12-14', count: 2 });
  assert.deepEqual(nextStreak({ date: '2026-12-14', count: 2 }, '2026-12-14'), { date: '2026-12-14', count: 2 });
  assert.deepEqual(nextStreak({ date: '2026-12-10', count: 5 }, '2026-12-14'), { date: '2026-12-14', count: 1 });
});

test('each puzzle has one group per tier, in tier order', () => {
  const p = dailyPuzzle('2026-12-20');
  assert.deepEqual(p.groups.map((g) => g.tier), [0, 1, 2, 3]);
  assert.equal(TIERS.length, 4);
});
