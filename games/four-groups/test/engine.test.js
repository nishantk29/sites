import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildPuzzle, buildLegacy, fromLegacy, newGame, link, revealRest, isWon, isLost, isOver, shareText, nextStreak, shuffled, rng, MAX_MISTAKES, TIERS, TOTAL_WORDS, dailyPuzzle,
} from '../public/js/engine.js';

const puzzle = buildPuzzle(5, 77);
const idsOf = (t) => puzzle.tiles.filter((x) => x.tier === t).map((x) => x.id);
const mixed = () => [idsOf(0)[0], idsOf(1)[0]];
const wholeSets = (order) => order.reduce((g, t) => link(puzzle, g, idsOf(t)).game, newGame(puzzle));

test('a whole set in one try is named and leaves the board', () => {
  const r = link(puzzle, newGame(puzzle), idsOf(2));
  assert.equal(r.kind, 'set');
  assert.deepEqual(r.game.solved, [2]);
  assert.equal(r.game.order.length, TOTAL_WORDS - idsOf(2).length);
  assert.equal(r.game.links, 1);
  assert.equal(r.game.misses, 0);
});

test('part of a set stays linked as one bunch, and adding the rest names it', () => {
  const [a, b, ...rest] = idsOf(1);
  const first = link(puzzle, newGame(puzzle), [a, b]);
  assert.equal(first.kind, 'link');
  assert.deepEqual(first.game.held[1], [a, b].sort((x, y) => x - y));
  assert.equal(first.game.order.length, TOTAL_WORDS - 2);
  // picking any word of the bunch brings the whole bunch
  const done = link(puzzle, first.game, [a, ...rest]);
  assert.equal(done.kind, 'set');
  assert.deepEqual(done.game.held[1], []);
  assert.equal(done.game.links, 2);
});

test('a mixed pick is a miss and moves nothing; the same pick again costs nothing', () => {
  const a = link(puzzle, newGame(puzzle), mixed());
  assert.equal(a.kind, 'miss');
  assert.equal(a.game.misses, 1);
  assert.equal(a.game.order.length, TOTAL_WORDS);
  const b = link(puzzle, a.game, mixed().reverse());
  assert.equal(b.kind, 'repeat');
  assert.equal(b.game.misses, 1);
});

test('one wrong word among three or more is said so', () => {
  assert.equal(link(puzzle, newGame(puzzle), [...idsOf(0).slice(0, 2), idsOf(1)[0]]).kind, 'away');
});

test('one word, a lone bunch, solved words or a finished game are not tries', () => {
  const g = newGame(puzzle);
  assert.equal(link(puzzle, g, [0]).kind, 'invalid');
  assert.equal(link(puzzle, g, [0, 0]).kind, 'invalid');
  const [a, b] = idsOf(3);
  const held = link(puzzle, g, [a, b]).game;
  assert.equal(link(puzzle, held, [a]).kind, 'invalid');
  assert.equal(link(puzzle, wholeSets([0]), idsOf(0)).kind, 'invalid');
});

test('naming three sets shows the fourth without a try, and wins at par three links', () => {
  const g = wholeSets([3, 0, 1]);
  assert.deepEqual(g.solved, [3, 0, 1, 2]);
  assert.equal(g.order.length, 0);
  assert.equal(isWon(g), true);
  assert.equal(g.links, 3);
});

test('four misses lose, and the rest are shown', () => {
  let g = newGame(puzzle);
  for (const [x, y] of [[0, 1], [0, 2], [0, 3], [1, 2]]) g = link(puzzle, g, [idsOf(x)[0], idsOf(y)[0]]).game;
  assert.equal(g.misses, MAX_MISTAKES);
  assert.equal(isLost(g), true);
  assert.equal(isOver(g), true);
  const shown = revealRest(puzzle, g);
  assert.deepEqual(shown.solved, [0, 1, 2, 3]);
  assert.equal(shown.found, 0);
  assert.equal(isWon(shown), false, 'a loss stays a loss once the sets are revealed');
  assert.equal(link(puzzle, g, idsOf(0)).kind, 'invalid');
});

// Saved games must survive the 2026-12-23 redesign.
test('a game saved on the old four-by-four board opens with the same words and keeps its score', () => {
  const old = buildLegacy(5, 77);
  assert.equal(old.tiles.length, 16);
  assert.ok(old.groups.every((g) => g.words.length === 4));
  const ids = old.tiles.filter((t) => t.tier === 2).map((t) => t.id);
  const carried = fromLegacy({ order: old.tiles.map((t) => t.id).filter((i) => !ids.includes(i)), solved: [2], mistakes: 1, guesses: [[0, 1, 0, 0], [2, 2, 2, 2]], tried: [] });
  assert.equal(carried.misses, 1);
  assert.equal(carried.links, 1);
  assert.deepEqual(carried.log, ['miss', 'set']);
  assert.equal(link(old, carried, old.tiles.filter((t) => t.tier === 0).map((t) => t.id)).kind, 'set');
  // the board is rebuilt from this flag on every later load, so it must survive saving and playing on
  const later = link(old, JSON.parse(JSON.stringify(carried)), old.tiles.filter((t) => t.tier === 0).map((t) => t.id)).game;
  assert.equal(later.legacy, true);
});

test('shuffle keeps every word and is repeatable for one seed', () => {
  const order = newGame(puzzle).order;
  const a = shuffled(order, rng(3));
  assert.deepEqual(a.slice().sort((x, y) => x - y), order.slice().sort((x, y) => x - y));
  assert.deepEqual(a, shuffled(order, rng(3)));
});

test('share text has the puzzle number, links, misses and one letter a try, and never a word', () => {
  let g = link(puzzle, newGame(puzzle), mixed()).game;
  g = link(puzzle, g, idsOf(0).slice(0, 2)).game;
  g = link(puzzle, g, idsOf(0)).game;
  for (const t of [1, 2]) g = link(puzzle, g, idsOf(t)).game;
  const text = shareText({ no: 12, game: g, streak: 3 });
  assert.match(text, /^Gather #12\nAll four sets: 4 links, 1 miss \(par 4 links\)\nM L S S S\n/);
  assert.match(text, /3-day streak/);
  assert.match(text, /fourgroups\.hatethespurs\.com/);
  assert.doesNotMatch(text, /[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u, 'no emoji');
  for (const t of puzzle.tiles) assert.ok(!text.toUpperCase().includes(` ${t.text} `), `leaks ${t.text}`);
  for (const gr of puzzle.groups) assert.ok(!text.includes(gr.title));
  assert.match(shareText({ no: 1, game: { ...newGame(puzzle), solved: [0, 1, 2, 3], found: 1, misses: 4 } }), /Not this time: 1 of 4 sets/);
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
