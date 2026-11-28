import assert from 'node:assert/strict';
import test from 'node:test';
import {
  bidLegal, challenge, continueRound, countFace, createGame, makeState, placeBid, START_DICE,
} from '../public/js/rules.js';

const ada = { id: 'a', name: 'Ada' };
const bo = { id: 'b', name: 'Bo' };
const cy = { id: 'c', name: 'Cy' };
const two = [ada, bo];

function table(dice, turn, bid = null) {
  return makeState({ players: two, dice, turn, bid });
}

test('bidding validity: a bid must rise, and ones switch at the Perudo rate', () => {
  const open = table({ a: [1, 2, 3, 4, 5], b: [6, 6, 6, 6, 6] }, 'a');
  assert.equal(bidLegal(open, 1, 1), true);
  assert.equal(bidLegal(open, 0, 3), false);
  assert.equal(bidLegal(open, 2, 7), false);
  assert.equal(bidLegal(open, 11, 2), false);

  const raised = placeBid(open, 'a', 2, 5);
  assert.equal(raised.ok, true);
  assert.equal(raised.state.turn, 'b');
  assert.equal(raised.state.bid.face, 5);
  assert.equal(bidLegal(raised.state, 2, 4), false);
  assert.equal(bidLegal(raised.state, 2, 6), true);
  assert.equal(bidLegal(raised.state, 3, 2), true);
  assert.equal(bidLegal(raised.state, 1, 6), false);

  const fives = placeBid(open, 'a', 4, 5).state;
  assert.equal(bidLegal(fives, 2, 1), true);
  assert.equal(bidLegal(fives, 1, 1), false);
  const ones = placeBid(open, 'a', 2, 1).state;
  assert.equal(bidLegal(ones, 3, 1), true);
  assert.equal(bidLegal(ones, 5, 6), true);
  assert.equal(bidLegal(ones, 4, 6), false);

  const before = structuredClone(open);
  const rejected = placeBid(open, 'b', 2, 5);
  assert.equal(rejected.ok, false);
  assert.deepEqual(open, before);
});

test('challenge resolution: a made bid costs the caller, a short bid costs the bidder', () => {
  const made = table(
    { a: [5, 5], b: [1] },
    'b',
    { qty: 2, face: 5, playerId: 'a' },
  );
  assert.equal(countFace(made, 5), 3);
  const stood = challenge(made, 'b');
  assert.equal(stood.ok, true);
  assert.equal(stood.state.reveal.bidTrue, true);
  assert.equal(stood.state.reveal.actual, 3);
  assert.equal(stood.state.reveal.loserId, 'b');

  const short = table(
    { a: [5, 5], b: [2] },
    'b',
    { qty: 3, face: 5, playerId: 'a' },
  );
  assert.equal(countFace(short, 5), 2);
  const caught = challenge(short, 'b');
  assert.equal(caught.state.reveal.bidTrue, false);
  assert.equal(caught.state.reveal.loserId, 'a');

  const exact = table(
    { a: [4], b: [4] },
    'b',
    { qty: 2, face: 4, playerId: 'a' },
  );
  assert.equal(challenge(exact, 'b').state.reveal.bidTrue, true);

  const onesBid = table(
    { a: [6, 6], b: [6] },
    'b',
    { qty: 1, face: 1, playerId: 'a' },
  );
  assert.equal(countFace(onesBid, 1), 0);
  assert.equal(challenge(onesBid, 'b').state.reveal.bidTrue, false);

  const wild = table(
    { a: [1], b: [6] },
    'b',
    { qty: 2, face: 6, playerId: 'a' },
  );
  assert.equal(countFace(wild, 6), 2);
  assert.equal(challenge(wild, 'b').state.reveal.bidTrue, true);

  assert.equal(challenge(table({ a: [1], b: [2] }, 'a'), 'a').ok, false);
  const own = table({ a: [1], b: [2] }, 'a', { qty: 1, face: 2, playerId: 'a' });
  assert.equal(challenge(own, 'a').ok, false);
});

test('dice loss: the loser drops one die and the next round follows the seats', () => {
  const called = challenge(table(
    { a: [5, 5], b: [2, 3] },
    'b',
    { qty: 3, face: 5, playerId: 'a' },
  ), 'b');
  const next = continueRound(called.state, () => 0);
  assert.equal(next.ok, true);
  assert.equal(next.state.dice.a.length, 1);
  assert.equal(next.state.dice.b.length, 2);
  assert.equal(next.state.phase, 'bid');
  assert.equal(next.state.bid, null);
  assert.equal(next.state.round, 2);
  assert.equal(next.state.turn, 'b');
  assert.ok(next.state.dice.a.every((face) => face >= 1 && face <= 6));
});

test('elimination: a player with no dice is out and skipped', () => {
  const players = [ada, bo, cy];
  const called = challenge(makeState({
    players,
    dice: { a: [2], b: [3], c: [4] },
    turn: 'b',
    bid: { qty: 1, face: 6, playerId: 'a' },
  }), 'b');
  assert.equal(called.state.reveal.loserId, 'a');
  const next = continueRound(called.state, () => 0.4);
  assert.equal(next.state.dice.a.length, 0);
  assert.equal(next.state.phase, 'bid');
  assert.equal(next.state.turn, 'b');
  assert.equal(next.state.winnerId, null);
  assert.equal(next.state.dice.b.length, 1);
  assert.equal(next.state.dice.c.length, 1);
});

test('winner: the last player with dice takes the table', () => {
  const called = challenge(table(
    { a: [5], b: [3, 3] },
    'b',
    { qty: 1, face: 6, playerId: 'a' },
  ), 'b');
  const next = continueRound(called.state, () => 0);
  assert.equal(next.state.phase, 'done');
  assert.equal(next.state.winnerId, 'b');
  assert.equal(next.state.dice.a.length, 0);
  assert.equal(next.state.dice.b.length, 2);
  assert.equal(next.state.turn, null);

  const callerOut = challenge(table(
    { a: [5, 5], b: [1] },
    'b',
    { qty: 2, face: 5, playerId: 'a' },
  ), 'b');
  const won = continueRound(callerOut.state, () => 0);
  assert.equal(won.state.winnerId, 'a');
  assert.equal(won.state.dice.b.length, 0);
});

test('a new game deals five dice to two, three, or four players', () => {
  let n = 0;
  const rng = () => {
    n += 1;
    return n % 2 === 0 ? 0.99 : 0;
  };
  const dealt = createGame(two, rng);
  assert.equal(dealt.ok, true);
  assert.equal(dealt.state.dice.a.length, START_DICE);
  assert.equal(dealt.state.dice.b.length, START_DICE);
  assert.ok(dealt.state.dice.a.every((face) => face === 1 || face === 6));
  assert.ok(['a', 'b'].includes(dealt.state.turn));
  assert.equal(createGame([ada], rng).ok, false);
  assert.equal(createGame([ada, bo, cy, { id: 'd', name: 'Di' }, { id: 'e', name: 'Ev' }], rng).ok, false);
});
