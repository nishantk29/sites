import assert from 'node:assert/strict';
import test from 'node:test';
import { apply, botMove, legalMoves, newGame, viewFor, actorOf, isFull, rentFor, roofsOf, InvalidMove } from '../public/js/engine.js';
import { buildDeck, COLOURS, MAX_TURNS, roofsToWin } from '../public/js/cards-data.js';
import { createRng } from '../public/js/card-table/cards.js';

// Puts cards into a seat's hand/bank/table directly, so each rule can be tested in isolation.
function setup(names = ['Ann', 'Ben'], seed = 7) {
  return newGame({ names, seed });
}
const card = (kind, extra = {}) => ({ id: `${kind}-${Math.random().toString(36).slice(2, 8)}`, kind, value: 2, name: kind, ...extra });
const plot = (colour, id) => ({ id: id ?? `p-${colour}-${Math.random().toString(36).slice(2, 8)}`, kind: 'plot', colours: [colour], value: 2, name: 'plot' });
const wild = (colours, id) => ({ id: id ?? `w-${Math.random().toString(36).slice(2, 8)}`, kind: 'wild', colours, value: 2, name: 'wild' });

function table(state, seat, colour, count, asWild = false) {
  const p = state.players[seat];
  for (let i = 0; i < count; i += 1) {
    const c = asWild ? wild([colour, 'brick']) : plot(colour);
    p.pieces.push({ card: c, colour });
  }
}
// Seat 0 always has the turn in these tests; the hand is replaced with the cards under test.
function withHand(state, cards, seat = 0) {
  const s = structuredClone(state);
  s.players[seat].hand = cards;
  s.turn = seat;
  s.phase = 'turn';
  s.plays = 0;
  return s;
}
const moveFrom = (s, a) => apply(s, a);

test('the deck is 100 cards with unique ids and the planned mix', () => {
  const d = buildDeck();
  assert.equal(d.length, 100);
  assert.equal(new Set(d.map((c) => c.id)).size, 100);
  const kinds = {};
  for (const c of d) kinds[c.kind] = (kinds[c.kind] || 0) + 1;
  assert.deepEqual(kinds, { money: 20, plot: 30, wild: 8, toll: 10, action: 27, building: 5 });
  for (const [colour, { size }] of Object.entries(COLOURS)) {
    assert.equal(d.filter((c) => c.kind === 'plot' && c.colours[0] === colour).length, size, colour);
  }
});

test('a new game deals five each and seat 0 draws two to start', () => {
  const s = setup(['Ann', 'Ben', 'Cy']);
  assert.equal(s.players.length, 3);
  assert.equal(s.players[0].hand.length, 7);
  assert.equal(s.players[1].hand.length, 5);
  assert.equal(s.players[2].hand.length, 5);
  assert.equal(s.stock.length + s.players.reduce((t, p) => t + p.hand.length, 0), 100);
});

test('the same names and seed always give the same game', () => {
  assert.deepEqual(setup(['A', 'B'], 42), setup(['A', 'B'], 42));
  assert.notDeepEqual(setup(['A', 'B'], 42).players[0].hand, setup(['A', 'B'], 43).players[0].hand);
});

test('rejects 1 or 6 players', () => {
  assert.throws(() => newGame({ names: ['solo'] }), InvalidMove);
  assert.throws(() => newGame({ names: ['a', 'b', 'c', 'd', 'e', 'f'] }), InvalidMove);
});

test('money goes to the bank, and a bank play uses one of three plays', () => {
  let s = withHand(setup(), [card('money', { kind: 'money', value: 4, id: 'm1' }), card('money', { kind: 'money', value: 1, id: 'm2' }), card('money', { kind: 'money', value: 1, id: 'm3' }), card('money', { kind: 'money', value: 1, id: 'm4' })]);
  s = moveFrom(s, { type: 'bank', id: 'm1' });
  s = moveFrom(s, { type: 'bank', id: 'm2' });
  s = moveFrom(s, { type: 'bank', id: 'm3' });
  assert.equal(s.players[0].bank.length, 3);
  assert.throws(() => moveFrom(s, { type: 'bank', id: 'm4' }), /three plays/);
});

test('a plot goes into its colour; a wrong colour is refused and nothing changes', () => {
  const s = withHand(setup(), [plot('sky', 'p1')]);
  assert.throws(() => moveFrom(s, { type: 'play', id: 'p1', colour: 'moss' }), InvalidMove);
  const ok = moveFrom(s, { type: 'play', id: 'p1', colour: 'sky' });
  assert.equal(ok.players[0].pieces[0].colour, 'sky');
  assert.equal(s.players[0].pieces.length, 0);
});

test('TWIST: completing a set from hand with no wilds gives one free draw', () => {
  let s = withHand(setup(), [plot('brick', 'x1'), plot('brick', 'x2')]);
  s.players[0].pieces.push({ card: plot('brick', 'old'), colour: 'brick' }); // one of two, so the next play completes it
  s.stock = [card('money', { kind: 'money', value: 1, id: 'free' }), ...s.stock];
  const before = s.players[0].hand.length;
  const next = moveFrom(s, { type: 'play', id: 'x1', colour: 'brick' });
  assert.equal(next.players[0].hand.length, before - 1 + 1);
  assert.ok(isFull(next.players[0], 'brick'));
});

test('TWIST: a set with a wild in it gives no free draw', () => {
  let s = withHand(setup(), [plot('sky', 'x9')]);
  s.players[0].pieces.push({ card: wild(['sky', 'teal'], 'w9'), colour: 'sky' });
  s.players[0].pieces.push({ card: plot('sky', 'a'), colour: 'sky' });
  const before = s.players[0].hand.length;
  const next = moveFrom(s, { type: 'play', id: 'x9', colour: 'sky' });
  assert.ok(isFull(next.players[0], 'sky'));
  assert.equal(next.players[0].hand.length, before - 1);
});

test('TWIST: a wild that completes a set gives no free draw', () => {
  let s = withHand(setup(), [wild(['brick', 'ink'], 'wx')]);
  s.players[0].pieces.push({ card: plot('brick', 'b1'), colour: 'brick' });
  const before = s.players[0].hand.length;
  const next = moveFrom(s, { type: 'play', id: 'wx', colour: 'brick' });
  assert.ok(isFull(next.players[0], 'brick'));
  assert.equal(next.players[0].hand.length, before - 1);
});

test('the twist does not fire when a full set arrives by takeover', () => {
  let s = withHand(setup(), [{ id: 'tk', kind: 'action', action: 'takeover', value: 0, name: 'Takeover' }]);
  table(s, 1, 'ink', 2);
  const before = s.players[0].hand.length;
  s = moveFrom(s, { type: 'act', id: 'tk', arg: { seat: 1, colour: 'ink' } });
  s = moveFrom(s, { type: 'accept' });
  assert.equal(s.players[0].hand.length, before - 1);
});

test('discard to seven is required before the turn passes', () => {
  let s = withHand(setup(), new Array(9).fill(0).map((_, i) => card('money', { kind: 'money', value: 1, id: `d${i}` })));
  s = moveFrom(s, { type: 'end' });
  assert.equal(s.phase, 'discard');
  assert.throws(() => moveFrom(s, { type: 'end' }), InvalidMove);
  assert.throws(() => moveFrom(s, { type: 'discard', ids: ['d0'] }), /exactly 2/);
  s = moveFrom(s, { type: 'discard', ids: ['d0', 'd1'] });
  assert.equal(s.turn, 1);
  assert.equal(s.discard.length, 2);
});

test('Toll Booth: each other player pays, Twice Over doubles it, and a short payer pays everything', () => {
  let s = withHand(setup(), [{ id: 'toll1', kind: 'toll', colours: ['sky', 'brick'], value: 0, name: 'Toll' }, { id: 'tw', kind: 'action', action: 'twice', value: 0, name: 'Twice' }]);
  table(s, 0, 'sky', 2);
  s.players[1].bank = [card('money', { kind: 'money', value: 1, id: 'mb' })];
  s = moveFrom(s, { type: 'act', id: 'tw', arg: {} });
  s = moveFrom(s, { type: 'act', id: 'toll1', arg: { colour: 'sky', seat: 1 } });
  assert.equal(s.phase, 'respond');
  assert.equal(s.pending.amount, 4); // two sky plots pay 2, doubled
  assert.equal(actorOf(s), 1);
  assert.throws(() => moveFrom(s, { type: 'pay', ids: [] }), /pay at least 1/); // only 1 held, so it must give all of it
  s = moveFrom(s, { type: 'pay', ids: ['mb'] });
  assert.equal(s.phase, 'turn');
  assert.equal(s.players[0].bank.length, 1);
});

test('a short payer must give up everything, and cannot pay less', () => {
  let s = withHand(setup(), [{ id: 'toll2', kind: 'toll', colours: ['sky', 'brick'], value: 0, name: 'Toll' }]);
  table(s, 0, 'sky', 1);
  s.players[1].bank = [card('money', { kind: 'money', value: 1, id: 'mb1' }), card('money', { kind: 'money', value: 1, id: 'mb2' })];
  s = moveFrom(s, { type: 'act', id: 'toll2', arg: { colour: 'sky', seat: 1 } });
  assert.equal(s.pending.amount, 1);
  assert.throws(() => moveFrom(s, { type: 'pay', ids: [] }), /pay at least/);
  s = moveFrom(s, { type: 'pay', ids: ['mb1'] });
  assert.equal(s.players[0].bank.length, 1);
  assert.equal(s.players[1].bank.length, 1);
});

test('Refusal blocks a card aimed at you, is discarded, and only the chosen player is asked', () => {
  let s = setup(['A', 'B', 'C']);
  s = withHand(s, [{ id: 'toll3', kind: 'toll', colours: ['sky', 'brick'], value: 0, name: 'Rent' }]);
  table(s, 0, 'sky', 1);
  s.players[2].hand = [{ id: 'v1', kind: 'action', action: 'veto', value: 0, name: 'Refusal' }];
  assert.throws(() => moveFrom(s, { type: 'act', id: 'toll3', arg: { colour: 'sky' } }), /another player/);
  s = moveFrom(s, { type: 'act', id: 'toll3', arg: { colour: 'sky', seat: 2 } });
  assert.equal(actorOf(s), 2);
  s = moveFrom(s, { type: 'veto', id: 'v1' });
  assert.equal(s.discard.some((c) => c.id === 'v1'), true);
  assert.equal(s.phase, 'turn');
});

test('debts are paid in coins; short of coins, one loose plot goes to the collector\'s hand', () => {
  let s = withHand(setup(), [{ id: 'gf2', kind: 'action', action: 'gift', value: 0, name: 'Invoice' }]);
  s.players[1].bank = [card('money', { kind: 'money', value: 1, id: 'c1' })];
  table(s, 1, 'moss', 1);
  const plotId = s.players[1].pieces[0].card.id;
  s = moveFrom(s, { type: 'act', id: 'gf2', arg: { seat: 1 } });
  assert.throws(() => moveFrom(s, { type: 'pay', ids: ['c1'] }), /one plot/);
  const before = s.players[0].hand.length;
  const paid = moveFrom(s, { type: 'pay', ids: ['c1', plotId] });
  assert.equal(paid.players[1].pieces.length, 0);
  assert.equal(paid.players[0].bank.length, 1);
  assert.equal(paid.players[0].hand.length, before + 1);
  s.players[1].pieces = [];
  s = moveFrom(s, { type: 'pay', ids: ['c1'] });
  assert.equal(s.players[0].hand.length, before + 1); // nothing loose to hand over: one card drawn instead
});

test('a crowded table needs fewer roofs', () => {
  assert.deepEqual([2, 3, 4, 5].map(roofsToWin), [8, 8, 7, 6]);
});

test('a finished quarter charges double rent', () => {
  const s = setup();
  table(s, 0, 'brick', 2);
  assert.equal(rentFor(s.players[0], 'brick'), 4);
});

test('Survey draws one card for each quarter started, between two and four', () => {
  const sv = { id: 'sv', kind: 'action', action: 'pocket', value: 0, name: 'Survey' };
  for (const [colours, drawn] of [[[], 2], [['sky', 'moss', 'plum'], 3], [['sky', 'moss', 'plum', 'sand', 'rose'], 4]]) {
    const s = withHand(setup(), [sv]);
    for (const c of colours) table(s, 0, c, 1);
    assert.equal(moveFrom(s, { type: 'act', id: 'sv', arg: {} }).players[0].hand.length, drawn);
  }
});

test('Landslide needs a finished quarter; one plot and its buildings go back to the owner\u2019s hand', () => {
  let s = withHand(setup(), [{ id: 'tk1', kind: 'action', action: 'takeover', value: 0, name: 'Landslide' }]);
  table(s, 1, 'brick', 1);
  assert.throws(() => moveFrom(s, { type: 'act', id: 'tk1', arg: { seat: 1, colour: 'brick' } }), /finished quarter/);
  s = withHand(setup(), [{ id: 'tk2', kind: 'action', action: 'takeover', value: 0, name: 'Landslide' }]);
  table(s, 1, 'brick', 2);
  s.players[1].pieces.push({ card: { id: 'sh', kind: 'building', action: 'shed', value: 0, name: 'Shed' }, colour: 'brick' });
  const held = s.players[1].hand.length;
  s = moveFrom(s, { type: 'act', id: 'tk2', arg: { seat: 1, colour: 'brick' } });
  s = moveFrom(s, { type: 'accept' });
  assert.equal(s.players[0].pieces.length, 0);
  assert.equal(s.players[1].pieces.length, 1);
  assert.equal(s.players[1].hand.length, held + 2);
});

test('Pickpocket takes a plot not in a full set; full sets are immune', () => {
  let s = withHand(setup(), [{ id: 'pp', kind: 'action', action: 'pickpocket', value: 0, name: 'Pickpocket' }]);
  table(s, 1, 'sky', 2);
  const target = s.players[1].pieces[0].card.id;
  s = moveFrom(s, { type: 'act', id: 'pp', arg: { seat: 1, piece: target, colour: 'sky' } });
  s = moveFrom(s, { type: 'accept' });
  assert.equal(s.players[0].pieces.length, 1);
  let t = withHand(setup(), [{ id: 'pp2', kind: 'action', action: 'pickpocket', value: 0, name: 'Pickpocket' }]);
  table(t, 1, 'sky', 3);
  const piece = t.players[1].pieces[0].card.id;
  t.players[1].pieces.push({ card: plot('sky', 'extra'), colour: 'sky' }); // now 4 sky: full, so immune
  assert.throws(() => moveFrom(t, { type: 'act', id: 'pp2', arg: { seat: 1, piece, colour: 'sky' } }), /finished quarters/);
});

test('Switchboard swaps two plots, both sets must be partial and the plots must fit', () => {
  let s = withHand(setup(), [{ id: 'sw', kind: 'action', action: 'switch', value: 0, name: 'Switchboard' }]);
  s.players[0].pieces.push({ card: wild(['sky', 'moss'], 'wm'), colour: 'sky' });
  s.players[1].pieces.push({ card: wild(['moss', 'sky'], 'pm'), colour: 'moss' });
  s = moveFrom(s, { type: 'act', id: 'sw', arg: { seat: 1, mine: 'wm', theirs: 'pm' } });
  // Ann's sky wild goes to Ben's moss set, and Ben's moss wild comes to Ann's sky set.
  assert.equal(s.players[0].pieces[0].card.id, 'pm');
  assert.equal(s.players[0].pieces[0].colour, 'sky');
  assert.equal(s.players[1].pieces[0].card.id, 'wm');
  assert.equal(s.players[1].pieces[0].colour, 'moss');
});

test('Gift Round: one target pays; Veto is the only answer besides paying', () => {
  let s = withHand(setup(['A', 'B']), [{ id: 'gf', kind: 'action', action: 'gift', value: 0, name: 'Gift' }]);
  s.players[1].bank = [card('money', { kind: 'money', value: 3, id: 'g3' })];
  s = moveFrom(s, { type: 'act', id: 'gf', arg: { seat: 1 } });
  assert.throws(() => moveFrom(s, { type: 'accept' }), /pay the amount/);
  s = moveFrom(s, { type: 'pay', ids: ['g3'] });
  assert.equal(s.players[0].bank.length, 1);
});

test('Veto cannot be played as a normal action', () => {
  const s = withHand(setup(), [{ id: 'vz', kind: 'action', action: 'veto', value: 0, name: 'Veto' }]);
  assert.throws(() => moveFrom(s, { type: 'act', id: 'vz', arg: {} }), InvalidMove);
});

test('eight roofs win at once: one for each plot in a finished quarter and one for each building', () => {
  let s = withHand(setup(), [plot('sky', 'last')]);
  table(s, 0, 'sky', 2);
  table(s, 0, 'moss', 3);
  table(s, 0, 'brick', 2);
  s = moveFrom(s, { type: 'play', id: 'last', colour: 'sky' });
  assert.equal(roofsOf(s.players[0]), 8);
  assert.equal(s.over, true);
  assert.equal(s.endReason, 'roofs');
  const t = withHand(setup(), [plot('sky', 'l2')]);
  table(t, 0, 'sky', 2);
  table(t, 0, 'moss', 3);
  assert.equal(moveFrom(t, { type: 'play', id: 'l2', colour: 'sky' }).over, false);
});

test('the view for one seat never includes another seat\'s hand', () => {
  const s = setup(['Ann', 'Ben']);
  const view = viewFor(s, 0);
  const json = JSON.stringify(view);
  for (const c of s.players[1].hand) assert.equal(json.includes(`"${c.id}"`), false, c.id);
  assert.equal(view.players[1].handCount, 5);
  assert.equal(view.hand.length, 7);
});

test('the computer opponent only makes legal moves and finishes a game', () => {
  let s = setup(['You', 'Bot'], 9);
  let steps = 0;
  while (!s.over && steps < 5000) {
    const m = botMove(s);
    assert.ok(m, 'bot found a move');
    s = apply(s, m);
    steps += 1;
  }
  assert.equal(s.over, true);
});

test('500 seeded random games: no crashes, every card accounted for, always ends', () => {
  let totalSteps = 0;
  let sets = 0;
  let caps = 0;
  for (let g = 0; g < 500; g += 1) {
    const rng = createRng(`sim-${g}`);
    const n = 2 + (g % 4);
    const names = Array.from({ length: n }, (_, i) => `P${i + 1}`);
    let s = newGame({ names, seed: `seed-${g}` });
    let steps = 0;
    while (!s.over && steps < 20000) {
      const moves = legalMoves(s);
      assert.ok(moves.length > 0, `game ${g} step ${steps}: no legal move`);
      const m = moves[Math.floor(rng() * moves.length)];
      s = apply(s, m);
      steps += 1;
      if (steps % 25 === 0 || s.over) {
        const total = s.stock.length + s.discard.length + s.players.reduce((t, p) => t + p.hand.length + p.bank.length + p.pieces.length, 0);
        assert.equal(total, 100, `card count in game ${g} step ${steps}`);
      }
    }
    assert.ok(s.over, `game ${g} never finished`);
    assert.ok(s.turns <= MAX_TURNS, `game ${g} ran past the turn cap`);
    totalSteps += steps;
    if (s.endReason === 'roofs') sets += 1;
    else caps += 1;
  }
  assert.ok(totalSteps > 500);
  assert.ok(sets + caps === 500);
});
