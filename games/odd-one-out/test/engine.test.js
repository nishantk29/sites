import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/js/engine.js';
import { PUZZLES } from '../public/js/puzzles.js';

const seeded = (seed = 7) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const people = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, name: `P${i + 1}` }));
const game = (n = 3, rounds = 3, seed = 1) => E.createGame({ players: people(n), rounds, rng: seeded(seed) });

test('rounds are clamped to 1 to 30 and to the size of the puzzle bank', () => {
  assert.equal(E.clampRounds(10), 10); assert.equal(E.clampRounds(0), 1); assert.equal(E.clampRounds(99), 30);
  assert.equal(E.clampRounds('abc'), 10); assert.equal(E.clampRounds(12.4), 12); assert.equal(E.clampRounds(20, 5), 5);
});

test('deal picks different puzzles and a full shuffle of the four spots', () => {
  const d = E.deal(30, seeded(3));
  assert.equal(d.length, 30); assert.equal(new Set(d.map((r) => r.pid)).size, 30);
  for (const r of d) assert.deepEqual([...r.order].sort(), [0, 1, 2, 3]);
  const spots = new Set(d.map((r) => E.roundOf({ rounds: [r] }, PUZZLES, 0).odd)); assert.ok(spots.size >= 3, 'the odd one moves around');
});

test('roundOf maps the shuffle back to the odd one', () => {
  const g = game();
  for (let r = 0; r < g.rounds.length; r++) {
    const v = E.roundOf(g, PUZZLES, r); const p = PUZZLES[g.rounds[r].pid];
    assert.equal(v.items[v.odd], p.items[p.odd]); assert.equal(v.why, p.why);
  }
});

test('a game needs 2 to 12 players', () => {
  assert.ok(E.createGame({ players: people(1) }).error); assert.ok(E.createGame({ players: people(13) }).error);
  assert.ok(!E.createGame({ players: people(2) }).error); assert.ok(!E.createGame({ players: people(12) }).error);
});

test('answers: one each, a real pick, and the round moves on when everyone has answered', () => {
  const g = game(2);
  assert.ok(E.answer(g, 'p1', 7, 100).error); assert.ok(E.answer(g, 'nobody', 1, 100).error);
  assert.ok(E.answer(g, 'p1', 1, 100).ok); assert.ok(E.answer(g, 'p1', 2, 100).error, 'no second answer');
  assert.equal(g.phase, 'pick');
  assert.ok(E.answer(g, 'p2', 2, 150).ok); assert.equal(g.phase, 'discuss');
  assert.ok(E.answer(g, 'p1', 1, 1).error, 'closed after the reveal');
});

test('scoring: 1 for right, speed bonus 3/2/1 to the fastest right answers, wrong and silent score nothing', () => {
  const g = game(5); const odd = E.roundOf(g).odd, wrong = (odd + 1) % 4;
  E.answer(g, 'p1', odd, 900);   // second fastest right
  E.answer(g, 'p2', wrong, 100); // fast but wrong
  E.answer(g, 'p3', odd, 400);   // fastest right
  E.answer(g, 'p4', odd, 1500);  // third
  E.revealNow(g);                // p5 never answered
  assert.ok(E.finishRound(g, []).ok);
  const pts = Object.fromEntries(g.last.rows.map((r) => [r.id, r.points]));
  assert.deepEqual(pts, { p1: 3, p2: 0, p3: 4, p4: 2, p5: 0 });
  assert.equal(g.last.rows[4].pick, null);
  assert.deepEqual(g.scores, { p1: 3, p2: 0, p3: 4, p4: 2, p5: 0 });
});

test('a fourth right answer gets the 1 point but no speed bonus; equal times go to whoever tapped first', () => {
  const g = game(4); const odd = E.roundOf(g).odd;
  for (const id of ['p1', 'p2', 'p3', 'p4']) E.answer(g, id, odd, 500);
  E.finishRound(g, []);
  assert.deepEqual(g.last.rows.map((r) => r.points), [4, 3, 2, 1]);
});

test('reasons: likes decide the best reason, no self-likes, one like each, ties share it', () => {
  const g = game(4); const odd = E.roundOf(g).odd;
  for (const id of ['p1', 'p2', 'p3', 'p4']) E.answer(g, id, odd, 1000 + Number(id[1]));
  assert.ok(E.setReason(g, 'p1', '  both   have wheels ').ok); assert.ok(E.setReason(g, 'p2', 'because').ok);
  assert.equal(g.reasons.p1.text, 'both have wheels');
  const k1 = g.reasons.p1.key, k2 = g.reasons.p2.key;
  assert.ok(E.like(g, 'p1', k1).error, 'own reason'); assert.ok(E.like(g, 'p3', 'nope').error);
  E.like(g, 'p3', k1); E.like(g, 'p4', k2); assert.deepEqual(E.topLiked(g).sort(), ['p1', 'p2']);
  E.like(g, 'p4', k1); assert.deepEqual(E.topLiked(g), ['p1'], 'a like moves when you like another');
  E.like(g, 'p4', k1); E.like(g, 'p3', k1); assert.deepEqual(E.topLiked(g), [], 'liking again takes it back');
  E.like(g, 'p3', k1);
  E.finishRound(g);
  assert.equal(g.last.rows[0].reason, 2); assert.equal(g.last.rows[0].best, true); assert.equal(g.last.rows[1].reason, 0);
  assert.equal(g.last.rows[0].likes, 1);
});

test('removing a reason removes the likes on it; long reasons are cut', () => {
  const g = game(3); const odd = E.roundOf(g).odd; for (const p of g.players) E.answer(g, p.id, odd, 10);
  E.setReason(g, 'p1', 'x'.repeat(200)); assert.equal(g.reasons.p1.text.length, E.REASON_MAX);
  E.like(g, 'p2', g.reasons.p1.key); E.setReason(g, 'p1', '  '); assert.equal(g.reasons.p1, undefined); assert.deepEqual(g.likes, {});
});

test('phases are enforced: no scoring early, no next before scoring, final after the last round', () => {
  const g = game(2, 2);
  assert.ok(E.finishRound(g).error); assert.ok(E.next(g).error); assert.ok(E.setReason(g, 'p1', 'hi').error); assert.ok(E.like(g, 'p1', 'r0').error);
  for (let r = 0; r < 2; r++) {
    assert.equal(g.round, r); E.revealNow(g); assert.ok(E.revealNow(g).error); E.finishRound(g); assert.ok(E.finishRound(g).error); E.next(g);
  }
  assert.equal(g.phase, 'final');
});

test('each round starts clean (answers, reasons, likes)', () => {
  const g = game(2, 2); const odd = E.roundOf(g).odd;
  E.answer(g, 'p1', odd, 5); E.answer(g, 'p2', odd, 6); E.setReason(g, 'p1', 'a'); E.finishRound(g); E.next(g);
  assert.deepEqual(g.answers, {}); assert.deepEqual(g.reasons, {}); assert.deepEqual(g.likes, {}); assert.equal(g.phase, 'pick');
});

test('standings rank by score; ties share a rank', () => {
  const g = game(4); g.scores = { p1: 5, p2: 9, p3: 5, p4: 1 };
  assert.deepEqual(E.standings(g).map((s) => [s.name, s.rank]), [['P2', 1], ['P1', 2], ['P3', 2], ['P4', 4]]);
});

test('a ten-round game over the whole bank never repeats a puzzle', () => {
  const g = E.createGame({ players: people(3), rounds: 10 });
  assert.equal(g.rounds.length, 10); assert.equal(new Set(g.rounds.map((r) => r.pid)).size, 10);
});
