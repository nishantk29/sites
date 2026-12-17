// Rules tests (RULES.md), a legality fuzz and determinism.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as e from '../public/js/engine.js';
import { createRng } from '../public/js/card-table/cards.js';

const names3 = ['a', 'b', 'c'];
const total = (h) => e.RESOURCES.reduce((t, r) => t + h[r], 0);
const hand = (o) => ({ clay: 0, pine: 0, fleece: 0, barley: 0, iron: 0, ...o });

test('decks match the rules: 61 resources, 34 buildings, 4 capitals, 7 events', () => {
  assert.equal(total(e.RESOURCE_COUNTS), 61);
  assert.equal(Object.values(e.BUILDING_COUNTS).reduce((a, b) => a + b, 0), 34);
  assert.equal(e.CAPITALS, 4);
  assert.equal(e.EVENTS.length, 7);
  assert.equal(e.EVENTS.filter((x) => x === 'bandits').length, 3);
});

test('setup: a Hamlet, a Trail and two cards each, then the first harvest', () => {
  const g = e.newGame({ names: names3, seed: 's' });
  assert.equal(g.market.length, 5);
  assert.equal(g.buildDeck.length + g.market.length, 34 - 6);
  for (const p of g.players) { assert.equal(p.hamlets, 1); assert.equal(p.trails, 1); assert.equal(total(p.hand), 3); }
  assert.deepEqual(e.cardCount(g), e.RESOURCE_COUNTS);
  assert.throws(() => e.newGame({ names: ['a', 'b'] }), e.InvalidMove);
});

test('harvest: everyone draws one, the active player one more per Town and two per Capital', () => {
  let g = e.newGame({ names: names3, seed: 'h' });
  g.players[1].towns = 1; g.players[1].capitals = 1;
  const before = g.players.map((p) => total(p.hand));
  g = e.apply(g, { type: 'end' });
  assert.deepEqual(g.players.map((p) => total(p.hand)), [before[0] + 1, before[1] + 4, before[2] + 1]);
});

test('costs, points and building on top', () => {
  const g = e.newGame({ names: names3, seed: 'c' });
  g.market = ['town', 'hamlet', 'trail', 'guard', 'trail'];
  g.players[0].hand = hand({ barley: 2, iron: 4, fleece: 3 });
  let s = e.apply(g, { type: 'build', kind: 'town', at: 0 });
  assert.equal(s.players[0].hamlets, 0); assert.equal(s.players[0].towns, 1); assert.equal(e.points(s, 0), 2);
  s = e.apply(s, { type: 'build', kind: 'capital' });
  assert.equal(s.players[0].capitals, 1); assert.equal(s.players[0].towns, 0); assert.equal(e.points(s, 0), 3);
  assert.equal(s.capitals, 3);
  assert.throws(() => e.apply(s, { type: 'build', kind: 'town' }), e.InvalidMove);
});

test('a Hamlet draws an event; a Guard raises the hand limit', () => {
  const g = e.newGame({ names: names3, seed: 'ev' });
  g.market = ['hamlet', 'guard', 'trail', 'trail', 'trail'];
  g.players[0].hand = hand({ clay: 1, pine: 1, fleece: 2, barley: 2, iron: 1 });
  g.events = ['harvest'];
  let s = e.apply(g, { type: 'build', kind: 'hamlet', at: 0 });
  assert.equal(s.lastEvent, 'harvest'); assert.equal(e.points(s, 0), 2);
  s = e.apply(s, { type: 'build', kind: 'guard' });
  assert.equal(e.handLimit(s.players[0]), 8);
});

test('bandits: anyone over the limit discards half, rounded down', () => {
  const g = e.newGame({ names: names3, seed: 'b' });
  g.market = ['hamlet', 'trail', 'trail', 'trail', 'trail'];
  g.players[0].hand = hand({ clay: 1, pine: 1, fleece: 1, barley: 1 });
  g.players[1].hand = hand({ iron: 9 });
  g.players[2].hand = hand({ iron: 7 });
  g.events = ['bandits'];
  let s = e.apply(g, { type: 'build', kind: 'hamlet', at: 0 });
  assert.deepEqual(s.pending, [{ seat: 1, kind: 'discard', count: 4 }]);
  assert.equal(e.currentSeat(s), 1);
  assert.throws(() => e.apply(s, { type: 'discard', cards: { iron: 3 } }), e.InvalidMove);
  s = e.apply(s, { type: 'discard', cards: { iron: 4 } });
  assert.equal(s.players[1].hand.iron, 5); assert.equal(s.pending.length, 0);
});

test('alms: the leader gives one card to the player with the fewest points', () => {
  const g = e.newGame({ names: names3, seed: 'al' });
  g.market = ['hamlet', 'trail', 'trail', 'trail', 'trail'];
  g.players[0].hand = hand({ clay: 1, pine: 1, fleece: 1, barley: 1, iron: 1 });
  g.players[2].hamlets = 0;
  g.events = ['alms'];
  let s = e.apply(g, { type: 'build', kind: 'hamlet', at: 0 });
  assert.deepEqual(s.pending, [{ seat: 0, kind: 'give', to: 2, count: 1 }]);
  const before = total(s.players[2].hand);
  s = e.apply(s, { type: 'give', cards: { iron: 1 } });
  assert.equal(total(s.players[2].hand), before + 1);
});

test('swap: once a turn, the other player answers and draws a bonus card if they accept', () => {
  const g = e.newGame({ names: names3, seed: 'sw' });
  g.players[0].hand = hand({ clay: 2 });
  g.players[1].hand = hand({ iron: 1 });
  let s = e.apply(g, { type: 'offer', to: 1, give: 'clay', take: 'iron' });
  assert.equal(e.currentSeat(s), 1);
  s = e.apply(s, { type: 'accept' });
  assert.equal(s.players[0].hand.iron, 1); assert.equal(s.players[1].hand.clay, 1);
  assert.equal(total(s.players[1].hand), 2);
  assert.throws(() => e.apply(s, { type: 'offer', to: 2, give: 'clay', take: 'pine' }), e.InvalidMove);
});

test('bank trade rate follows trails: 4, 3, 2, then 1 for 1', () => {
  const p = { trails: 1 };
  assert.deepEqual([1, 2, 3, 4, 5].map((t) => e.bankRate({ ...p, trails: t })), [4, 3, 2, 1, 1]);
  const g = e.newGame({ names: names3, seed: 'bk' });
  g.players[0].hand = hand({ clay: 4 });
  const s = e.apply(g, { type: 'bank', give: 'clay', take: 'iron' });
  assert.equal(s.players[0].hand.iron, 1); assert.equal(s.players[0].hand.clay, 0);
  assert.throws(() => e.apply(s, { type: 'bank', give: 'iron', take: 'clay' }), e.InvalidMove);
});

test('banners: first to 3 trails and first to 2 guards; they move only on strictly more', () => {
  const g = e.newGame({ names: names3, seed: 'bn' });
  g.market = ['trail', 'trail', 'guard', 'guard', 'trail'];
  g.players[0].hand = hand({ clay: 3, pine: 3, fleece: 2, barley: 2, iron: 2 });
  let s = e.apply(g, { type: 'build', kind: 'trail' });
  s = e.apply(s, { type: 'build', kind: 'trail' });
  assert.equal(s.trailBanner, 0); assert.equal(e.points(s, 0), 3);
  s = e.apply(s, { type: 'build', kind: 'guard' });
  s = e.apply(s, { type: 'build', kind: 'guard' });
  assert.equal(s.guardBanner, 0);
  s.players[1].trails = 3; s.turn = 1; s.market = ['trail', 'trail', 'trail', 'trail', 'trail'];
  s.players[1].hand = hand({ clay: 2, pine: 2 });
  s = e.apply(s, { type: 'build', kind: 'trail' });
  assert.equal(s.trailBanner, 1);
});

test('win at 7 points on your own turn', () => {
  const g = e.newGame({ names: names3, seed: 'w' });
  g.players[0].hamlets = 0; g.players[0].towns = 2; g.players[0].capitals = 1;
  g.market = ['trail', 'trail', 'trail', 'trail', 'trail'];
  g.players[0].hand = hand({ fleece: 3, iron: 1 });
  const s = e.apply(g, { type: 'build', kind: 'capital' });
  assert.equal(s.phase, 'over'); assert.equal(s.winner, 0);
  assert.throws(() => e.apply(s, { type: 'end' }), e.InvalidMove);
});

test('legality fuzz: random legal play never breaks the rules, cards are never lost, every game ends', () => {
  for (let k = 0; k < 120; k += 1) {
    const rng = createRng(`fz${k}`);
    let g = e.newGame({ names: k % 2 ? ['a', 'b', 'c', 'd'] : names3, seed: `f${k}` });
    while (g.phase === 'play') {
      const moves = e.legalMoves(g);
      assert.ok(moves.length > 0);
      const builds = moves.filter((m) => m.type === 'build');
      const m = builds.length && rng() < 0.8 ? builds[0] : moves[Math.floor(rng() * moves.length)];
      g = e.apply(g, m);
      for (const p of g.players) for (const r of e.RESOURCES) assert.ok(p.hand[r] >= 0);
    }
    assert.deepEqual(e.cardCount(g), e.RESOURCE_COUNTS);
    assert.ok(g.winner !== null);
  }
});

test('determinism: the same seed and moves give the same game', () => {
  const run = () => {
    let g = e.newGame({ names: names3, seed: 'det' });
    for (let i = 0; i < 200 && g.phase === 'play'; i += 1) g = e.apply(g, e.legalMoves(g).at(-1));
    return JSON.stringify(g);
  };
  assert.equal(run(), run());
});

test('the public view shows no hand and no deck order', () => {
  const v = e.publicView(e.newGame({ names: names3, seed: 'pv' }));
  const text = JSON.stringify(v);
  assert.doesNotMatch(text, /"hand"|"clay"|"iron"/);
  assert.equal(typeof v.deck, 'number');
});
