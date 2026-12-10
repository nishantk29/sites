import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import {
  mulberry32, shuffle, checkNames, normaliseSettings, createGame, currentRound, guessersOf,
  scoreRound, nextPrompt, isFinished, standings, winnerLine, checkCount, timeLeft, formatClock,
  totalRounds, promptById,
} from '../public/js/engine.js';
import { PROMPTS, CATEGORIES } from '../public/js/prompts.js';

const seeded = () => mulberry32(42);
const make = (names, opts = {}) => createGame({ names, rng: seeded(), ...opts });

// Plays one whole game, choosing the right guessers with `pick(round)`; returns the final state.
function play(game, pick) {
  let g = game;
  while (!isFinished(g)) {
    const r = currentRound(g);
    g = scoreRound(g, pick(r)).game;
  }
  return g;
}

test('seeded generator repeats for the same seed and stays in [0, 1)', () => {
  const a = mulberry32(7);
  const b = mulberry32(7);
  const xs = Array.from({ length: 50 }, () => a());
  assert.deepEqual(xs, Array.from({ length: 50 }, () => b()));
  assert.ok(xs.every((x) => x >= 0 && x < 1));
});

test('shuffle keeps every item, is repeatable and does not touch the input', () => {
  const input = ['a', 'b', 'c', 'd', 'e'];
  const once = shuffle(input, mulberry32(3));
  assert.deepEqual(shuffle(input, mulberry32(3)), once);
  assert.deepEqual([...once].sort(), [...input].sort());
  assert.deepEqual(input, ['a', 'b', 'c', 'd', 'e']);
});

test('names are trimmed, collapsed and kept to 20 characters', () => {
  const r = checkNames(['  Ana   Maria ', 'Ben', 'Cy']);
  assert.deepEqual(r.names, ['Ana Maria', 'Ben', 'Cy']);
  const long = checkNames(['x'.repeat(30), 'Ben', 'Cy']);
  assert.equal(long.names[0].length, 20);
});

test('a game needs 3 to 10 different players', () => {
  assert.match(checkNames(['Ana', 'Ben']).error, /at least 3/);
  assert.match(checkNames(Array.from({ length: 11 }, (_, i) => `P${i}`)).error, /up to 10/);
  assert.equal(checkNames(Array.from({ length: 10 }, (_, i) => `P${i}`)).names.length, 10);
});

test('an empty row and a repeated name (ignoring case) are refused', () => {
  assert.match(checkNames(['Ana', '', 'Cy']).error, /Every player needs a name/);
  assert.match(checkNames(['Ana', 'ana', 'Cy']).error, /called ana/);
});

test('settings fall back to the defaults when a value is not offered', () => {
  assert.deepEqual(normaliseSettings({ seconds: 120, rotations: 2 }), { seconds: 120, rotations: 2 });
  assert.deepEqual(normaliseSettings({ seconds: 45, rotations: 3 }), { seconds: 90, rotations: 1 });
  assert.deepEqual(normaliseSettings(), { seconds: 90, rotations: 1 });
});

test('one rotation gives one round per player; two rotations give two', () => {
  assert.equal(totalRounds(4, 1), 4);
  assert.equal(totalRounds(10, 2), 20);
  assert.equal(make(['A', 'B', 'C'], { rotations: 1 }).total, 3);
  assert.equal(make(['A', 'B', 'C'], { rotations: 2 }).total, 6);
});

test('the storyteller rotates through everyone in entry order, then again', () => {
  let g = make(['Ana', 'Ben', 'Cy', 'Dee'], { rotations: 2 });
  const tellers = [];
  while (!isFinished(g)) {
    tellers.push(currentRound(g).storyteller);
    g = scoreRound(g, []).game;
  }
  assert.deepEqual(tellers, ['Ana', 'Ben', 'Cy', 'Dee', 'Ana', 'Ben', 'Cy', 'Dee']);
});

test('guessers are everyone else, starting after the storyteller', () => {
  assert.deepEqual(guessersOf(['Ana', 'Ben', 'Cy', 'Dee'], 'Ben'), ['Cy', 'Dee', 'Ana']);
  assert.deepEqual(guessersOf(['Ana', 'Ben', 'Cy', 'Dee'], 'Dee'), ['Ana', 'Ben', 'Cy']);
  const r = currentRound(make(['Ana', 'Ben', 'Cy']));
  assert.equal(r.storyteller, 'Ana');
  assert.deepEqual(r.guessers, ['Ben', 'Cy']);
});

test('scoring with chips: right guessers get 1 each, storyteller gets 1 per wrong guess', () => {
  // Ana tells; Ben, Cy and Dee guess. Only Ben picked the lie.
  const g = make(['Ana', 'Ben', 'Cy', 'Dee']);
  const { game, gained } = scoreRound(g, ['Ben']);
  assert.deepEqual(gained, { Ana: 2, Ben: 1, Cy: 0, Dee: 0 });
  assert.deepEqual(game.scores, { Ana: 2, Ben: 1, Cy: 0, Dee: 0 });
  assert.equal(game.roundIndex, 1);
  assert.equal(game.log[0].storyteller, 'Ana');
  assert.deepEqual(game.log[0].right, ['Ben']);
});

test('everyone right gives the storyteller nothing; nobody right gives them all of it', () => {
  const g = make(['Ana', 'Ben', 'Cy']);
  assert.deepEqual(scoreRound(g, ['Ben', 'Cy']).gained, { Ana: 0, Ben: 1, Cy: 1 });
  assert.deepEqual(scoreRound(g, []).gained, { Ana: 2, Ben: 0, Cy: 0 });
});

test('scoring refuses a storyteller, an unknown name or a repeated name', () => {
  const g = make(['Ana', 'Ben', 'Cy']);
  assert.throws(() => scoreRound(g, ['Ana']), /Only guessers/);
  assert.throws(() => scoreRound(g, ['Ben', 'Ben']), /picked twice/);
  assert.throws(() => scoreRound(g, ['Zed']), /Only guessers/);
});

test('scores build up across rounds, and the points in a game add up', () => {
  const players = ['Ana', 'Ben', 'Cy', 'Dee', 'Eli'];
  const final = play(make(players, { rotations: 2 }), (r) => r.guessers.slice(0, 2));
  // Every round hands out exactly (players - 1) points in total.
  const sum = Object.values(final.scores).reduce((a, b) => a + b, 0);
  assert.equal(sum, 10 * (players.length - 1));
  assert.equal(final.log.length, 10);
});

test('a finished game refuses another round', () => {
  const final = play(make(['A', 'B', 'C']), () => []);
  assert.equal(currentRound(final), null);
  assert.throws(() => scoreRound(final, []), /already finished/);
});

test('final standings rank with shared places for ties', () => {
  const g = { names: ['A', 'B', 'C', 'D'], scores: { A: 5, B: 7, C: 5, D: 2 } };
  assert.deepEqual(standings(g), [
    { name: 'B', score: 7, place: 1 },
    { name: 'A', score: 5, place: 2 },
    { name: 'C', score: 5, place: 2 },
    { name: 'D', score: 2, place: 4 },
  ]);
});

test('the winner line names one winner or every tied winner', () => {
  const one = { names: ['A', 'B', 'C'], scores: { A: 3, B: 7, C: 1 } };
  assert.equal(winnerLine(one), 'B wins with 7 points.');
  const two = { names: ['A', 'B', 'C'], scores: { A: 7, B: 7, C: 1 } };
  assert.equal(winnerLine(two), 'A and B tie for the win with 7 points.');
  const three = { names: ['A', 'B', 'C'], scores: { A: 3, B: 3, C: 3 } };
  assert.equal(winnerLine(three), 'A, B and C tie for the win with 3 points.');
  const single = { names: ['A', 'B', 'C'], scores: { A: 1, B: 0, C: 0 } };
  assert.equal(winnerLine(single), 'A wins with 1 point.');
});

// Draws `count` prompts in a row from one game, so the deck state carries from draw to draw.
function drawIds(game, count, rng) {
  const ids = [];
  let g = game;
  for (let i = 0; i < count; i++) {
    g = nextPrompt(g, rng);
    ids.push(g.current.id);
  }
  return { ids, game: g };
}

test('the deck does not repeat until every prompt has been used, then reshuffles', () => {
  const n = PROMPTS.length;
  const rng = mulberry32(11);
  const { ids: first, game } = drawIds(make(['A', 'B', 'C']), n, rng);
  assert.equal(new Set(first).size, n);
  const { ids: second } = drawIds(game, n, rng);
  assert.equal(new Set(second).size, n);
  // The first card after a reshuffle is never the card that was just on screen.
  assert.notEqual(second[0], first[n - 1]);
});

test('no prompt repeats back to back across many reshuffles', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const { ids } = drawIds(make(['A', 'B', 'C']), PROMPTS.length * 3, mulberry32(seed));
    for (let i = 1; i < ids.length; i++) assert.notEqual(ids[i], ids[i - 1], `seed ${seed} at ${i}`);
  }
});

test('the prompt deck has about 60 unique, well-formed prompts across the categories', () => {
  assert.ok(PROMPTS.length >= 55 && PROMPTS.length <= 65, `got ${PROMPTS.length}`);
  assert.equal(new Set(PROMPTS.map((p) => p.id)).size, PROMPTS.length);
  assert.equal(new Set(PROMPTS.map((p) => p.text)).size, PROMPTS.length);
  for (const p of PROMPTS) assert.doesNotMatch(p.text, /!/);
  for (const c of CATEGORIES) assert.ok(PROMPTS.some((p) => p.category === c), c);
  assert.equal(promptById(PROMPTS[0].id).text, PROMPTS[0].text);
  assert.equal(promptById('nope'), null);
});

test('the clock shows whole seconds and never goes below zero', () => {
  assert.equal(formatClock(90000), '1:30');
  assert.equal(formatClock(120000), '2:00');
  assert.equal(formatClock(9000), '0:09');
  assert.equal(formatClock(1), '0:01');
  assert.equal(formatClock(0), '0:00');
  assert.equal(timeLeft(1000, 5000), 0);
  assert.equal(timeLeft(10000, 4000), 6000);
});

test('the count of right guessers must fit between 0 and the number of guessers', () => {
  assert.equal(checkCount(0, 3), true);
  assert.equal(checkCount(3, 3), true);
  assert.equal(checkCount(4, 3), false);
  assert.equal(checkCount(-1, 3), false);
  assert.equal(checkCount(1.5, 3), false);
});

test('a new game uses the settings and starts with zero scores', () => {
  const g = make(['Ana', 'Ben', 'Cy'], { seconds: 120, rotations: 2 });
  assert.equal(g.seconds, 120);
  assert.equal(g.rotations, 2);
  assert.deepEqual(g.scores, { Ana: 0, Ben: 0, Cy: 0 });
  assert.equal(g.current, null);
});

// RULES.md: the round summary shows what each person gained, then the final standings. The last round included.
test('one phone: the last round’s summary shows before the final standings', () => {
  const src = readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
  const play = src.slice(src.indexOf('function playView()'), src.indexOf('function playView()') + 400);
  assert.match(play, /if \(!round\) return state\.step === 'result' && state\.summary \? resultStep\(\) : finalView\(\);/);
});
