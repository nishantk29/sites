import assert from 'node:assert/strict';
import test from 'node:test';
import { openCurtain, lowerCurtain, viewFor, standardDeck, shuffle, deal, scoreRound, defineScoring, leaderboard, fanLayout, TAP_MIN, toggleSelection } from '../index.js';

function table() {
  const deck = shuffle(standardDeck(), 'curtain');
  const { hands, rest } = deal(deck, { players: 3, perHand: 13 });
  return { hands, stock: rest.slice(0, 10), discard: rest.slice(10, 12), curtain: null };
}

test('while the curtain is up, the view holds no card id and no face', () => {
  const state = openCurtain(table(), 1, 'Sam');
  const view = viewFor(state, 1);
  const json = JSON.stringify(view);
  for (const hand of state.hands) for (const card of hand) assert.equal(json.includes(`"${card.id}"`), false, card.id);
  for (const card of [...state.stock, ...state.discard]) assert.equal(json.includes(`"${card.id}"`), false, card.id);
  assert.deepEqual(view.curtain, { seat: 1, name: 'Sam' });
  assert.deepEqual(view.counts.hands, [13, 13, 13]);
});

test('with the curtain down, a seat sees only its own hand and the public top card', () => {
  const state = lowerCurtain(openCurtain(table(), 1, 'Sam'));
  const view = viewFor(state, 1);
  assert.equal(view.curtain, null);
  assert.equal(view.you.hand.length, 13);
  assert.equal(view.you.hand, state.hands[1]);
  assert.equal(view.discardTop.id, state.discard[state.discard.length - 1].id);
});

test('openCurtain and lowerCurtain return new state and do not mutate the old one', () => {
  const s0 = table();
  const s1 = openCurtain(s0, 0);
  assert.equal(s0.curtain, null);
  assert.equal(s1.curtain.seat, 0);
  assert.equal(lowerCurtain(s1).curtain, null);
  assert.equal(s1.curtain.name, 'Player 1');
});

test('scoring interface: a game supplies score(), the kit checks and ranks it', () => {
  const s = defineScoring({ name: 'Demo', score: (st) => st.points });
  assert.equal(scoreRound(s, { points: { a: 3, b: 5 } }).b, 5);
  assert.throws(() => scoreRound(s, { points: { a: 'x' } }), TypeError);
  assert.throws(() => defineScoring({ name: '', score() {} }), TypeError);
  assert.deepEqual(leaderboard({ a: 5, b: 9, c: 5 }).map((r) => [r.seat, r.place]), [['b', 1], ['a', 2], ['c', 2]]);
});

test('fan layout keeps a 13-card hand inside a 390px phone with exposed strips of at least 44px', () => {
  const width = 390 - 32;
  const L = fanLayout({ count: 13, width, cardWidth: 64 });
  assert.ok(L.perRow > 1 && L.rows === 2, `rows ${L.rows}`);
  assert.ok(L.exposed >= TAP_MIN, `exposed ${L.exposed}`);
  for (const p of L.positions) assert.ok(p.x + L.cardWidth <= width + 0.01, `card at ${p.x} overflows`);
});

test('fan layout on a wide screen keeps one row', () => {
  const L = fanLayout({ count: 13, width: 1000, cardWidth: 88 });
  assert.equal(L.rows, 1);
  assert.equal(fanLayout({ count: 0, width: 300 }).rows, 0);
  assert.throws(() => fanLayout({ count: 1, width: 0 }), RangeError);
});

test('toggleSelection adds, removes and respects a max', () => {
  let s = toggleSelection(new Set(), 'AS', { max: 1 });
  assert.deepEqual([...s], ['AS']);
  s = toggleSelection(s, 'KS', { max: 1 });
  assert.deepEqual([...s], ['AS'], 'at max, nothing new is added');
  s = toggleSelection(s, 'AS');
  assert.equal(s.size, 0);
});
