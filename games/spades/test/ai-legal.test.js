// The search keeps its own compact copy of the rules and deals hidden cards itself. These tests hold both to the engine:
// the legal cards agree at every position, every deal the search makes is a whole one, and no computer move is ever refused.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../public/js/engine.js';
import * as ai from '../public/js/ai.js';
import { createRng } from '../public/js/card-table/cards.js';

const names = ['a', 'b', 'c', 'd'];
const adapter = ai.spadesAdapter;
const OVER = ['hand-over', 'game-over'];
const SUITS_OF = (n) => Math.floor(n / 13);

// One seeded hand driven by random legal moves, which reaches the odd corners a sensible player avoids. visit() sees every play position.
function randomHand(seed, visit) {
  const rng = createRng(`fuzz-${seed}`);
  let g = engine.newGame({ names, seed: `fuzz-${seed}` });
  while (!OVER.includes(g.phase)) {
    if (g.phase !== 'play') { g = engine.apply(g, { type: 'bid', bid: Math.floor(rng() * 14) }); continue; }
    visit(g, rng);
    const plays = engine.legalPlays(g);
    g = engine.apply(g, { type: 'play', id: plays[Math.floor(rng() * plays.length)].id });
  }
}

test('the search and the engine agree on the legal cards at every position of 150 random hands', () => {
  let positions = 0;
  for (let seed = 1; seed <= 150; seed += 1) {
    randomHand(seed, (g) => {
      const mine = adapter.legalMoves(ai.toSearchState(g, g.turn), g.turn).map(ai.toId).sort();
      assert.deepEqual(mine, engine.legalPlays(g).map((c) => c.id).sort(), `seed ${seed}, move ${g.moves}`);
      positions += 1;
    });
  }
  assert.ok(positions >= 150 * 52);
});

// A whole deal: every card the seat cannot see is in exactly one other hand, each hand is its real size, and nobody holds a
// suit they have shown they are out of. The real hands are such a deal, so one always exists.
function assertWholeDeal(g, s, d, label) {
  const seat = g.turn;
  const unseen = g.hands.flatMap((h, i) => (i === seat ? [] : h.map((c) => ai.toN(c.id)))).sort((a, b) => a - b);
  const dealt = d.hands.flatMap((h, i) => (i === seat ? [] : h)).sort((a, b) => a - b);
  assert.deepEqual(dealt, unseen, `${label}: every unseen card once`);
  for (let i = 0; i < 4; i += 1) {
    if (i === seat) { assert.deepEqual(d.hands[i], s.hands[i]); continue; }
    assert.equal(d.hands[i].length, g.hands[i].length, `${label}: seat ${i} hand size`);
    for (const c of d.hands[i]) assert.ok(!(s.voids[i] & (1 << SUITS_OF(c))), `${label}: seat ${i} is out of the suit of ${ai.toId(c)}`);
    for (const c of (s.known ? s.known[i] : [])) if (unseen.includes(c)) assert.ok(d.hands[i].includes(c), `${label}: passed card stays put`);
  }
}

test('every deal of the hidden cards is whole and honours shown voids, by the usual way and by the sure way', () => {
  let deals = 0;
  for (let seed = 1; seed <= 60; seed += 1) {
    randomHand(seed, (g, rng) => {
      const seat = g.turn;
      const s = ai.toSearchState(g, seat);
      assertWholeDeal(g, s, adapter.determinize(s, seat, rng), `seed ${seed} move ${g.moves} determinize`);
      const pool = g.hands.flatMap((h, i) => (i === seat ? [] : h.map((c) => ai.toN(c.id))));
      const need = g.hands.map((h, i) => (i === seat ? 0 : h.length));
      assertWholeDeal(g, s, ai.fillDeal(s, seat, pool, need, rng), `seed ${seed} move ${g.moves} fillDeal`);
      deals += 2;
    });
  }
  assert.ok(deals > 6000);
});

test('the sure deal finds the one arrangement that fits when the voids leave no slack', () => {
  // seat 0 looks on; seat 1 is out of suits 1, 2 and 3, seat 2 out of 0, 2 and 3, seat 3 out of 0 and 1: suit 0 must go to seat 1, suit 1 to seat 2.
  const pool = [0, 1, 2, 13, 14, 15, 26, 27, 39];
  const s = { hands: [[5], [0, 0, 0], [0, 0, 0], [0, 0, 0]], voids: [0, 0b1110, 0b1101, 0b0011], known: [[], [], [], []] };
  for (let n = 0; n < 50; n += 1) {
    const d = ai.fillDeal(s, 0, pool, [0, 3, 3, 3], createRng(`tight-${n}`));
    assert.deepEqual(d.hands[1].slice().sort((a, b) => a - b), [0, 1, 2]);
    assert.deepEqual(d.hands[2].slice().sort((a, b) => a - b), [13, 14, 15]);
    assert.deepEqual(d.hands[3].slice().sort((a, b) => a - b), [26, 27, 39]);
  }
  // information that cannot all be true still gives real cards and right sizes, never placeholders
  const odd = ai.fillDeal({ ...s, voids: [0, 0b1111, 0b1111, 0b1111] }, 0, pool, [0, 3, 3, 3], createRng('odd'));
  assert.deepEqual(odd.hands.slice(1).flat().sort((a, b) => a - b), pool);
  assert.deepEqual(odd.hands.slice(1).map((h) => h.length), [3, 3, 3]);
});

test('a card the engine would refuse is never returned: the guard falls back to the best legal one', () => {
  let checked = 0;
  randomHand(7, (g) => {
    const plays = engine.legalPlays(g);
    const hand = g.hands[g.turn];
    const illegal = hand.find((c) => !plays.some((p) => p.id === c.id));
    if (!illegal) return;
    const ranked = [{ move: ai.toN(illegal.id), visits: 90, value: 0.9 }, ...plays.map((c, i) => ({ move: ai.toN(c.id), visits: 10 - i, value: 0.5 }))];
    assert.equal(ai.enginePlay(g, g.turn, plays, ai.toN(illegal.id), ranked), plays[0].id);
    assert.ok(plays.some((p) => p.id === ai.enginePlay(g, g.turn, plays, null, [])));
    checked += 1;
  });
  assert.ok(checked > 0);
});

test('fuzz: every computer move is engine-legal over 40 seeded hands with the levels mixed round the table', () => {
  const levels = ['hard', 'medium', 'easy', 'hard'];
  let moves = 0;
  for (let seed = 1; seed <= 40; seed += 1) {
    let g = engine.newGame({ names, seed: `legal-fuzz-${seed}` });
    while (!OVER.includes(g.phase)) {
      const level = levels[(g.turn + seed) % 4];
      const move = ai.computerMove(g, level, { maxMillis: Infinity, iterations: level === 'hard' ? 40 : 15 });
      if (move.type === 'play') assert.ok(engine.legalPlays(g).some((c) => c.id === move.id), `seed ${seed}: ${level} played ${move.id}`);
      g = engine.apply(g, move);
      moves += 1;
    }
  }
  assert.ok(moves >= 40 * 52);
});

test('fuzz: the sliced browser search also plays only engine-legal cards', async () => {
  for (let seed = 1; seed <= 4; seed += 1) {
    let g = engine.newGame({ names, seed: `async-fuzz-${seed}` });
    while (!OVER.includes(g.phase)) {
      const move = g.phase === 'play' && g.moves % 6 === 0 ? await ai.computerMoveAsync(g, 'medium', { yieldTo: (fn) => fn() }) : ai.computerMove(g, 'easy');
      if (move.type === 'play') assert.ok(engine.legalPlays(g).some((c) => c.id === move.id), `seed ${seed}: played ${move.id}`);
      g = engine.apply(g, move);
    }
  }
});
