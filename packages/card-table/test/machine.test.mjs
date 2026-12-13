import assert from 'node:assert/strict';
import test from 'node:test';
import { rankValue, createGame, InvalidMove, expectPhase, deal, draw, recycleDiscard, playToTrick, trickWinner, nextSeat, turnOrder, nextDealer, firstToAct, standardDeck, shuffle, topCard, removeById } from '../index.js';

// a tiny game: a counter that a move can change only in its own phase
const reducer = (state, action) => {
  if (action.type === 'inc') {
    expectPhase(state, 'play');
    return { ...state, n: state.n + 1, moves: [...state.moves, 'inc'] };
  }
  if (action.type === 'end') {
    expectPhase(state, 'play');
    return { ...state, phase: 'over' };
  }
  throw new InvalidMove('unknown move');
};
const start = () => ({ phase: 'play', n: 0, moves: [] });

test('dispatch applies a legal move and reports an illegal one without changing state', () => {
  const g = createGame({ state: start(), reducer });
  assert.deepEqual(g.dispatch({ type: 'inc' }), { ok: true });
  assert.equal(g.state.n, 1);
  g.dispatch({ type: 'end' });
  const before = g.state;
  assert.deepEqual(g.dispatch({ type: 'inc' }), { ok: false, error: 'not your move now' });
  assert.equal(g.state, before, 'state object unchanged on a refused move');
  assert.deepEqual(g.log, [{ type: 'inc' }, { type: 'end' }]);
});

test('undo then redo round-trips to a deep-equal state', () => {
  const g = createGame({ state: start(), reducer });
  g.dispatch({ type: 'inc' });
  g.dispatch({ type: 'inc' });
  const after2 = structuredClone(g.state);
  assert.equal(g.undo(), true);
  assert.equal(g.state.n, 1);
  assert.equal(g.undo(), true);
  assert.deepEqual(g.state, start());
  assert.equal(g.undo(), false, 'nothing left to undo');
  assert.equal(g.redo(), true);
  assert.equal(g.redo(), true);
  assert.deepEqual(g.state, after2);
  assert.equal(g.redo(), false);
});

test('a new move after an undo clears redo', () => {
  const g = createGame({ state: start(), reducer });
  g.dispatch({ type: 'inc' });
  g.undo();
  assert.equal(g.canRedo, true);
  g.dispatch({ type: 'inc' });
  assert.equal(g.canRedo, false);
  assert.equal(g.redo(), false);
});

test('the history limit drops the oldest moves', () => {
  const g = createGame({ state: start(), reducer, limit: 2 });
  g.dispatch({ type: 'inc' });
  g.dispatch({ type: 'inc' });
  g.dispatch({ type: 'inc' });
  assert.equal(g.log.length, 2);
  g.undo(); g.undo();
  assert.equal(g.undo(), false);
});

test('a reducer error that is not InvalidMove is not swallowed', () => {
  const g = createGame({ state: start(), reducer: () => { throw new Error('bug'); } });
  assert.throws(() => g.dispatch({ type: 'x' }), /bug/);
});

test('deal, draw, discard and recycle keep every card', () => {
  const deck = shuffle(standardDeck(), 'deal');
  const { hands, rest } = deal(deck, { players: 3, perHand: 7 });
  assert.deepEqual(hands.map((h) => h.length), [7, 7, 7]);
  assert.equal(rest.length, 52 - 21);
  const one = draw(rest, 2);
  assert.equal(one.drawn.length, 2);
  assert.equal(one.rest.length, rest.length - 2);
  assert.throws(() => draw([], 1), RangeError);
  const stock = [];
  const discard = [makeC('2H'), makeC('3H'), makeC('4H')];
  const r = recycleDiscard({ stock, discard, seed: 'r1' });
  assert.equal(r.stock.length, 2);
  assert.equal(topCard(r.discard).id, '4H');
  assert.equal(removeById(deck, 'AS').card.id, 'AS');
});

test('trick winner uses the game rule, earliest play wins ties', () => {
  const better = (a, b) => rankValue(a) > rankValue(b);
  let trick = [];
  trick = playToTrick(trick, 0, makeC('5S'));
  trick = playToTrick(trick, 1, makeC('9H'));
  trick = playToTrick(trick, 2, makeC('9C'));
  assert.equal(trickWinner(trick, better), 1, 'tie on 9: the earlier play keeps the trick');
  assert.equal(trickWinner([], better), null);
});

test('turn order: next seat both ways, skips, and dealer rotation', () => {
  assert.equal(nextSeat(4, 3), 0);
  assert.equal(nextSeat(4, 0, { direction: -1 }), 3);
  assert.equal(nextSeat(4, 0, { skip: 1 }), 2);
  assert.deepEqual(turnOrder(4, 2), [2, 3, 0, 1]);
  assert.deepEqual(turnOrder(4, 0, -1), [0, 3, 2, 1]);
  assert.equal(nextDealer(3, 2), 0);
  assert.equal(firstToAct(3, 2), 0);
  assert.throws(() => nextSeat(0, 0), RangeError);
});

function makeC(id) {
  return standardDeck().find((c) => c.id === id);
}
