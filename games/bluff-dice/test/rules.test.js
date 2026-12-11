import assert from 'node:assert/strict';
import test from 'node:test';
import {
  bidLegal, calza, challenge, continueRound, countFace, createGame, makeState, nextStarter, placeBid, suggestedBid,
  START_DICE, MAX_PLAYERS,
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
  assert.equal(bidLegal(open, 1, 1), false, 'no opening bid on ones');
  assert.equal(bidLegal(open, 1, 2), true);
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
  const ones = table({ a: [1, 2, 3, 4, 5], b: [6, 6, 6, 6, 6] }, 'b', { qty: 2, face: 1, playerId: 'a' });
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

test('dice loss: the loser drops one die and starts the next round', () => {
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
  assert.equal(next.state.turn, 'a', 'a lost the die, so a starts the next round');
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

test('a new game deals five dice to two to six players', () => {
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
  const six = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id, name: id.toUpperCase() }));
  assert.equal(MAX_PLAYERS, 6);
  const full = createGame(six, rng);
  assert.equal(full.ok, true);
  assert.ok(six.every((p) => full.state.dice[p.id].length === START_DICE));
  assert.equal(full.state.palifico, null);
  assert.deepEqual(full.state.palificoUsed, []);
  const seven = createGame([...six, { id: 'g', name: 'G' }], rng);
  assert.equal(seven.ok, false);
  assert.match(seven.error, /6 at most/);
});

// ---- rules approved 2026-12-10: loser starts, no opening on ones, Calza, Palifico, 6 players ----

const trio = [ada, bo, cy];
const at = (dice, turn, bid, extra = {}) => makeState({ players: trio, dice, turn, bid, ...extra });

test('the player who lost the die opens the next round, wherever they sit', () => {
  // c bid, a called and was wrong: a lost the die and opens, not the next seat after a
  const state = at({ a: [2, 2], b: [3, 3], c: [5, 5] }, 'a', { qty: 2, face: 5, playerId: 'c' });
  const called = challenge(state, 'a');
  assert.equal(called.state.reveal.loserId, 'a');
  assert.equal(nextStarter(called.state), 'a');
  assert.equal(continueRound(called.state, () => 0.5).state.turn, 'a');
  // the bidder was caught: the bidder opens
  const caught = challenge(at({ a: [2, 2], b: [3, 3], c: [5, 5] }, 'a', { qty: 4, face: 5, playerId: 'c' }), 'a');
  assert.equal(caught.state.reveal.loserId, 'c');
  assert.equal(continueRound(caught.state, () => 0.5).state.turn, 'c');
  // a player knocked out: the next player still in opens
  const out = challenge(at({ a: [2], b: [3, 3], c: [5, 5] }, 'a', { qty: 2, face: 5, playerId: 'c' }), 'a');
  assert.equal(nextStarter(out.state), 'b');
  assert.equal(continueRound(out.state, () => 0.5).state.turn, 'b');
});

test('the opening bid of a round can be any face but ones', () => {
  const open = at({ a: [1, 1, 3], b: [4, 4], c: [6, 6] }, 'a', null);
  for (let face = 2; face <= 6; face++) assert.equal(bidLegal(open, 1, face), true, `face ${face}`);
  assert.equal(bidLegal(open, 1, 1), false);
  assert.equal(bidLegal(open, 3, 1), false);
  assert.equal(placeBid(open, 'a', 1, 1).ok, false);
  assert.deepEqual(suggestedBid(open), { qty: 1, face: 2 });
  // after an opening bid, switching onto ones is still allowed at half
  const six = placeBid(open, 'a', 4, 6).state;
  assert.equal(bidLegal(six, 2, 1), true);
});

test('Calza: exactly right wins the caller a die back, up to five, and touches nobody else', () => {
  const state = at({ a: [2, 2], b: [3, 5], c: [5, 1] }, 'a', { qty: 3, face: 5, playerId: 'b' });
  assert.equal(countFace(state, 5), 3, 'two fives and a wild one');
  const r = calza(state, 'a');
  assert.equal(r.ok, true);
  assert.equal(r.state.phase, 'reveal');
  assert.equal(r.state.reveal.kind, 'calza');
  assert.equal(r.state.reveal.exact, true);
  assert.equal(r.state.reveal.loserId, null);
  assert.equal(r.state.reveal.gainerId, 'a');
  const next = continueRound(r.state, () => 0.5);
  assert.equal(next.state.dice.a.length, 3, 'the caller gains one');
  assert.equal(next.state.dice.b.length, 2);
  assert.equal(next.state.dice.c.length, 2);
  assert.equal(next.state.turn, 'a', 'the caller opens the next round');
  assert.equal(next.state.palifico, null);
  // a player already on five dice gains nothing, and the others stay as they are
  const full = at({ a: [2, 2, 2, 2, 2], b: [5, 5], c: [5, 3] }, 'a', { qty: 3, face: 5, playerId: 'b' });
  const kept = continueRound(calza(full, 'a').state, () => 0.5).state;
  assert.equal(kept.dice.a.length, 5);
  assert.equal(kept.dice.b.length, 2);
  assert.equal(kept.dice.c.length, 2);
});

test('Calza: over or under costs the caller one die, and the caller still opens', () => {
  const over = at({ a: [2, 2], b: [5, 5], c: [5, 1] }, 'a', { qty: 3, face: 5, playerId: 'b' });
  const tooMany = calza(over, 'a');
  assert.equal(tooMany.state.reveal.exact, false);
  assert.equal(tooMany.state.reveal.loserId, 'a');
  assert.equal(tooMany.state.reveal.gainerId, null);
  const a1 = continueRound(tooMany.state, () => 0.5).state;
  assert.equal(a1.dice.a.length, 1);
  assert.equal(a1.dice.b.length, 2);
  assert.equal(a1.turn, 'a');
  const under = at({ a: [2, 2], b: [5, 3], c: [4, 1] }, 'a', { qty: 3, face: 5, playerId: 'b' });
  assert.equal(calza(under, 'a').state.reveal.loserId, 'a');
  // a caller on one die who is wrong is out, and the next player in opens
  const lone = at({ a: [2], b: [5, 3], c: [4, 4] }, 'a', { qty: 2, face: 5, playerId: 'b' });
  const gone = continueRound(calza(lone, 'a').state, () => 0.5).state;
  assert.equal(gone.dice.a.length, 0);
  assert.equal(gone.turn, 'b');
});

test('Calza: only the player to move, never on their own bid, never before a bid', () => {
  const state = at({ a: [2, 2], b: [5, 5], c: [5, 1] }, 'a', { qty: 3, face: 5, playerId: 'b' });
  assert.equal(calza(state, 'b').ok, false);
  assert.equal(calza(state, 'c').ok, false);
  assert.equal(calza(at({ a: [2], b: [3], c: [4] }, 'a', null), 'a').ok, false);
  const own = at({ a: [2], b: [3], c: [4] }, 'a', { qty: 1, face: 2, playerId: 'a' });
  assert.equal(calza(own, 'a').ok, false);
  const before = structuredClone(state);
  calza(state, 'b');
  assert.deepEqual(state, before);
  assert.equal(calza({ ...state, phase: 'reveal' }, 'a').ok, false);
});

test('Palifico: a player dropping to one die triggers it, once, with three or more players', () => {
  // a has 2 dice and loses one
  const lose = challenge(at({ a: [2, 2], b: [3, 3], c: [5, 5] }, 'a', { qty: 2, face: 5, playerId: 'c' }), 'a');
  const next = continueRound(lose.state, () => 0.5).state;
  assert.equal(next.dice.a.length, 1);
  assert.equal(next.palifico, 'a');
  assert.deepEqual(next.palificoUsed, ['a']);
  assert.equal(next.turn, 'a', 'the one-die player opens the palifico round');
  // the round after, a is still on one die but has had their palifico round
  const again = challenge(placeBid(next, 'a', 1, 2).state, 'b');
  const after = continueRound(again.state, () => 0.5).state;
  assert.equal(after.palifico, null, 'the flag clears after the round');
  const second = at({ a: [2], b: [3, 3], c: [5, 5] }, 'b', { qty: 2, face: 6, playerId: 'a' }, { palificoUsed: ['a'] });
  const lost = challenge(second, 'b');
  const resolved = continueRound(lost.state, () => 0.5).state;
  assert.equal(resolved.dice.b.length, 2);
  // a already used their palifico: dropping to one again (here via a wrong Calza after regaining) does not repeat it
  const regained = at({ a: [2, 2], b: [3, 3], c: [5, 5] }, 'a', { qty: 2, face: 5, playerId: 'c' }, { palificoUsed: ['a'] });
  assert.equal(continueRound(challenge(regained, 'a').state, () => 0.5).state.palifico, null);
});

test('Palifico: never when only two players remain', () => {
  const duel = makeState({ players: two, dice: { a: [2, 2], b: [5, 5, 3] }, turn: 'a', bid: { qty: 2, face: 5, playerId: 'b' } });
  const lost = continueRound(challenge(duel, 'a').state, () => 0.5).state;
  assert.equal(lost.dice.a.length, 1);
  assert.equal(lost.palifico, null);
  assert.deepEqual(lost.palificoUsed, []);
  // a three-player table where the loss also knocks a player out leaves two: no palifico either
  const three = at({ a: [2, 2], b: [3], c: [5, 5] }, 'b', { qty: 2, face: 5, playerId: 'c' });
  const out = continueRound(challenge(three, 'b').state, () => 0.5).state;
  assert.equal(out.dice.b.length, 0);
  assert.equal(out.palifico, null);
});

test('Palifico round: ones are not wild, and the opener’s face is locked, for everyone', () => {
  const round = at({ a: [1], b: [1, 5, 5], c: [5, 6, 1] }, 'a', null, { palifico: 'a' });
  assert.equal(countFace(round, 5), 3, 'the ones do not count as fives');
  assert.equal(countFace(round, 1), 3, 'but a bid on ones counts them');
  // the opener may open on ones in a palifico round, or any face
  assert.equal(bidLegal(round, 1, 1), true);
  const opened = placeBid(round, 'a', 1, 5).state;
  assert.deepEqual(opened.bid.face, 5);
  assert.equal(opened.palifico, 'a');
  // the next player can only raise the quantity of the same face
  assert.equal(bidLegal(opened, 2, 5), true);
  assert.equal(bidLegal(opened, 1, 5), false);
  assert.equal(bidLegal(opened, 2, 6), false, 'no higher face');
  assert.equal(bidLegal(opened, 2, 1), false, 'no switching to ones');
  assert.equal(bidLegal(opened, 4, 2), false, 'no switching to a lower face');
  // the one-die player may not change the face either, when it is their turn again
  const back = placeBid(placeBid(opened, 'b', 2, 5).state, 'c', 3, 5).state;
  assert.equal(back.turn, 'a');
  assert.equal(bidLegal(back, 4, 6), false);
  assert.equal(bidLegal(back, 4, 5), true);
  assert.equal(placeBid(back, 'a', 4, 6).ok, false);
  assert.deepEqual(suggestedBid(back), { qty: 4, face: 5 });
  // a challenge in a palifico round counts no wild ones: the bid on fives sees 3 fives (not the 3 ones)
  const call = challenge({ ...back, bid: { qty: 4, face: 5, playerId: 'a' }, turn: 'b' }, 'b');
  assert.equal(call.state.reveal.actual, 3);
  assert.equal(call.state.reveal.bidTrue, false);
  assert.equal(calza({ ...back, bid: { qty: 3, face: 5, playerId: 'a' }, turn: 'b' }, 'b').state.reveal.exact, true);
});

test('a round after a palifico round is an ordinary round again', () => {
  const round = at({ a: [1], b: [1, 5, 5], c: [5, 6, 1] }, 'b', { qty: 6, face: 5, playerId: 'a' }, { palifico: 'a', palificoUsed: ['a'] });
  const next = continueRound(challenge(round, 'b').state, () => 0.5).state;
  assert.equal(next.palifico, null);
  assert.equal(next.turn, 'b', 'a lost their last die and is out, so the next player in opens');
  assert.equal(next.dice.a.length, 0);
});

test('a full table of six plays down to a winner with every rule in play', () => {
  const six = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id, name: id.toUpperCase() }));
  let seq = 0;
  const rng = () => { seq += 1; return ((seq * 7919) % 1000) / 1000; };
  let state = createGame(six, rng).state;
  let palifico = 0;
  let calzas = 0;
  for (let guard = 0; guard < 2000 && state.phase !== 'done'; guard++) {
    if (state.palifico) palifico += 1;
    const turn = state.turn;
    // alternate: open, then the next player calls liar, calls exact, or raises
    const opened = placeBid(state, turn, 1, 2);
    assert.equal(opened.ok, true, 'opening on twos is legal');
    const second = opened.state.turn;
    const via = guard % 3 === 0 ? calza : challenge;
    if (via === calza) calzas += 1;
    const called = via(opened.state, second);
    assert.equal(called.ok, true);
    state = continueRound(called.state, rng).state;
    assert.ok(Object.values(state.dice).every((d) => d.length <= START_DICE));
    assert.ok(state.palificoUsed.length <= six.length);
  }
  assert.equal(state.phase, 'done');
  assert.equal(state.dice[state.winnerId].length > 0, true);
  assert.ok(palifico > 0, 'a palifico round was played');
  assert.ok(calzas > 0);
});
