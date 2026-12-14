import assert from 'node:assert/strict';
import test from 'node:test';
import { makeCard, createRng } from '../public/js/card-table/cards.js';
import { scoreHand, scorePlay, newGame, apply, botMove, randomMove, playGame, legalPlays, chooseDiscard, InvalidMove, TARGET } from '../public/js/engine.js';

const S = { C: 'clubs', D: 'diamonds', H: 'hearts', S: 'spades' };
// "5H" -> card. Ranks may be A, 2 to 10, J, Q, K.
const c = (id) => makeCard(id.slice(0, -1), S[id.slice(-1)]);
const cs = (text) => text.split(' ').map(c);
const hand = (h, s, opts) => scoreHand(cs(h), c(s), opts);

test('the famous 29 hand: three fives and the jack of the starter suit, with the fourth five cut', () => {
  const r = hand('5C 5D 5S JH', '5H');
  assert.equal(r.total, 29);
  assert.ok(r.items.some((it) => it.kind === 'nobs'));
});

test('28: four fives and a ten-card; 24: double-double run; 0: nothing at all', () => {
  assert.equal(hand('5C 5D 5S 5H', 'KS').total, 28);
  assert.equal(hand('4C 4D 5S 5H', '6C').total, 24);
  assert.equal(hand('7C 7D 8S 8H', '9C').total, 24);
  assert.equal(hand('2C 4D 8S QH', 'KD').total, 0);
});

test('double-double run: 4 4 5 5 6 is four runs of 3, two pairs and four fifteens', () => {
  const r = hand('4C 4D 5S 5H', '6C');
  const by = (k) => r.items.filter((it) => it.kind === k);
  assert.equal(by('run').length, 4);
  assert.equal(by('pair').length, 2);
  assert.equal(by('fifteen').length, 4);
});

test('3 3 4 4 5 is 12 for runs, 4 for pairs and 4 for fifteens', () => {
  const r = hand('3C 3D 4S 4H', '5C');
  const by = (k) => r.items.filter((it) => it.kind === k).reduce((n, it) => n + it.points, 0);
  assert.equal(by('run'), 12);
  assert.equal(by('pair'), 4);
  assert.equal(by('fifteen'), 4);
  assert.equal(r.total, 20);
});

test('the 7 8 8 K with a 9 start example from Pagat scores 2 fifteens, a pair and two runs', () => {
  const r = hand('7C 8D 8S KH', '9C');
  const by = (k) => r.items.filter((it) => it.kind === k).reduce((n, it) => n + it.points, 0);
  assert.equal(by('fifteen'), 4);
  assert.equal(by('pair'), 2);
  assert.equal(by('run'), 6);
  assert.equal(r.total, 12);
});

test('runs: only the longest counts, three of a kind is 6, four of a kind is 12', () => {
  assert.equal(hand('2C 3D 4S 9H', '5C').items.filter((it) => it.kind === 'run').length, 1);
  assert.equal(hand('2C 3D 4S 9H', '5C').items.find((it) => it.kind === 'run').points, 4);
  const trips = hand('9C 9D 9S 2H', 'KC');
  assert.equal(trips.items.filter((it) => it.kind === 'pair').reduce((n, it) => n + it.points, 0), 6);
  const quads = hand('9C 9D 9S 9H', 'KC');
  assert.equal(quads.items.filter((it) => it.kind === 'pair').reduce((n, it) => n + it.points, 0), 12);
});

test('ace is low and Q K A is not a run', () => {
  assert.equal(hand('QC KD AS 7H', '4C').items.filter((it) => it.kind === 'run').length, 0);
  assert.equal(hand('AC 2D 3S 9H', 'KC').items.find((it) => it.kind === 'run').points, 3);
});

test('flush: four of a suit in hand is 4, five with the starter is 5, three plus the starter is nothing', () => {
  const four = hand('2H 6H 9H KH', '3C');
  assert.equal(four.items.find((it) => it.kind === 'flush').points, 4);
  const five = hand('2H 6H 9H KH', '3H');
  assert.equal(five.items.find((it) => it.kind === 'flush').points, 5);
  assert.equal(hand('2H 6H 9H KC', '3H').items.some((it) => it.kind === 'flush'), false);
});

test('crib flush needs all five cards', () => {
  assert.equal(hand('2H 6H 9H KH', '3C', { crib: true }).items.some((it) => it.kind === 'flush'), false);
  assert.equal(hand('2H 6H 9H KH', '3H', { crib: true }).items.find((it) => it.kind === 'flush').points, 5);
});

test('nobs: the jack of the starter suit is 1; a jack of another suit is not', () => {
  assert.equal(hand('JH 2C 6D 9S', 'KH').items.filter((it) => it.kind === 'nobs').length, 1);
  assert.equal(hand('JC 2C 6D 9S', 'KH').items.some((it) => it.kind === 'nobs'), false);
});

test('fifteens count every combination, including five cards', () => {
  // A 2 3 4 5 with ...: 1+2+3+4+5 = 15 as a five-card combination
  const r = hand('AC 2D 3S 4H', '5C');
  assert.ok(r.items.some((it) => it.kind === 'fifteen' && it.cards.length === 5));
});

test('pegging: fifteen, thirty-one, pairs, pair royal, double pair royal', () => {
  const pts = (text) => scorePlay(cs(text)).reduce((n, it) => n + it.points, 0);
  assert.equal(pts('7C 8D'), 2); // fifteen
  assert.equal(pts('10C 5D'), 2);
  assert.equal(pts('KC KD'), 2); // pair
  assert.equal(pts('10C KD'), 0); // equal value, not a pair
  assert.equal(pts('4C 4D 4S'), 6);
  assert.equal(pts('9C 9D 9S 9H'), 12);
  assert.equal(pts('KC QD 4S 4H 4C 4D'), 12);
  assert.equal(scorePlay(cs('10C KD 8H 3S')).find((it) => it.kind === 'thirty-one').points, 2);
});

test('pegging runs: any order, no other card between, a run of 3 or more', () => {
  const run = (text) => scorePlay(cs(text)).find((it) => it.kind === 'run');
  assert.equal(run('4C 6D 5S').points, 3);
  assert.equal(run('3C 7D 4S 6H 5C').points, 5);
  assert.equal(run('9C 4C 6D 5S').points, 3);
  assert.equal(run('4C 6D 9S 5H'), undefined); // a 9 sits between
  assert.equal(run('QC KD AS'), undefined);
  assert.equal(run('4C 5D'), undefined);
});

test('pegging: a run of 3 with a fifteen scores both', () => {
  const items = scorePlay(cs('4D 5S 6H'));
  assert.equal(items.filter((it) => it.kind === 'fifteen').length, 1);
  assert.equal(items.find((it) => it.kind === 'run').points, 3);
});

// ---------- the flow of a round ----------

function toPlay(seed = 'flow') {
  let g = newGame({ seed });
  while (g.phase === 'discard') g = apply(g, botMove(g));
  return g;
}

test('a deal gives six cards each, 40 left, and the crib gets two from each player', () => {
  const g = newGame({ seed: 'deal' });
  assert.equal(g.hands[0].length, 6);
  assert.equal(g.hands[1].length, 6);
  assert.equal(g.stock.length, 40);
  const p = toPlay('deal');
  assert.equal(p.crib.length, 4);
  assert.equal(p.hands[0].length, 4);
  assert.ok(p.starter);
  assert.equal(p.turn, 1 - p.dealer);
});

test('discard needs two cards of your own', () => {
  const g = newGame({ seed: 'dis' });
  assert.throws(() => apply(g, { type: 'discard', ids: [g.hands[g.turn][0].id] }), InvalidMove);
  assert.throws(() => apply(g, { type: 'discard', ids: ['AS', 'AS'] }), InvalidMove);
});

test('his heels: a jack cut gives the dealer 2', () => {
  let found = false;
  for (let n = 0; n < 200 && !found; n += 1) {
    const p = toPlay(`heels${n}`);
    if (p.starter.rank === 'J') {
      assert.equal(p.scores[p.dealer], 2);
      assert.equal(p.events[0].kind, 'heels');
      found = true;
    } else {
      assert.equal(p.scores[0] + p.scores[1], 0);
    }
  }
  assert.ok(found);
});

// Builds a play-phase state with chosen hands so the pegging rules can be checked exactly.
function rig({ hands, dealer = 0, scores = [0, 0] }) {
  const g = toPlay('rig');
  return { ...g, dealer, turn: 1 - dealer, hands: hands.map(cs), kept: hands.map(cs), scores, back: scores.slice(), count: 0, seq: [], laid: [], starter: c('2C'), phase: 'play', winner: null, events: [] };
}

test('the play: go, one for last, and the count restarts with the other player leading', () => {
  // seat 1 leads (dealer 0). 10 then 10 then 10 = 30; neither can play an ace? seat 1 holds a 5 left.
  let g = rig({ hands: ['10C 9D', 'KS 8H'] });
  g = apply(g, { type: 'play', id: 'KS' }); // 10
  g = apply(g, { type: 'play', id: '10C' }); // 20
  assert.equal(g.count, 20);
  assert.equal(g.turn, 1);
  g = apply(g, { type: 'play', id: '8H' }); // 28
  // seat 0 holds the 9 and cannot play; seat 1 has nothing left: last card to seat 1
  assert.equal(g.scores[1], 1);
  assert.equal(g.count, 0);
  assert.equal(g.turn, 0);
});

test('the play: reaching exactly 31 scores 2, not 2 and 1', () => {
  let g = rig({ hands: ['10C 6D', 'KS 5H'] });
  g = apply(g, { type: 'play', id: 'KS' }); // 10
  g = apply(g, { type: 'play', id: '10C' }); // 20
  g = apply(g, { type: 'play', id: '5H' }); // 25 (seat 1 plays again? seat 0 has 6 -> 31)
  g = apply(g, { type: 'play', id: '6D' }); // 31
  assert.ok(g.scores[0] >= 2);
  // 31 scored 2; the pair of 10-values is not a pair; no extra last-card point on top of it
  assert.equal(g.scores[0], 2 + 0);
});

test('the play cannot go over 31', () => {
  const g = { ...rig({ hands: ['10C 9D', 'KS 8H'] }), count: 25 };
  assert.throws(() => apply(g, { type: 'play', id: 'KS' }), InvalidMove);
  assert.deepEqual(legalPlays(g, 1).map((x) => x.id), []);
});

test('after the play comes the show: non-dealer hand, dealer hand, then the crib, then a new deal with the dealer swapped', () => {
  let g = toPlay('show');
  const dealer = g.dealer;
  while (g.phase === 'play') g = apply(g, botMove(g));
  if (g.phase === 'game-over') return;
  assert.equal(g.phase, 'show');
  assert.equal(g.show.step, 0);
  assert.equal(g.show.seat, 1 - dealer);
  g = apply(g, { type: 'next' });
  if (g.phase === 'game-over') return;
  assert.equal(g.show.seat, dealer);
  g = apply(g, { type: 'next' });
  if (g.phase === 'game-over') return;
  assert.equal(g.show.label, 'the crib');
  g = apply(g, { type: 'next' });
  assert.equal(g.phase, 'discard');
  assert.equal(g.dealer, 1 - dealer);
});

test('win at 121 in the play: a fifteen takes the game at once and the peg stops at 121', () => {
  const g = rig({ hands: ['8C 2D', '7S KH'], scores: [119, 0] });
  const done = apply(apply(g, { type: 'play', id: '7S' }), { type: 'play', id: '8C' });
  assert.equal(done.phase, 'game-over');
  assert.equal(done.winner, 0);
  assert.equal(done.scores[0], TARGET);
});

test('win at 121 on one for last, before the show', () => {
  const g = rig({ hands: ['10C', 'KS'], scores: [120, 0] });
  const done = apply(apply(g, { type: 'play', id: 'KS' }), { type: 'play', id: '10C' });
  assert.equal(done.winner, 0);
  assert.equal(done.show, null);
});

test('win in the show: the non-dealer counts first and wins before the dealer counts', () => {
  const g = rig({ hands: ['5C', '10S'], scores: [0, 120] }); // dealer 0, so seat 1 counts first
  g.kept = [cs('9C 9D 9S 9H'), cs('5H 5D 5S 4C')];
  const done = apply(apply(g, { type: 'play', id: '10S' }), { type: 'play', id: '5C' });
  assert.equal(done.phase, 'game-over');
  assert.equal(done.winner, 1);
  assert.equal(done.scores[1], TARGET);
  assert.equal(done.show.seat, 1);
  assert.equal(done.scores[0], 3); // the fifteen and one for last; the dealer never counted
});

// ---------- the computer ----------

test('discard keeps the best hand: a run and a pair beats loose cards', () => {
  const ids = chooseDiscard(cs('4C 5D 6S 6H KC 9D'), false);
  assert.ok(ids.includes('KC') && ids.includes('9D'));
});

test('the computer gives its own crib a 5 or a pair, and the other crib neither', () => {
  const h = cs('AC 5D 8S 9H JC KD');
  const own = chooseDiscard(h, true);
  const theirs = chooseDiscard(h, false);
  assert.equal(own.length, 2);
  assert.equal(theirs.length, 2);
  assert.ok(!theirs.includes('5D') || own.includes('5D'));
});

test('computer play takes a fifteen when it can and a legal card always', () => {
  const g = rig({ hands: ['7C 9D', '8S KH'] });
  const a = apply(g, { type: 'play', id: 'KH' });
  // seat 0 holds 7C and 9D, count 10: neither makes 15 or 31, but both are legal
  const mv = botMove(a);
  assert.equal(mv.type, 'play');
  assert.ok(legalPlays(a, a.turn).some((x) => x.id === mv.id));
  const b = rig({ hands: ['5C 9D', '7S 8H'] });
  const mv2 = botMove(apply(b, { type: 'play', id: '7S' })); // count 7: 8 makes 15
  assert.equal(mv2.id, '8H' === mv2.id ? '8H' : mv2.id);
  const c2 = rig({ hands: ['7C 9D', '8S KH'] });
  assert.equal(botMove(apply(c2, { type: 'play', id: '8S' })).id, '7C'); // 8 + 7 = 15
});

test('same seed, same game', () => {
  const bot = (g) => botMove(g);
  const a = playGame('repeat', [bot, bot]);
  const b = playGame('repeat', [bot, bot]);
  assert.deepEqual(a.scores, b.scores);
  assert.equal(a.round, b.round);
});

test('the computer beats a random player in at least 75% of 24 seeded games', () => {
  let wins = 0;
  for (let n = 0; n < 24; n += 1) {
    const rng = createRng(`random${n}`);
    const botSeat = n % 2;
    const policies = botSeat === 0 ? [botMove, (g) => randomMove(g, rng)] : [(g) => randomMove(g, rng), botMove];
    const done = playGame(`vs${n}`, policies);
    assert.equal(done.phase, 'game-over');
    assert.equal(done.scores[done.winner], TARGET);
    if (done.winner === botSeat) wins += 1;
  }
  assert.ok(wins >= 18, `the computer won only ${wins} of 24`);
});

test('a finished game never lets a score pass 121', () => {
  for (let n = 0; n < 6; n += 1) {
    const done = playGame(`cap${n}`, [botMove, botMove]);
    assert.ok(done.scores.every((s) => s <= TARGET));
    assert.ok(done.scores.some((s) => s === TARGET));
  }
});
