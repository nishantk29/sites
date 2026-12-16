import test from 'node:test';
import assert from 'node:assert/strict';
import * as e from '../public/js/engine.js';

const P = 0, S = 1, C = 2, F = 3, W = 4;
// A table set by hand: hands, coins, deck, whose turn.
function table({ hands, coins, deck, turn = 0 }) {
  const g = e.newGame({ players: hands.length, seed: 1 });
  g.hands = hands.map((h) => h.slice());
  g.coins = coins || hands.map(() => 2);
  g.deck = deck ? deck.slice() : [P, S, C, F, W, P, S];
  g.turn = turn; g.who = turn; g.lost = hands.map(() => []);
  return g;
}
const play = (g, ...moves) => moves.reduce((s, m) => e.apply(s, m), g);

test('setup: 15 cards, two each, 2 coins, same seed same deal', () => {
  const g = e.newGame({ players: 4, seed: 'x' });
  assert.equal(g.hands.flat().length + g.deck.length, 15);
  assert.ok(g.hands.every((h) => h.length === 2));
  assert.deepEqual(g.coins, [2, 2, 2, 2]);
  const all = [...g.hands.flat(), ...g.deck];
  for (let r = 0; r < 5; r += 1) assert.equal(all.filter((x) => x === r).length, 3);
  assert.deepEqual(e.newGame({ players: 4, seed: 'x' }), g);
  assert.throws(() => e.newGame({ players: 7 }));
});

test('income and aid, and aid can be blocked by a Patron claim', () => {
  let g = table({ hands: [[F, W], [P, S], [C, C]] });
  g = play(g, { type: 'income' });
  assert.equal(g.coins[0], 3);
  assert.equal(g.who, 1);
  g = table({ hands: [[F, W], [P, S], [C, C]] });
  g = play(g, { type: 'aid' });
  assert.equal(g.phase, 'block');
  assert.equal(g.who, 1);
  g = play(g, { type: 'pass' }, { type: 'pass' });
  assert.equal(g.coins[0], 4);
  g = table({ hands: [[F, W], [P, S], [C, C]] });
  g = play(g, { type: 'aid' }, { type: 'block', role: P });
  assert.equal(g.phase, 'blockChallenge');
  g = play(g, { type: 'pass' }, { type: 'pass' }); // nobody calls the block
  assert.equal(g.coins[0], 2);
  assert.equal(g.turn, 1);
});

test('ouster costs 7, cannot be blocked, and is forced at 10 coins', () => {
  let g = table({ hands: [[F, W], [P, S]], coins: [7, 0] });
  assert.ok(e.legalMoves(g).some((m) => m.type === 'ouster'));
  g = table({ hands: [[F, W], [P, S]], coins: [10, 0] });
  assert.ok(e.legalMoves(g).every((m) => m.type === 'ouster'));
  g = play(g, { type: 'ouster', target: 1 });
  assert.equal(g.coins[0], 3);
  assert.equal(g.phase, 'lose');
  assert.equal(g.who, 1);
  g = play(g, { type: 'lose', role: S });
  assert.deepEqual(g.lost[1], [S]);
  assert.equal(g.phase, 'action');
  assert.equal(g.turn, 1);
  assert.throws(() => e.apply(table({ hands: [[F, W], [P, S]], coins: [6, 0] }), { type: 'ouster', target: 1 }), e.InvalidMove);
});

test('challenge, honest claimer: the challenger loses a card, the claimer redraws, the action goes ahead', () => {
  let g = table({ hands: [[P, W], [F, S]], deck: [C, C, C] });
  g = play(g, { type: 'levy' }, { type: 'challenge' });
  assert.equal(g.phase, 'lose');
  assert.equal(g.who, 1);
  g = play(g, { type: 'lose', role: S });
  assert.equal(g.coins[0], 5);
  assert.equal(g.hands[0].length, 2);
  assert.equal(g.hands[0].includes(W), true);
  assert.equal(g.deck.length, 3);
  assert.deepEqual(g.lost[1], [S]);
});

test('challenge, bluffing claimer: the claimer loses a card and the action fails', () => {
  let g = table({ hands: [[F, W], [P, S]] });
  g = play(g, { type: 'levy' }, { type: 'challenge' });
  assert.equal(g.who, 0);
  g = play(g, { type: 'lose', role: F });
  assert.equal(g.coins[0], 2);
  assert.equal(g.turn, 1);
  assert.equal(g.phase, 'action');
});

test('a failed Strike gives its coins back; a Strike that stands is blocked only by the target claiming Warden', () => {
  let g = table({ hands: [[F, W], [P, S]], coins: [3, 2] });
  g = play(g, { type: 'strike', target: 1 });
  assert.equal(g.coins[0], 0);
  g = play(g, { type: 'challenge' }, { type: 'lose', role: F });
  assert.equal(g.coins[0], 3);
  g = table({ hands: [[S, W], [P, F]], coins: [3, 2] });
  g = play(g, { type: 'strike', target: 1 }, { type: 'pass' });
  assert.equal(g.phase, 'block');
  assert.equal(g.who, 1);
  assert.deepEqual(e.legalMoves(g).map((m) => m.role), [undefined, W]);
  g = play(g, { type: 'block', role: W }, { type: 'pass' });
  assert.equal(g.coins[0], 0);
  assert.equal(g.hands[1].length, 2);
});

test('challenging a bluffed block lets the action through', () => {
  let g = table({ hands: [[S, W], [P, F]], coins: [3, 2] });
  g = play(g, { type: 'strike', target: 1 }, { type: 'pass' }, { type: 'block', role: W }, { type: 'challenge' });
  assert.equal(g.phase, 'lose');
  assert.equal(g.who, 1);
  g = play(g, { type: 'lose', role: P });
  assert.equal(g.phase, 'over'); // the block fell, so the Strike lands on the last card
  assert.equal(g.winner, 0);
});

test('a challenger with one card who loses is out, and the Strike on them fizzles', () => {
  let g = table({ hands: [[S, W], [P]], coins: [3, 2] });
  g = play(g, { type: 'strike', target: 1 }, { type: 'challenge' });
  assert.equal(g.phase, 'over');
  assert.equal(g.winner, 0);
});

test('raid takes up to 2 coins and may be blocked by Corsair or Fence', () => {
  let g = table({ hands: [[C, W], [P, F]], coins: [2, 1] });
  g = play(g, { type: 'raid', target: 1 }, { type: 'pass' }, { type: 'pass' });
  assert.deepEqual(g.coins, [3, 0]);
  g = table({ hands: [[C, W], [P, F]], coins: [2, 5] });
  g = play(g, { type: 'raid', target: 1 }, { type: 'pass' });
  assert.deepEqual(e.legalMoves(g).filter((m) => m.type === 'block').map((m) => m.role), [C, F]);
  assert.ok(!e.legalMoves(table({ hands: [[C, W], [P, F]], coins: [2, 0] })).some((m) => m.type === 'raid'));
});

test('swap: draw two, keep as many as you held, the rest go back', () => {
  let g = table({ hands: [[F, W], [P, S]], deck: [C, C, S, S, P] });
  g = play(g, { type: 'swap' }, { type: 'pass' });
  assert.equal(g.phase, 'swap');
  assert.equal(g.pool.length, 4);
  const keep = e.legalMoves(g)[0].keep;
  g = e.apply(g, { type: 'keep', keep });
  assert.equal(g.hands[0].length, 2);
  assert.equal(g.deck.length, 5);
  assert.equal(g.turn, 1);
  assert.deepEqual([...g.hands[0], ...g.deck, ...g.hands[1]].sort(), [F, W, C, C, S, S, P, P, S].sort());
});

test('winning: the last player with a card wins and the game ends', () => {
  let g = table({ hands: [[F, W], [P], [S]], coins: [7, 0, 0] });
  g = play(g, { type: 'ouster', target: 1 });
  assert.equal(g.phase, 'action');
  g = table({ hands: [[F, W], [P]], coins: [7, 0] });
  g = play(g, { type: 'ouster', target: 1 });
  assert.equal(g.phase, 'over');
  assert.equal(g.winner, 0);
  assert.throws(() => e.apply(g, { type: 'income' }), e.InvalidMove);
});

test('moves out of turn or out of phase are refused', () => {
  const g = table({ hands: [[F, W], [P, S]] });
  assert.throws(() => e.apply(g, { type: 'challenge' }), e.InvalidMove);
  assert.throws(() => e.apply(g, { type: 'strike', target: 1 }), e.InvalidMove); // no coins
  assert.throws(() => e.apply(g, { type: 'raid', target: 0 }), e.InvalidMove);
  assert.deepEqual(e.legalMoves(g, 1), []);
});

test('the view hides other hands, the deck and the counter, and keeps your own', () => {
  const g = e.newGame({ players: 3, seed: 9 });
  const v = e.viewFor(g, 1);
  assert.deepEqual(v.hands[1], g.hands[1]);
  assert.ok(v.hands[0].every((r) => r === -1) && v.hands[0].length === 2);
  assert.ok(v.deck.every((r) => r === -1) && v.deck.length === g.deck.length);
  assert.equal(v.rs, 0);
});

test('legality fuzz: random games from every size always end, keep 15 cards and never let an illegal move through', () => {
  for (let seed = 1; seed <= 150; seed += 1) {
    const n = 2 + (seed % 5);
    let g = e.newGame({ players: n, seed });
    let rng = seed * 2654435761 >>> 0;
    const next = () => { rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0; return rng / 4294967296; };
    for (let step = 0; !e.isOver(g); step += 1) {
      assert.ok(step < 4000, `game ${seed} did not end`);
      const moves = e.legalMoves(g);
      assert.ok(moves.length > 0, `no moves in ${g.phase}`);
      for (const m of moves) assert.ok(e.isLegal(g, m));
      assert.equal(g.hands[g.who].length > 0 || g.phase === 'over', true);
      g = e.apply(g, moves[Math.floor(next() * moves.length)]);
      const cards = g.hands.flat().length + g.lost.flat().length + g.deck.length + (g.phase === 'swap' ? 2 : 0);
      assert.equal(cards, 15, `card count in ${g.phase}`);
      for (let r = 0; r < 5; r += 1) assert.ok([...g.hands.flat(), ...g.lost.flat(), ...g.deck].filter((x) => x === r).length <= 3);
      assert.ok(g.coins.every((c) => c >= 0));
    }
    assert.equal(e.aliveSeats(g).length, 1);
  }
});

test('determinism: the same seed and the same moves replay the same game', () => {
  const run = () => {
    let g = e.newGame({ players: 4, seed: 'replay' });
    let k = 0;
    while (!e.isOver(g)) { const m = e.legalMoves(g); g = e.apply(g, m[(k += 7) % m.length]); }
    return g;
  };
  assert.deepEqual(run(), run());
});
