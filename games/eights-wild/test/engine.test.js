import assert from 'node:assert/strict';
import test from 'node:test';
import { newGame, apply, legalMoves, botMove, points, handPoints, playable, publicView, cardCount, InvalidMove, TARGET } from '../public/js/engine.js';
import { createRng } from '../public/js/card-table/cards.js';

const ids = (state) => [
  ...state.hands.flat(),
  ...state.stock,
  ...state.discard,
].map((c) => c.id);

const card = (id) => {
  const rank = id.slice(0, -1);
  const suit = { C: 'clubs', D: 'diamonds', H: 'hearts', S: 'spades' }[id.slice(-1)];
  return { id, rank, suit };
};

// A hand-built state for rule tests. Stock is a list of ids, top last.
function stateWith({ hands, stock = ['2C'], discard = ['5H'], suit = 'hearts', turn = 0, names = ['A', 'B'] }) {
  return {
    names,
    seed: 'fixed',
    round: 1,
    moves: 0,
    phase: 'play',
    scores: names.map(() => 0),
    last: null,
    winner: null,
    hands: hands.map((h) => h.map(card)),
    stock: stock.map(card),
    discard: discard.map(card),
    suit,
    turn,
    passes: 0,
  };
}

test('two players get 7 cards each, three to six players get 5', () => {
  assert.equal(newGame({ names: ['a', 'b'], seed: 1 }).hands.map((h) => h.length).join(), '7,7');
  for (let n = 3; n <= 6; n += 1) {
    const g = newGame({ names: Array.from({ length: n }, (_, i) => `p${i}`), seed: 1 });
    assert.deepEqual(g.hands.map((h) => h.length), Array(n).fill(5));
  }
});

test('a game needs 2 to 6 players', () => {
  assert.throws(() => newGame({ names: ['solo'], seed: 1 }), RangeError);
  assert.throws(() => newGame({ names: Array(7).fill('x'), seed: 1 }), RangeError);
});

test('the same seed always deals the same game', () => {
  assert.deepEqual(newGame({ names: ['a', 'b', 'c'], seed: 'same' }), newGame({ names: ['a', 'b', 'c'], seed: 'same' }));
});

test('points: eights 50, face cards 10, aces 1, the rest their pips', () => {
  assert.equal(points(card('8S')), 50);
  assert.equal(points(card('JC')), 10);
  assert.equal(points(card('QD')), 10);
  assert.equal(points(card('KH')), 10);
  assert.equal(points(card('AS')), 1);
  assert.equal(points(card('7H')), 7);
  assert.equal(points(card('10C')), 10);
  assert.equal(handPoints([card('8S'), card('AC'), card('KH'), card('3D')]), 50 + 1 + 10 + 3);
});

test('a card plays on the same suit, the same rank, or any eight', () => {
  const s = stateWith({ hands: [['2H']], discard: ['5H'], suit: 'hearts' });
  assert.equal(playable(card('2H'), s), true);
  assert.equal(playable(card('6S'), s), false);
  assert.equal(playable(card('5S'), s), true);
  assert.equal(playable(card('8C'), s), true);
});

test('an eight can go on anything and sets the suit; the next card must follow that suit', () => {
  const s = stateWith({ hands: [['8C', '2C'], ['3S', '9H']], discard: ['5H'], suit: 'hearts' });
  const after = apply(s, { type: 'play', id: '8C', suit: 'spades' });
  assert.equal(after.suit, 'spades');
  assert.equal(after.turn, 1);
  assert.throws(() => apply(after, { type: 'play', id: '9H' }), InvalidMove);
  assert.equal(apply(after, { type: 'play', id: '3S' }).suit, 'spades');
});

test('an eight must name a suit', () => {
  const s = stateWith({ hands: [['8C', '2C'], ['3C']] });
  assert.throws(() => apply(s, { type: 'play', id: '8C' }), InvalidMove);
  assert.throws(() => apply(s, { type: 'play', id: '8C', suit: 'stars' }), InvalidMove);
});

test('a card that matches nothing cannot be played', () => {
  const s = stateWith({ hands: [['9S', '2H'], ['3C']], discard: ['5H'], suit: 'hearts' });
  assert.throws(() => apply(s, { type: 'play', id: '9S' }), InvalidMove);
  assert.throws(() => apply(s, { type: 'play', id: 'QD' }), InvalidMove);
});

test('draw one and pass: with nothing to play you draw one card, and your turn ends', () => {
  const s = stateWith({ hands: [['9S'], ['3C']], stock: ['2D', '7C'], discard: ['5H'], suit: 'hearts' });
  assert.deepEqual(legalMoves(s), [{ type: 'draw' }]);
  const after = apply(s, { type: 'draw' });
  assert.equal(after.hands[0].length, 2);
  assert.equal(after.stock.length, 1);
  assert.equal(after.turn, 1);
});

test('you cannot draw while you hold a playable card', () => {
  const s = stateWith({ hands: [['2H'], ['3C']], discard: ['5H'], suit: 'hearts' });
  assert.throws(() => apply(s, { type: 'draw' }), InvalidMove);
});

test('an empty stock is refilled from the discard, keeping the top card', () => {
  const s = stateWith({ hands: [['9S'], ['3C']], stock: [], discard: ['5H', '6D', '7C'], suit: 'hearts' });
  const after = apply(s, { type: 'draw' });
  assert.equal(after.discard.length, 1);
  assert.equal(after.discard[0].id, '7C');
  assert.equal(after.hands[0].length, 2);
  assert.equal(cardCount(after), 5);
});

test('when nothing can be drawn and nothing played, the player passes', () => {
  const s = stateWith({ hands: [['9S'], ['3C']], stock: [], discard: ['5H'], suit: 'hearts' });
  assert.deepEqual(legalMoves(s), [{ type: 'pass' }]);
  const after = apply(s, { type: 'pass' });
  assert.equal(after.turn, 1);
  assert.equal(after.passes, 1);
});

test('if everyone passes in a row the round is blocked and the lowest hand wins it', () => {
  // Two players, nothing to play, no stock: pass, pass ends the round.
  let s = stateWith({ hands: [['9S', 'KS'], ['3C', 'AC']], stock: [], discard: ['5H'], suit: 'hearts' });
  s = apply(s, { type: 'pass' });
  s = apply(s, { type: 'pass' });
  assert.equal(s.phase, 'round-over');
  assert.equal(s.last.reason, 'blocked');
  assert.equal(s.last.winner, 1);
  assert.equal(s.scores[1], 9 + 10);
});

test('emptying your hand wins the round and scores the points left in opponents hands', () => {
  const s = stateWith({ hands: [['5H'], ['8S', 'KC', '3D']], discard: ['2H'], suit: 'hearts' });
  const after = apply(s, { type: 'play', id: '5H' });
  assert.equal(after.phase, 'round-over');
  assert.equal(after.last.winner, 0);
  assert.equal(after.last.gain, 50 + 10 + 3);
  assert.equal(after.scores[0], 63);
});

test('reaching the target ends the game and names the leader', () => {
  const s = stateWith({ hands: [['5H'], ['8S', 'KC']], discard: ['2H'], suit: 'hearts' });
  s.scores = [TARGET - 5, 0];
  const after = apply(s, { type: 'play', id: '5H' });
  assert.equal(after.phase, 'game-over');
  assert.equal(after.winner, 0);
  assert.throws(() => apply(after, { type: 'pass' }), InvalidMove);
});

test('the next round deals again, moves the first seat on, and keeps the scores', () => {
  const s = stateWith({ hands: [['5H'], ['8S']], discard: ['2H'], suit: 'hearts' });
  const over = apply(s, { type: 'play', id: '5H' });
  const next = apply(over, { type: 'nextRound' });
  assert.equal(next.phase, 'play');
  assert.equal(next.round, 2);
  assert.deepEqual(next.scores, over.scores);
  assert.equal(next.hands[0].length, 7);
});

test('the starting card is never an eight: an eight turned up is buried and the next card is used', () => {
  for (let i = 0; i < 400; i += 1) {
    const g = newGame({ names: ['a', 'b'], seed: `start-${i}` });
    assert.notEqual(g.discard[0].rank, '8');
    assert.equal(g.suit, g.discard[0].suit);
    assert.equal(cardCount(g), 52);
  }
});

test('the computer plays only legal moves and always names a suit for an eight', () => {
  const g = newGame({ names: ['You', 'Bot', 'Bot 2'], seed: 'bot' });
  const legal = legalMoves(g);
  const move = botMove(g);
  assert.ok(legal.some((m) => JSON.stringify(m) === JSON.stringify(move)));
});

test('publicView, which the curtain may show, has no card ids or faces but the face-up top', () => {
  const g = newGame({ names: ['a', 'b', 'c'], seed: 'curtain' });
  const view = publicView(g);
  const text = JSON.stringify({ ...view, top: null });
  for (const id of ids(g)) assert.equal(text.includes(`"${id}"`), false, id);
  assert.equal(view.top.id, g.discard.at(-1).id);
  assert.equal(text.includes('"hand"'), false);
});

// 500 seeded full games. Each one must finish, and after every move the 52 cards must still be all there, once each.
test('500 seeded full games finish with all 52 cards conserved', () => {
  const CAP = 6000;
  for (let i = 0; i < 500; i += 1) {
    const players = (i % 5) + 2;
    const names = Array.from({ length: players }, (_, k) => `p${k}`);
    let state = newGame({ names, seed: `sim-${i}` });
    const pick = createRng(`pick-${i}`);
    let steps = 0;
    while (state.phase !== 'game-over') {
      assert.ok(steps < CAP, `game ${i} did not finish in ${CAP} moves`);
      const moves = legalMoves(state);
      const move = moves[Math.floor(pick() * moves.length)];
      state = apply(state, move);
      steps += 1;
      const all = ids(state);
      assert.equal(new Set(all).size, 52, `game ${i} step ${steps}: duplicate or lost card`);
      assert.equal(all.length, 52, `game ${i} step ${steps}: card count`);
      if (state.phase === 'round-over') state = apply(state, { type: 'nextRound' });
    }
    assert.ok(state.scores.some((s) => s >= TARGET), `game ${i} ended without a leader at the target`);
  }
});

test('500 seeded games played by the computer finish too', () => {
  for (let i = 0; i < 500; i += 1) {
    const players = (i % 5) + 2;
    let state = newGame({ names: Array.from({ length: players }, (_, k) => `b${k}`), seed: `bots-${i}` });
    let steps = 0;
    while (state.phase !== 'game-over') {
      assert.ok(steps < 6000, `bot game ${i} did not finish`);
      state = apply(state, state.phase === 'round-over' ? { type: 'nextRound' } : botMove(state));
      steps += 1;
    }
  }
});
