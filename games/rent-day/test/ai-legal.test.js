// Legality fuzz and computer smoke tests: random and computer play never makes an illegal move and games always finish.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SPACES } from '../public/js/board-data.js';
import { newGame, apply, legalMoves, currentSeat, netWorth, activeSeats } from '../public/js/engine.js';
import { computerMove, heuristic, arena } from '../public/js/ai.js';
import { createRng } from '../../../packages/card-table/cards.js';

const invariants = (s) => {
  for (const p of s.seats) assert.ok(p.cash >= 0 && Number.isFinite(p.cash), 'cash is never negative');
  s.owner.forEach((o, i) => {
    if (o >= 0) assert.ok(!s.seats[o].out, 'a bankrupt seat owns nothing');
    if (o < 0) assert.ok(s.level[i] === 0 && !s.mort[i]);
    if (s.level[i] > 0) assert.equal(SPACES[i].kind, 'street');
  });
  assert.ok(s.seats.every((p) => p.pos >= 0 && p.pos < 28));
};

test('legality fuzz: 60 random games of 2 to 6 players stay legal and finish', () => {
  for (let g = 0; g < 60; g += 1) {
    const rng = createRng(`fuzz-${g}`);
    let s = newGame({ names: Array.from({ length: 2 + (g % 5) }, (_, i) => `P${i}`), seed: g, mode: g % 2 ? 'full' : 'quick', rounds: g % 2 ? 25 : 8 });
    let n = 0;
    while (s.phase !== 'over') {
      const moves = legalMoves(s, currentSeat(s));
      assert.ok(moves.length > 0, `a seat to act always has a move (game ${g}, phase ${s.phase})`);
      s = apply(s, moves[Math.floor(rng() * moves.length)]);
      invariants(s);
      n += 1;
      assert.ok(n < 6000, 'game ends');
    }
    assert.ok(s.winners.length >= 1 && s.winners.every((w) => !s.seats[w].out));
  }
});

test('an illegal move is rejected', () => {
  const s = newGame({ names: ['A', 'B'], seed: 2 });
  assert.throws(() => apply(s, { t: 'buy' }));
  assert.throws(() => apply(s, { t: 'build', i: 1 }));
});

test('every level plays a whole game legally and deterministically with an iteration limit', () => {
  const play = (levels) => {
    let s = newGame({ names: ['A', 'B', 'C'], seed: 11, rounds: 6 });
    let n = 0;
    while (s.phase !== 'over' && n < 3000) {
      const seat = currentSeat(s);
      const m = computerMove(s, levels[seat], { maxMillis: Infinity });
      assert.ok(legalMoves(s, seat).some((x) => JSON.stringify(x) === JSON.stringify(m)), 'computer move is legal');
      s = apply(s, m); invariants(s); n += 1;
    }
    assert.equal(s.phase, 'over');
    return JSON.stringify([s.winners, s.seats.map((p) => p.cash)]);
  };
  const a = play(['hard', 'medium', 'easy']);
  assert.equal(play(['hard', 'medium', 'easy']), a);
});

test('the heuristic buys when it can afford it and folds when a bid is too rich', () => {
  let s = newGame({ names: ['A', 'B'], seed: 3 });
  s = { ...s, phase: 'buy', pend: 1 };
  assert.equal(heuristic(s, 0).t, 'buy');
  s.seats[0].cash = 70;
  assert.equal(heuristic(s, 0).t, 'pass');
  assert.equal(arena.initial(1, 3).seats.length, 3);
  assert.ok(activeSeats(s).length === 2 && netWorth(s, 0) > 0);
});
