import assert from 'node:assert/strict';
import test from 'node:test';
import {
  newGame, apply, legalMoves, legalPlays, botMove, botPass, points, sumPoints, publicView, cardCount, passDirection, passTarget,
  InvalidMove, TARGET,
} from '../public/js/engine.js';

const NAMES = ['You', 'Ada', 'Bo', 'Cy'];
const card = (id) => {
  const rank = id.slice(0, -1);
  const suit = { C: 'clubs', D: 'diamonds', H: 'hearts', S: 'spades' }[id.slice(-1)];
  return { id, rank, suit };
};
const ids = (state) => [...state.hands.flat(), ...state.taken.flat(), ...state.trick.map((p) => p.card)].map((c) => c.id);

// A hand-built mid-hand state. trick is [[seat, id], ...].
function stateWith({ hands, trick = [], turn = 0, trickNo = 1, broken = false, taken, scores = [0, 0, 0, 0], round = 4 }) {
  return {
    names: NAMES, seed: 'fixed', round, moves: 0, scores, winner: null,
    hands: hands.map((h) => h.map(card)), direction: 'hold', passes: [null, null, null, null],
    trick: trick.map(([seat, id]) => ({ seat, card: card(id) })), lastTrick: null,
    taken: taken ? taken.map((h) => h.map(card)) : [[], [], [], []],
    broken, trickNo, last: null, phase: 'play', leader: turn, turn,
  };
}

test('needs exactly four players', () => {
  assert.throws(() => newGame({ names: ['a', 'b', 'c'], seed: 1 }), RangeError);
  assert.throws(() => newGame({ names: ['a', 'b', 'c', 'd', 'e'], seed: 1 }), RangeError);
});

test('the deal is 13 cards each from one 52-card deck, and the same seed deals the same game', () => {
  const g = newGame({ names: NAMES, seed: 'same' });
  assert.deepEqual(g.hands.map((h) => h.length), [13, 13, 13, 13]);
  assert.equal(new Set(ids(g)).size, 52);
  assert.deepEqual(g, newGame({ names: NAMES, seed: 'same' }));
  assert.notDeepEqual(g.hands, newGame({ names: NAMES, seed: 'other' }).hands);
});

test('points: each heart 1, the queen of spades 13, a deck holds 26', () => {
  assert.equal(points(card('2H')), 1);
  assert.equal(points(card('AH')), 1);
  assert.equal(points(card('QS')), 13);
  assert.equal(points(card('KS')), 0);
  assert.equal(points(card('JD')), 0);
  const all = newGame({ names: NAMES, seed: 1 }).hands.flat();
  assert.equal(sumPoints(all), 26);
});

test('pass rotation is left, right, across, hold and then again', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map(passDirection), ['left', 'right', 'across', 'hold', 'left', 'right', 'across', 'hold']);
  assert.equal(passTarget(0, 'left'), 1);
  assert.equal(passTarget(0, 'right'), 3);
  assert.equal(passTarget(0, 'across'), 2);
  assert.equal(passTarget(2, 'left'), 3);
});

test('passing three cards moves them in the hand direction, then the holder of the 2 of clubs leads', () => {
  let g = newGame({ names: NAMES, seed: 'pass' });
  assert.equal(g.phase, 'pass');
  const before = g.hands.map((h) => h.map((c) => c.id));
  const picks = before.map((h) => h.slice(0, 3));
  for (let seat = 0; seat < 4; seat += 1) {
    assert.equal(g.turn, seat);
    g = apply(g, { type: 'passCards', ids: picks[seat] });
  }
  assert.equal(g.phase, 'play');
  for (let seat = 0; seat < 4; seat += 1) {
    assert.equal(g.hands[seat].length, 13);
    const from = (seat + 3) % 4; // left pass: seat receives from the seat before it
    for (const id of picks[from]) assert.ok(g.hands[seat].some((c) => c.id === id), `${seat} got ${id}`);
    for (const id of picks[seat]) assert.ok(!g.hands[seat].some((c) => c.id === id) || picks[from].includes(id));
  }
  assert.ok(g.hands[g.turn].some((c) => c.id === '2C'));
  assert.equal(new Set(ids(g)).size, 52);
});

test('a pass must be exactly three different cards from your own hand', () => {
  const g = newGame({ names: NAMES, seed: 'pass' });
  const mine = g.hands[0].map((c) => c.id);
  assert.throws(() => apply(g, { type: 'passCards', ids: mine.slice(0, 2) }), InvalidMove);
  assert.throws(() => apply(g, { type: 'passCards', ids: [mine[0], mine[0], mine[1]] }), InvalidMove);
  assert.throws(() => apply(g, { type: 'passCards', ids: [mine[0], mine[1], g.hands[1][0].id] }), InvalidMove);
  assert.throws(() => apply(g, { type: 'play', id: mine[0] }), InvalidMove);
});

test('the fourth hand is a hold: no pass, straight to play', () => {
  let g = newGame({ names: NAMES, seed: 'hold' });
  g = { ...g, round: 3 };
  g = { ...g, scores: [10, 10, 10, 10] };
  const done = { ...g, phase: 'round-over' };
  const next = apply(done, { type: 'nextRound' });
  assert.equal(next.round, 4);
  assert.equal(next.direction, 'hold');
  assert.equal(next.phase, 'play');
  assert.ok(next.hands[next.turn].some((c) => c.id === '2C'));
});

test('the 2 of clubs must lead the first trick', () => {
  const g = stateWith({ trickNo: 0, turn: 1, hands: [['3C'], ['2C', 'AS', 'KD'], ['4C'], ['5C']] });
  assert.deepEqual(legalPlays(g).map((c) => c.id), ['2C']);
  assert.throws(() => apply(g, { type: 'play', id: 'AS' }), /2 of clubs/);
});

test('you must follow suit when you can', () => {
  const g = stateWith({ turn: 1, trick: [[0, '5D']], hands: [['9D'], ['2D', 'AD', 'KC', 'QH'], ['3C'], ['4C']] });
  assert.deepEqual(legalPlays(g).map((c) => c.id).sort(), ['2D', 'AD']);
  assert.throws(() => apply(g, { type: 'play', id: 'KC' }), /follow diamonds/);
});

test('void in the suit led: anything goes after the first trick', () => {
  const g = stateWith({ turn: 1, trick: [[0, '5D']], hands: [['9D'], ['KC', 'QS', 'AH'], ['3C'], ['4C']] });
  assert.equal(legalPlays(g).length, 3);
});

test('no points on the first trick unless that is all you hold', () => {
  const trick = [[0, '2C']];
  const mixed = stateWith({ trickNo: 0, turn: 1, trick, hands: [['9C'], ['KD', 'QS', 'AH'], ['3C'], ['4C']] });
  assert.deepEqual(legalPlays(mixed).map((c) => c.id), ['KD']);
  assert.throws(() => apply(mixed, { type: 'play', id: 'QS' }), /no points on the first trick/);
  const onlyPoints = stateWith({ trickNo: 0, turn: 1, trick, hands: [['9C'], ['QS', 'AH', '3H'], ['3C'], ['4C']] });
  assert.equal(legalPlays(onlyPoints).length, 3);
  // following clubs on the first trick is always allowed (clubs carry no points)
  const follow = stateWith({ trickNo: 0, turn: 1, trick, hands: [['9C'], ['KC', 'QS'], ['3C'], ['4C']] });
  assert.deepEqual(legalPlays(follow).map((c) => c.id), ['KC']);
});

test('hearts cannot lead until broken, unless you hold only hearts', () => {
  const closed = stateWith({ turn: 0, hands: [['3H', 'QS', '5D'], ['2C'], ['3C'], ['4C']] });
  assert.deepEqual(legalPlays(closed).map((c) => c.id).sort(), ['5D', 'QS']);
  assert.throws(() => apply(closed, { type: 'play', id: '3H' }), /hearts cannot lead/);
  const open = { ...closed, broken: true };
  assert.equal(legalPlays(open).length, 3);
  const onlyHearts = stateWith({ turn: 0, hands: [['3H', '9H'], ['2C'], ['3C'], ['4C']] });
  assert.equal(legalPlays(onlyHearts).length, 2);
});

test('the queen of spades does not break hearts, a heart does', () => {
  let g = stateWith({ turn: 0, trick: [], hands: [['9D', '3S'], ['QS', '2H'], ['3C', '4C'], ['5C', '6C']] });
  g = apply(g, { type: 'play', id: '9D' });
  g = apply(g, { type: 'play', id: 'QS' });
  assert.equal(g.broken, false);
  g = apply(g, { type: 'play', id: '3C' });
  g = apply(g, { type: 'play', id: '5C' });
  assert.equal(g.trick.length, 0);
  const h = stateWith({ turn: 1, trick: [[0, '9D']], hands: [['3S'], ['2H', '3D'], ['3C'], ['5C']] });
  assert.equal(h.broken, false);
});

test('a heart played on a trick breaks hearts', () => {
  const g = stateWith({ turn: 1, trick: [[0, '9D']], hands: [['3S'], ['2H', 'KC'], ['3C'], ['5C']] });
  const next = apply(g, { type: 'play', id: '2H' });
  assert.equal(next.broken, true);
});

test('the highest card of the suit led wins the trick, takes the cards and leads next', () => {
  let g = stateWith({ turn: 0, trick: [], hands: [['9D'], ['KD'], ['AC'], ['QH', 'QD']] });
  g = { ...g, hands: g.hands.map((h, i) => (i === 3 ? [card('QD')] : h)) };
  for (const [seat, id] of [[0, '9D'], [1, 'KD'], [2, 'AC'], [3, 'QD']]) {
    assert.equal(g.turn, seat);
    g = apply(g, { type: 'play', id });
  }
  assert.equal(g.lastTrick.winner, 1);
  assert.equal(g.turn, 1);
  assert.equal(g.leader, 1);
  assert.equal(g.taken[1].length, 4);
  assert.equal(g.trick.length, 0);
});

test('an off-suit card never wins, even a heart or the ace', () => {
  let g = stateWith({ turn: 0, trick: [], broken: true, hands: [['3D'], ['AS'], ['AH'], ['5D']] });
  for (const [seat, id] of [[0, '3D'], [1, 'AS'], [2, 'AH'], [3, '5D']]) g = apply(g, { type: 'play', id });
  assert.equal(g.lastTrick.winner, 3);
  assert.equal(g.lastTrick.points, 1);
});

// One-trick-left helper: the hand ends when the 13th trick completes.
function lastTrickState({ taken, scores }) {
  return stateWith({ turn: 0, trickNo: 12, scores, taken, hands: [['2D'], ['3D'], ['4D'], ['5D']] });
}
function playOut(g) {
  for (const [seat, id] of [[0, '2D'], [1, '3D'], [2, '4D'], [3, '5D']]) g = apply(g, { type: 'play', id });
  return g;
}
const hearts = ['AH', '2H', '3H', '4H', '5H', '6H', '7H', '8H', '9H', '10H', 'JH', 'QH', 'KH'];

test('scoring: hearts count 1 each and the queen of spades 13', () => {
  // seat 3 wins the last trick (5D): add 0. Split the 26 points.
  const taken = [['QS', ...hearts.slice(0, 2)], hearts.slice(2, 7), hearts.slice(7, 10), hearts.slice(10)];
  const g = playOut(lastTrickState({ taken, scores: [10, 20, 30, 40] }));
  assert.deepEqual(g.last.raw, [15, 5, 3, 3]);
  assert.deepEqual(g.scores, [25, 25, 33, 43]);
  assert.equal(g.last.moon, null);
  assert.equal(g.phase, 'round-over');
});

test('shooting the moon: the shooter scores 0 and the other three score 26 each', () => {
  const taken = [[], [], [], ['QS', ...hearts]];
  const g = playOut(lastTrickState({ taken, scores: [10, 20, 30, 40] }));
  assert.equal(g.last.moon, 3);
  assert.deepEqual(g.last.gain, [26, 26, 26, 0]);
  assert.deepEqual(g.scores, [36, 46, 56, 40]);
});

test('taking every heart but not the queen of spades is not a moon', () => {
  const taken = [['QS'], [], [], hearts];
  const g = playOut(lastTrickState({ taken, scores: [0, 0, 0, 0] }));
  assert.equal(g.last.moon, null);
  assert.deepEqual(g.scores, [13, 0, 0, 13]);
});

test('the game ends when someone reaches 100 and the lowest score wins', () => {
  const taken = [['QS', ...hearts.slice(0, 2)], hearts.slice(2, 7), hearts.slice(7, 10), hearts.slice(10)];
  const g = playOut(lastTrickState({ taken, scores: [90, 50, 60, 70] }));
  assert.equal(g.scores[0], 105);
  assert.equal(g.phase, 'game-over');
  assert.equal(g.winner, 1);
  assert.throws(() => apply(g, { type: 'nextRound' }), InvalidMove);
});

test('under 100 the next hand is dealt, and a tie for lowest after 100 plays on', () => {
  const taken = [['QS', ...hearts.slice(0, 2)], hearts.slice(2, 7), hearts.slice(7, 10), hearts.slice(10)];
  const a = playOut(lastTrickState({ taken, scores: [10, 10, 10, 10] }));
  assert.equal(a.phase, 'round-over');
  const tie = playOut(lastTrickState({ taken, scores: [85, 95, 0, 0] }));
  // scores become [100, 100, 3, 3]: 100 reached, but seats 2 and 3 tie for lowest
  assert.deepEqual(tie.scores, [100, 100, 3, 3]);
  assert.equal(tie.phase, 'round-over');
  assert.equal(TARGET, 100);
});

test('a moon that pushes someone over 100 ends the game for the shooter', () => {
  const taken = [[], [], [], ['QS', ...hearts]];
  const g = playOut(lastTrickState({ taken, scores: [80, 80, 80, 60] }));
  assert.deepEqual(g.scores, [106, 106, 106, 60]);
  assert.equal(g.phase, 'game-over');
  assert.equal(g.winner, 3);
});

test('nextRound deals again and rotates the pass', () => {
  const taken = [['QS', ...hearts.slice(0, 2)], hearts.slice(2, 7), hearts.slice(7, 10), hearts.slice(10)];
  const done = playOut(lastTrickState({ taken, scores: [0, 0, 0, 0] }));
  const next = apply(done, { type: 'nextRound' });
  assert.equal(next.round, 5);
  assert.equal(next.direction, 'left');
  assert.equal(next.phase, 'pass');
  assert.deepEqual(next.scores, done.scores);
  assert.throws(() => apply(newGame({ names: NAMES, seed: 1 }), { type: 'nextRound' }), InvalidMove);
});

test('the public view carries no hands', () => {
  const g = newGame({ names: NAMES, seed: 'view' });
  const v = publicView(g);
  assert.deepEqual(v.counts, [13, 13, 13, 13]);
  assert.equal(JSON.stringify(v).includes(g.hands[0][0].id + '"'), false);
  assert.equal(cardCount(g), 52);
});

test('bots pass three cards, and shed the queen of spades first', () => {
  const g = newGame({ names: NAMES, seed: 'botpass' });
  for (let s = 0; s < 4; s += 1) assert.equal(botPass(g, s).length, 3);
  const withQueen = { ...g, hands: g.hands.map((h, i) => (i === 0 ? ['QS', '2C', '3C', '4C', '5C', '6C', '7C', '8C', '9C', '10C', '2D', '3D', '4D'].map(card) : h)) };
  assert.ok(botPass(withQueen, 0).includes('QS'));
});

test('bot play: dumps the queen of spades when void, ducks when it can, never leads a heart unbroken', () => {
  const dump = stateWith({ turn: 1, trick: [[0, '5D']], hands: [['9D'], ['KC', 'QS', 'AH'], ['3C'], ['4C']] });
  assert.equal(botMove(dump).id, 'QS');
  const duck = stateWith({ turn: 1, trick: [[0, '9D']], hands: [['9C'], ['2D', '5D', 'KD'], ['3C'], ['4C']] });
  assert.equal(botMove(duck).id, '5D');
  const lead = stateWith({ turn: 0, hands: [['2H', '9D', 'KC'], ['3C'], ['4C'], ['5C']] });
  assert.notEqual(botMove(lead).id, '2H');
  const heartsDump = stateWith({ turn: 1, trick: [[0, '5D']], hands: [['9D'], ['KC', '9H', 'AH'], ['3C'], ['4C']] });
  assert.equal(botMove(heartsDump).id, 'AH');
});

test('bots play whole games under a seed: legal, 26 points a hand, same result every time', () => {
  function play(seed) {
    let g = newGame({ names: NAMES, seed });
    let guard = 0;
    while (g.phase !== 'game-over' && guard < 5000) {
      guard += 1;
      if (g.phase === 'round-over') {
        assert.equal(g.last.raw.reduce((a, b) => a + b, 0), 26);
        assert.equal(cardCount(g), 52);
      }
      g = apply(g, botMove(g));
      assert.equal(cardCount(g), 52);
    }
    assert.equal(g.phase, 'game-over');
    assert.ok(Math.max(...g.scores) >= TARGET);
    assert.equal(g.scores[g.winner], Math.min(...g.scores));
    return g.scores.join();
  }
  for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) assert.equal(play(seed), play(seed));
});

test('legalMoves lists plays during play and nextRound between hands', () => {
  const g = stateWith({ turn: 0, hands: [['9D', 'KC'], ['3C'], ['4C'], ['5C']] });
  assert.deepEqual(legalMoves(g).map((m) => m.id).sort(), ['9D', 'KC']);
  assert.deepEqual(legalMoves({ ...g, phase: 'round-over' }), [{ type: 'nextRound' }]);
  assert.deepEqual(legalMoves(newGame({ names: NAMES, seed: 1 })), []);
});
