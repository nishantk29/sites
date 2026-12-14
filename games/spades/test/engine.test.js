import assert from 'node:assert/strict';
import test from 'node:test';
import { makeCard } from '../public/js/card-table/cards.js';
import { createRng } from '../public/js/card-table/cards.js';
import {
  newGame, apply, legalPlays, legalMoves, trickWinner, scoreTeam, gameWinner, botMove, botBid, estimateTricks,
  cardCount, publicView, InvalidMove, TARGET, LOSE_AT, dealerFor, teamOf,
} from '../public/js/engine.js';

const NAMES = ['You', 'West', 'North', 'East'];
const card = (code) => makeCard(code.slice(0, -1), { S: 'spades', H: 'hearts', C: 'clubs', D: 'diamonds' }[code.slice(-1)]);
const hand = (...codes) => codes.map(card);
const base = (over = {}) => ({ ...newGame({ names: NAMES, seed: 'x' }), ...over });

test('deals 13 cards to each of four players, left of the dealer bids first', () => {
  const g = newGame({ names: NAMES, seed: 'a' });
  assert.deepEqual(g.hands.map((h) => h.length), [13, 13, 13, 13]);
  assert.equal(new Set(g.hands.flat().map((c) => c.id)).size, 52);
  assert.equal(g.phase, 'bid');
  assert.equal(g.turn, (dealerFor(1) + 1) % 4);
  assert.equal(dealerFor(2), (dealerFor(1) + 1) % 4, 'the deal rotates');
  assert.throws(() => newGame({ names: ['a', 'b', 'c'], seed: 1 }), RangeError);
});

test('same seed, same deal; different seed, different deal', () => {
  const a = newGame({ names: NAMES, seed: 's1' });
  const b = newGame({ names: NAMES, seed: 's1' });
  const c = newGame({ names: NAMES, seed: 's2' });
  assert.deepEqual(a.hands, b.hands);
  assert.notDeepEqual(a.hands, c.hands);
});

test('bids go once round from the dealer\'s left, 0 (Nil) to 13, then play starts with the first bidder', () => {
  let g = newGame({ names: NAMES, seed: 'b' });
  const first = g.turn;
  assert.throws(() => apply(g, { type: 'bid', bid: 14 }), InvalidMove);
  assert.throws(() => apply(g, { type: 'bid', bid: -1 }), InvalidMove);
  assert.throws(() => apply(g, { type: 'bid', bid: 2.5 }), InvalidMove);
  assert.throws(() => apply(g, { type: 'play', id: g.hands[g.turn][0].id }), InvalidMove);
  for (const bid of [3, 0, 13, 4]) g = apply(g, { type: 'bid', bid });
  assert.equal(g.phase, 'play');
  assert.equal(g.turn, first);
  assert.equal(g.bids[first], 3);
  assert.throws(() => apply(g, { type: 'bid', bid: 1 }), InvalidMove);
});

test('the first lead cannot be a spade; spades lead once broken or when only spades remain', () => {
  const g = base({ phase: 'play', turn: 0, trick: [], broken: false, hands: [hand('AS', '2H'), [], [], []] });
  assert.deepEqual(legalPlays(g).map((c) => c.id), ['2H']);
  assert.throws(() => apply(g, { type: 'play', id: 'AS' }), /not broken/);
  const only = { ...g, hands: [hand('AS', 'KS'), [], [], []] };
  assert.equal(legalPlays(only).length, 2);
  const broken = { ...g, broken: true };
  assert.equal(legalPlays(broken).length, 2);
});

test('you must follow suit when you can; any card when void; a spade discard breaks spades', () => {
  const g = base({
    phase: 'play', turn: 1, trickNo: 0, broken: false, bids: [3, 3, 3, 3],
    trick: [{ seat: 0, card: card('5H') }],
    hands: [[], hand('2H', 'KH', 'AS'), hand('9C', '3S'), hand('4D')],
  });
  assert.deepEqual(legalPlays(g).map((c) => c.id).sort(), ['2H', 'KH']);
  assert.throws(() => apply(g, { type: 'play', id: 'AS' }), /follow suit/);
  const void1 = { ...g, hands: [[], hand('AS', '9C'), [], []] };
  assert.equal(legalPlays(void1).length, 2);
  const after = apply(void1, { type: 'play', id: 'AS' });
  assert.equal(after.broken, true);
});

test('trick winner: highest of the suit led, unless a spade is played; off-suit discards never win', () => {
  const t = (...cs) => cs.map((c, i) => ({ seat: i, card: card(c) }));
  assert.equal(trickWinner(t('5H', 'KH', '9D', 'AC')), 1);
  assert.equal(trickWinner(t('5H', 'KH', '2S', 'AH')), 2);
  assert.equal(trickWinner(t('5H', '3S', 'QS', 'AH')), 2);
  assert.equal(trickWinner(t('5H', 'AD', 'AC', '6H')), 3);
  assert.equal(trickWinner(t('AS', 'KS', '2S', '3S')), 0);
});

test('a finished trick goes to its winner, who leads next', () => {
  let g = base({
    phase: 'play', turn: 0, lead: 0, trickNo: 0, broken: true, bids: [1, 1, 1, 1], taken: [0, 0, 0, 0],
    hands: [hand('AH', '2C'), hand('KH', '3C'), hand('QH', '4C'), hand('2S', '5C')],
  });
  for (const id of ['AH', 'KH', 'QH', '2S']) g = apply(g, { type: 'play', id });
  assert.deepEqual(g.taken, [0, 0, 0, 1]);
  assert.equal(g.turn, 3);
  assert.equal(g.lastTrick.winner, 3);
  assert.equal(g.lastTrick.cards.length, 4);
  assert.equal(g.trick.length, 0);
});

const S = (bids, taken, team = 0, bags = 0) => scoreTeam({ bids, taken, team, bags });

test('a made bid scores 10 a trick plus 1 per overtrick; a set bid loses 10 a trick', () => {
  assert.equal(S([3, 0, 2, 0].map((b, i) => (i % 2 ? 1 : b)), [3, 0, 2, 0]).gain, 50);
  const over = S([3, 1, 2, 1], [4, 0, 3, 0]);
  assert.equal(over.points, 52);
  assert.equal(over.newBags, 2);
  const set = S([4, 1, 3, 1], [2, 0, 3, 0]);
  assert.equal(set.points, -70);
  assert.equal(set.made, false);
  assert.equal(set.newBags, 0);
});

test('ten bags cost 100 points and the remainder carries (Pagat example: 337, bid 5, win 8 -> 290)', () => {
  const r = S([3, 1, 2, 1], [5, 0, 3, 0], 0, 7); // bid 5, won 8: +53, bags 7+3 = 10
  assert.equal(r.points, 53);
  assert.equal(r.penalty, 100);
  assert.equal(r.bags, 0);
  assert.equal(337 + r.gain, 290);
  const nine = S([3, 1, 2, 1], [6, 0, 3, 0], 0, 7); // won 9: +54, bags 11 -> one penalty, 1 left
  assert.equal(337 + nine.gain, 291);
  assert.equal(nine.bags, 1);
  const twenty = S([3, 1, 2, 1], [9, 0, 3, 0], 0, 9); // 7 over + 9 = 16: one penalty
  assert.equal(twenty.penalty, 100);
  assert.equal(twenty.bags, 6);
});

test('Nil made scores +100; Nil failed scores -100, the Nil bidder\'s tricks are bags and do not help the partner', () => {
  const made = S([0, 1, 4, 1], [0, 0, 4, 0]);
  assert.equal(made.nilPoints, 100);
  assert.equal(made.gain, 140);
  const failed = S([0, 1, 4, 1], [2, 0, 4, 0]);
  assert.equal(failed.nilPoints, -100);
  assert.equal(failed.counted, 4);
  assert.equal(failed.newBags, 2);
  assert.equal(failed.gain, 40 - 100);
  // the Nil bidder's tricks cannot rescue a partner who fell short
  const short = S([0, 1, 4, 1], [3, 0, 3, 0]);
  assert.equal(short.made, false);
  assert.equal(short.points, -40);
  assert.equal(short.newBags, 3);
});

test('both partners on Nil each score their own Nil', () => {
  const r = S([0, 1, 0, 1], [0, 0, 1, 0]);
  assert.equal(r.contract, 0);
  assert.equal(r.made, null);
  assert.equal(r.nilPoints, 0);
  assert.equal(r.nilResults.length, 2);
  assert.equal(r.newBags, 1);
});

test('game end: 500 wins, -200 loses, both over 500 higher wins, exact ties play on', () => {
  assert.equal(TARGET, 500);
  assert.equal(LOSE_AT, -200);
  assert.equal(gameWinner([499, 100]), null);
  assert.equal(gameWinner([500, 100]), 0);
  assert.equal(gameWinner([100, 520]), 1);
  assert.equal(gameWinner([520, 540]), 1);
  assert.equal(gameWinner([510, 510]), null);
  assert.equal(gameWinner([-200, 10]), 1);
  assert.equal(gameWinner([-199, 10]), null);
  assert.equal(gameWinner([500, -250]), 0);
  assert.equal(gameWinner([-250, -210]), 1);
  assert.equal(gameWinner([-210, -210]), null);
});

test('the computer bids sensibly: strong spades bid high, a weak low hand goes Nil, never past the limits', () => {
  const strong = hand('AS', 'KS', 'QS', 'JS', '9S', '5S', 'AH', 'KH', 'AC', '3C', '2D', '4D', '5D');
  const weak = hand('2S', '5S', '3H', '4H', '7H', '2C', '6C', '8C', '3D', '5D', '9D', '4C', '9H');
  assert.ok(estimateTricks(strong) > 5);
  const g = base({ phase: 'bid', turn: 0, bids: [null, null, null, null], hands: [strong, weak, weak, weak] });
  const hi = botBid(g, 0);
  assert.ok(hi >= 5 && hi <= 8, `strong bid ${hi}`);
  assert.equal(botBid(g, 1), 0, 'weak hand goes Nil');
  const partnerNil = { ...g, bids: [null, null, 0, null] };
  assert.ok(botBid(partnerNil, 0) >= 3, 'covers a Nil partner');
  assert.notEqual(botBid({ ...g, bids: [null, null, 0, null] }, 1) , null);
});

// A full game between four computers, to game over, checking the rules as it goes.
function playOut(seed, limit = 4000) {
  let g = newGame({ names: NAMES, seed });
  let hands = 0;
  let guard = 0;
  while (g.phase !== 'game-over') {
    guard += 1;
    assert.ok(guard < limit * 60, 'game did not end');
    const mv = botMove(g);
    const legal = legalMoves(g);
    if (g.phase === 'play') assert.ok(legal.some((m) => m.id === mv.id), 'bot played an illegal card');
    assert.equal(cardCount(g), 52);
    g = apply(g, mv);
    if (g.phase === 'hand-over' || g.phase === 'game-over') {
      hands += 1;
      assert.equal(g.taken.reduce((a, b) => a + b, 0), 13);
      assert.equal(g.summary.teams.reduce((n, t) => n + t.tricks, 0), 13);
    }
  }
  return { g, hands };
}

test('four computers play whole seeded games to the end, legally, with 52 cards and 13 tricks every hand', () => {
  for (const seed of ['g1', 'g2', 'g3', 'g4', 'g5', 'g6']) {
    const { g, hands } = playOut(seed);
    assert.ok([0, 1].includes(g.winner));
    assert.ok(hands >= 3, 'a game lasts several hands');
    const s = g.scores;
    assert.ok(s[g.winner] >= TARGET || s[1 - g.winner] <= LOSE_AT);
  }
});

test('computer play is deterministic: the same seed replays move for move', () => {
  const a = playOut('det');
  const b = playOut('det');
  assert.deepEqual(a.g.history, b.g.history);
  assert.equal(a.g.moves, b.g.moves);
});

test('the computer reads only its own hand: shuffling the other hands does not change its move', () => {
  let g = newGame({ names: NAMES, seed: 'peek' });
  while (g.phase === 'bid') g = apply(g, botMove(g));
  for (let i = 0; i < 9; i += 1) g = apply(g, botMove(g));
  const me = g.turn;
  const rng = createRng('swap');
  const others = [0, 1, 2, 3].filter((s) => s !== me);
  const pool = others.flatMap((s) => g.hands[s]).sort(() => rng() - 0.5);
  const sizes = others.map((s) => g.hands[s].length);
  const hands = g.hands.map((h) => h.slice());
  let at = 0;
  others.forEach((s, i) => { hands[s] = pool.slice(at, at + sizes[i]); at += sizes[i]; });
  assert.deepEqual(botMove({ ...g, hands }), botMove(g));
});

// Seeded random-legal player for the strength check.
function randomMove(g, rng) {
  if (g.phase === 'bid') return { type: 'bid', bid: Math.floor(rng() * 7) };
  const ms = legalMoves(g);
  return ms[Math.floor(rng() * ms.length)];
}

test('the computer beats a random player over a set of seeded hands', () => {
  let wins = 0;
  const N = 24;
  for (let i = 0; i < N; i += 1) {
    const rng = createRng(`rnd${i}`);
    let g = newGame({ names: NAMES, seed: `strength${i}` });
    const botTeam = i % 2;
    let guard = 0;
    while (g.phase !== 'game-over' && guard < 20000) {
      guard += 1;
      if (g.phase === 'hand-over') { g = apply(g, { type: 'nextHand' }); continue; }
      g = apply(g, teamOf(g.turn) === botTeam ? botMove(g) : randomMove(g, rng));
    }
    if (g.winner === botTeam) wins += 1;
  }
  assert.ok(wins >= N * 0.75, `the computer won ${wins} of ${N}`);
});

test('publicView carries no hands', () => {
  const v = publicView(newGame({ names: NAMES, seed: 'v' }));
  assert.equal(v.hands, undefined);
  assert.deepEqual(v.counts, [13, 13, 13, 13]);
});

test('nextHand deals a fresh hand and carries scores and bags', () => {
  let g = newGame({ names: NAMES, seed: 'n' });
  while (g.phase !== 'hand-over' && g.phase !== 'game-over') g = apply(g, botMove(g));
  assert.throws(() => apply({ ...g, phase: 'play' }, { type: 'nextHand' }), InvalidMove);
  if (g.phase === 'hand-over') {
    const n = apply(g, { type: 'nextHand' });
    assert.equal(n.hand, 2);
    assert.equal(n.phase, 'bid');
    assert.deepEqual(n.scores, g.scores);
    assert.deepEqual(n.bags, g.bags);
    assert.equal(n.dealer, dealerFor(2));
    assert.equal(n.history.length, 1);
  }
});
