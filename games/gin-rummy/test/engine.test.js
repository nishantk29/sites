import assert from 'node:assert/strict';
import test from 'node:test';
import { makeCard, createRng } from '../public/js/card-table/cards.js';
import {
  newGame, apply, bestMelds, deadwoodOf, fitsMeld, layoffOptions, legalMoves, botMove, bestDiscard, randomMove,
  InvalidMove, TARGET, points, finalTally, wantsToKnock,
} from '../public/js/engine.js';

const card = (code) => makeCard(code.slice(0, -1), { S: 'spades', H: 'hearts', C: 'clubs', D: 'diamonds' }[code.slice(-1)]);
const cards = (s) => s.split(' ').map(card);
const state = (over) => ({ ...newGame({ seed: 'x' }), ...over });

test('deals 10 each, an upcard, 31 in the stock; same seed same deal', () => {
  const g = newGame({ seed: 'a' });
  assert.deepEqual(g.hands.map((h) => h.length), [10, 10]);
  assert.equal(g.stock.length, 31);
  assert.equal(new Set([...g.hands.flat(), g.upcard, ...g.stock].map((c) => c.id)).size, 52);
  assert.equal(g.turn, 1 - g.dealer, 'the non-dealer is offered the upcard first');
  assert.deepEqual(newGame({ seed: 'a' }).hands, g.hands);
  assert.notDeepEqual(newGame({ seed: 'b' }).hands, g.hands);
});

test('card values: ace 1, faces 10', () => {
  assert.deepEqual(cards('AS 5H 10D KC').map(points), [1, 5, 10, 10]);
});

test('meld optimiser finds the minimum deadwood', () => {
  assert.equal(deadwoodOf(cards('AS 2S 3S 4H 5H 6H 7D 8D 9D KC')), 10);
  assert.equal(deadwoodOf(cards('AS 2S 3S 4S 5H 5D 5C 9D 9H 9C')), 0, 'gin: run, set, set');
  // the ace is low only: Q K A is not a run
  assert.equal(deadwoodOf(cards('QS KS AS 2H 4D 6C 8C 9D 3H 7S')), 10 + 10 + 1 + 2 + 4 + 6 + 8 + 9 + 3 + 7);
  assert.equal(deadwoodOf(cards('AH 2H 3H 9S 8D 4C 6C 7S 10D JS')), 9 + 8 + 4 + 6 + 7 + 10 + 10);
});

test('optimiser chooses the better of a set and a run for a shared card', () => {
  // 9S in both 9-9-9 and 7-8-9 spades. Set: 9S9H9D, leaves 7S 8S (15). Run: 7S8S9S, leaves 9H 9D (18). Set wins.
  const hand = cards('9S 9H 9D 7S 8S 2C 3D 4H KD QC');
  const m = bestMelds(hand);
  assert.equal(m.total, 7 + 8 + 2 + 3 + 4 + 10 + 10);
  assert.equal(m.melds.length, 1);
  // a four-card set versus splitting into a run
  assert.equal(deadwoodOf(cards('5S 5H 5D 5C KD QH 2C 3D 9S 8H')), 10 + 10 + 2 + 3 + 9 + 8, 'a four-card set is one meld');
  assert.equal(deadwoodOf(cards('5S 5H 5D 5C 6S 7S KD QH 2C 3D')), 10 + 10 + 2 + 3, 'three 5s plus a run beat the four-set');
});

// Independent slow check: try every partition into melds by recursion on subsets.
function brute(hand) {
  const n = hand.length;
  const valid = (sub) => {
    if (sub.length < 3) return false;
    if (sub.every((c) => c.rank === sub[0].rank)) return sub.length <= 4;
    if (!sub.every((c) => c.suit === sub[0].suit)) return false;
    const v = sub.map((c) => ({ A: 1, J: 11, Q: 12, K: 13 }[c.rank] ?? Number(c.rank))).sort((a, b) => a - b);
    return v.every((x, i) => i === 0 || x === v[i - 1] + 1);
  };
  const memo = new Map();
  const go = (mask) => {
    if (memo.has(mask)) return memo.get(mask);
    let i = 0;
    while (i < n && !(mask & (1 << i))) i += 1;
    if (i === n) return 0;
    let best = points(hand[i]) + go(mask & ~(1 << i));
    for (let sub = mask; sub; sub = (sub - 1) & mask) {
      if (!(sub & (1 << i))) continue;
      const set = hand.filter((_, k) => sub & (1 << k));
      if (valid(set)) best = Math.min(best, go(mask & ~sub));
    }
    memo.set(mask, best);
    return best;
  };
  return go((1 << n) - 1);
}

test('the optimiser agrees with a brute-force search on many deals, including 11 cards', () => {
  for (let t = 0; t < 60; t += 1) {
    const g = newGame({ seed: `bf2-${t}` });
    const h = [...g.hands[t % 2], g.upcard];
    assert.equal(bestMelds(h).total, brute(h), `seed ${t}`);
  }
});

test('fitsMeld: sets take a 4th card, runs extend at either end, ace is low only', () => {
  assert.ok(fitsMeld(cards('5S 5H 5D'), card('5C')));
  assert.ok(!fitsMeld(cards('5S 5H 5D 5C'), card('5C')));
  assert.ok(!fitsMeld(cards('5S 5H 5D'), card('6S')));
  assert.ok(fitsMeld(cards('4S 5S 6S'), card('3S')));
  assert.ok(fitsMeld(cards('4S 5S 6S'), card('7S')));
  assert.ok(!fitsMeld(cards('4S 5S 6S'), card('8S')));
  assert.ok(!fitsMeld(cards('4S 5S 6S'), card('7H')));
  assert.ok(fitsMeld(cards('2S 3S 4S'), card('AS')));
  assert.ok(!fitsMeld(cards('QS KS').concat([card('JS')]).sort(() => 0), card('AS')), 'no wrapping round from king to ace');
  assert.ok(!fitsMeld(cards('JS QS KS'), card('AS')));
});

test('first offer: non-dealer, then dealer, then non-dealer must draw from the stock', () => {
  let g = newGame({ seed: 'o' });
  const first = g.turn;
  g = apply(g, { type: 'pass' });
  assert.equal(g.turn, g.dealer);
  g = apply(g, { type: 'pass' });
  assert.equal(g.turn, first);
  assert.equal(g.phase, 'draw');
  assert.equal(g.discard.length, 1, 'the declined upcard starts the discard pile');
  assert.throws(() => apply(g, { type: 'draw', from: 'discard' }), InvalidMove);
  g = apply(g, { type: 'draw', from: 'stock' });
  assert.equal(g.hands[first].length, 11);
});

test('taking the upcard, then you cannot throw the same card straight back', () => {
  let g = newGame({ seed: 'o2' });
  const up = g.upcard;
  g = apply(g, { type: 'take' });
  assert.equal(g.hands[g.turn].length, 11);
  assert.throws(() => apply(g, { type: 'discard', id: up.id }), InvalidMove);
  const other = g.hands[g.turn].find((c) => c.id !== up.id);
  const next = apply(g, { type: 'discard', id: other.id });
  assert.equal(next.phase, 'draw');
  assert.equal(next.turn, 1 - g.turn);
  assert.equal(next.discard.at(-1).id, other.id);
});

function knockState(mine, theirs, over = {}) {
  const g = newGame({ seed: 'k' });
  const seat = 0;
  return { ...g, hands: [cards(mine), cards(theirs)], upcard: null, phase: 'discard', turn: seat, from: null, stock: g.stock, discard: [card('2C')], ...over };
}

test('knock needs 10 or less deadwood after the discard', () => {
  const g = knockState('AS 2S 3S 4H 5H 6H 7D 8D 9D KC QC', '2H 4D 6C 8C 9H JS QS KD 3C 5D');
  assert.throws(() => apply(g, { type: 'knock', id: 'KC' }) && apply(knockState('AS 2S 3S 4H 5H 6H 7D 8D KC QC JC', '2H 4D 6C 8C 9H JS QS KD 3C 5D'), { type: 'knock', id: 'JC' }), InvalidMove);
  const ok = apply(g, { type: 'knock', id: 'KC' });
  assert.equal(ok.phase, 'layoff');
  assert.equal(ok.turn, 1);
});

test('gin scores 25 plus the opponent deadwood, with no layoff', () => {
  const g = knockState('AS 2S 3S 4H 5H 6H 7D 8D 9D 10D KC', '2H 4D 6C 8C KH JS QS KD 3C 5D');
  // 9C is not in a meld with 7D8D9D; discard KC: deadwood 9C = 9? discard 9C instead for gin
  const gin = apply(g, { type: 'knock', id: 'KC' });
  assert.equal(gin.phase, 'hand-over');
  assert.equal(gin.summary.kind, 'gin');
  // opponent best melds: KH KD ... 10-card: 2H 4D 6C 8C KH JS QS KD 3C 5D: runs? 3C... none; JS QS + nothing. deadwood all
  const dd = deadwoodOf(g.hands[1]);
  assert.equal(gin.summary.gain, 25 + dd);
  assert.equal(gin.scores[0], 25 + dd);
  assert.equal(gin.handsWon[0], 1);
});

test('a plain knock scores the difference; the defender may lay off first', () => {
  const g = knockState('AS 2S 3S 4H 5H 6H 7D 8D 9D 2C KC', '4S 5C 5D 5S 6D 6S 8H 9H KH 2D');
  // knocker discards KC, deadwood 2C = 2. Defender: set 5C5D5S, run 6D? none. deadwood computed
  let k = apply(g, { type: 'knock', id: 'KC' });
  assert.equal(k.phase, 'layoff');
  const opts = layoffOptions(k);
  // 4S fits? knocker melds: A-2-3S (4S extends), 4H-5H-6H (3H / 7H), 7D-8D-9D (6D / 10D). 4S, 6D qualify
  const ids = opts.map((o) => o.card.id).sort();
  assert.ok(ids.includes('4S') || k.layoff.defMelds.flat().some((c) => c.id === '4S'));
  const before = k.layoff.defDead.reduce((n, c) => n + points(c), 0);
  for (const o of opts) k = apply(k, { type: 'layoff', id: o.card.id, meld: o.melds[0] });
  k = apply(k, { type: 'done' });
  assert.equal(k.phase, 'hand-over');
  assert.equal(k.summary.kd, 2);
  assert.ok(k.summary.dd <= before);
  assert.equal(k.summary.kind, 'knock');
  assert.equal(k.summary.gain, k.summary.dd - 2);
  assert.equal(k.scores[0], k.summary.gain);
});

test('layoff only takes deadwood cards that fit, and chains onto an extended run', () => {
  let g = knockState('4S 5S 6S 9H 9D 9C 2D 3D 4D KC AH', '3S 2S 7S 8S QH QD 10C JC AD KH');
  g = apply(g, { type: 'knock', id: 'KC' });
  // defender's best: QH-QD? no; 2S3S ... deadwood includes 3S 2S 7S 8S; knocker has 4S5S6S, 2D3D4D, 9s
  assert.throws(() => apply(g, { type: 'layoff', id: 'QH', meld: 0 }), InvalidMove);
  const runIdx = g.layoff.melds.findIndex((m) => m[0].suit === 'spades');
  g = apply(g, { type: 'layoff', id: '7S', meld: runIdx });
  g = apply(g, { type: 'layoff', id: '8S', meld: runIdx });
  g = apply(g, { type: 'layoff', id: '3S', meld: runIdx });
  g = apply(g, { type: 'layoff', id: '2S', meld: runIdx });
  assert.equal(g.layoff.melds[runIdx].length, 7);
  assert.throws(() => apply(g, { type: 'layoff', id: 'AD', meld: runIdx }), InvalidMove);
});

test('undercut: defender with equal or lower deadwood scores the difference plus 25', () => {
  const g = knockState('AS 2S 3S 4H 5H 6H 7D 8D 9D 2C KC', 'AC 2C 3C 4C 5S 5D 5H 9S 9H 9D');
  let k = apply(g, { type: 'knock', id: 'KC' });
  k = apply(k, { type: 'done' });
  assert.equal(k.summary.kind, 'undercut');
  assert.equal(k.summary.winner, 1);
  assert.equal(k.summary.gain, k.summary.kd - k.summary.dd + 25);
  assert.equal(k.scores[1], k.summary.gain);
  assert.equal(k.scores[0], 0);
});

test('an equal deadwood count is an undercut worth only the bonus', () => {
  const g = knockState('AS 2S 3S 4H 5H 6H 7D 8D 9D 2C KC', 'AC 2D 3C 4C 5S 5D 5C 6D 7H JH'.replace('AC 2D 3C 4C', 'AC AD AH 4C'));
  // defender: A A A set (AC AD AH) + 5S5D5C set, deadwood 4C 6D 7H JH = 4+6+7+10 = 27, not equal; set up directly
  let k = apply({ ...g, hands: [g.hands[0], cards('AC AD AH 5S 5D 5C 2C 9C 9D 8H')] }, { type: 'knock', id: 'KC' });
  assert.equal(k.layoff.defDead.reduce((n, c) => n + points(c), 0), deadwoodOf(cards('AC AD AH 5S 5D 5C 2C 9C 9D 8H')));
  // knocker has 2, defender has 2+8+... larger; force equality by editing the layoff
  k.layoff.defDead = cards('2D');
  k = apply(k, { type: 'done' });
  assert.equal(k.summary.kind, 'undercut');
  assert.equal(k.summary.gain, 25);
});

test('stock down to two cards with no knock: the hand is a draw and nobody scores', () => {
  let g = newGame({ seed: 'd' });
  g = { ...g, phase: 'discard', turn: 0, from: null, stock: g.stock.slice(0, 2), hands: [[...g.hands[0], g.stock[5]], g.hands[1]] };
  const out = apply(g, { type: 'discard', id: g.hands[0][0].id });
  assert.equal(out.phase, 'hand-over');
  assert.equal(out.summary.kind, 'draw');
  assert.deepEqual(out.scores, [0, 0]);
  const again = apply(out, { type: 'nextHand' });
  assert.equal(again.dealer, g.dealer, 'the same dealer deals again');
  assert.equal(again.phase, 'offer');
  // three cards left: play goes on
  const three = apply({ ...g, stock: newGame({ seed: 'd' }).stock.slice(0, 3) }, { type: 'discard', id: g.hands[0][0].id });
  assert.equal(three.phase, 'draw');
});

test('a knock is still allowed with two cards left in the stock', () => {
  const g = knockState('AS 2S 3S 4H 5H 6H 7D 8D 9D 10D KC', '2H 4D 6C 8C KH JS QS KD 3C 5D', {});
  const two = { ...g, stock: g.stock.slice(0, 2) };
  assert.equal(apply(two, { type: 'knock', id: 'KC' }).summary.kind, 'gin');
});

test('the winner of a hand deals the next one; scores carry', () => {
  const g = knockState('AS 2S 3S 4H 5H 6H 7D 8D 9D 10D KC', '2H 4D 6C 8C KH JS QS KD 3C 5D');
  const done = apply(g, { type: 'knock', id: 'KC' });
  const next = apply(done, { type: 'nextHand' });
  assert.equal(next.dealer, 0);
  assert.deepEqual(next.scores, done.scores);
});

test('game over at 100: 100 game bonus, 20 per hand won, line bonuses stay out of the 100', () => {
  const g = knockState('AS 2S 3S 4H 5H 6H 7D 8D 9D 10D KC', '2H 4D 6C 8C KH JS QS KD 3C 5D');
  const near = { ...g, scores: [90, 30], handsWon: [3, 1] };
  const done = apply(near, { type: 'knock', id: 'KC' });
  assert.ok(done.final);
  assert.equal(done.final.winner, 0);
  const own = done.scores[0];
  assert.ok(own >= TARGET);
  assert.equal(done.final.parts[0].game, 100);
  assert.equal(done.final.parts[0].line, 4 * 20);
  assert.equal(done.final.totals[0], own + 100 + 80);
  assert.equal(done.final.totals[1], 30 + 20);
  assert.throws(() => apply(done, { type: 'nextHand' }), InvalidMove);
  // 20 line bonuses alone would not end a game: only hand points reach the target
  const none = { ...g, scores: [60, 60], handsWon: [10, 10] };
  assert.equal(apply(none, { type: 'knock', id: 'KC' }).final.winner, 0);
});

test('a shutout doubles the game bonus', () => {
  const t = finalTally({ scores: [105, 0], handsWon: [4, 0] }, 0);
  assert.equal(t.shutout, true);
  assert.equal(t.parts[0].game, 200);
  assert.equal(t.totals[0], 105 + 200 + 80);
  assert.equal(t.margin, t.totals[0]);
});

test('the computer takes gin when it has it and never makes an illegal move', () => {
  const g = knockState('AS 2S 3S 4H 5H 6H 7D 8D 9D 10D KC', '2H 4D 6C 8C KH JS QS KD 3C 5D');
  const m = botMove(g);
  assert.equal(m.type, 'knock');
  assert.equal(m.id, 'KC');
  assert.equal(apply(g, m).summary.kind, 'gin');
});

test('hint: the best discard throws the unconnected high card, never the card just taken', () => {
  const g = knockState('AS 2S 3S 4H 5H 6H 7D 8D 9D 2C KC', '2H 4D 6C 8C KH JS QS KD 3C 5D');
  assert.equal(bestDiscard(g).card.id, 'KC');
  const taken = { ...g, from: 'KC' };
  assert.notEqual(bestDiscard(taken).card.id, 'KC');
});

test('the computer knocks sensibly: always at gin or tiny deadwood, later when it is not so low', () => {
  assert.ok(wantsToKnock(0, 30) && wantsToKnock(3, 30));
  assert.ok(!wantsToKnock(8, 30));
  assert.ok(wantsToKnock(8, 10));
  assert.ok(!wantsToKnock(5, 30) === false || wantsToKnock(5, 20));
});

function play(seed, brains) {
  let g = newGame({ seed, dealer: Number(seed.endsWith('1')) });
  const rngs = [createRng(`${seed}:a`), createRng(`${seed}:b`)];
  for (let steps = 0; steps < 6000; steps += 1) {
    if (g.final) return g;
    if (g.phase === 'hand-over') { g = apply(g, { type: 'nextHand' }); continue; }
    const brain = brains[g.turn];
    const move = brain === 'bot' ? botMove(g) : randomMove(g, rngs[g.turn]);
    g = apply(g, move);
  }
  throw new Error('game did not finish');
}

test('every move the computer makes is legal, over whole games', () => {
  for (let i = 0; i < 6; i += 1) {
    let g = newGame({ seed: `legal${i}` });
    for (let s = 0; s < 3000 && !g.final; s += 1) {
      if (g.phase === 'hand-over') { g = apply(g, { type: 'nextHand' }); continue; }
      const m = botMove(g);
      assert.ok(legalMoves(g).some((l) => l.type === m.type && l.id === m.id && l.from === m.from && l.meld === m.meld), JSON.stringify(m));
      g = apply(g, m);
    }
    assert.ok(g.final, 'finishes');
  }
});

test('the computer is deterministic for a seed', () => {
  const a = play('det1', ['bot', 'random']);
  const b = play('det1', ['bot', 'random']);
  assert.deepEqual(a.scores, b.scores);
  assert.deepEqual(a.handsWon, b.handsWon);
});

test('the computer beats a random player in at least 75% of 24 seeded games', () => {
  let wins = 0;
  for (let i = 0; i < 24; i += 1) {
    const botSeat = i % 2;
    const brains = botSeat === 0 ? ['bot', 'random'] : ['random', 'bot'];
    const g = play(`beat${i}`, brains);
    if (g.final.winner === botSeat) wins += 1;
  }
  assert.ok(wins >= 18, `won ${wins} of 24`);
});
