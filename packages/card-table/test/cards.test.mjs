import assert from 'node:assert/strict';
import test from 'node:test';
import { standardDeck, shuffle, createRng, hashSeed, makeCard, cardName, rankValue } from '../cards.js';

test('shuffle is deterministic: the same seed gives the same order, and a different seed gives another', () => {
  const deck = standardDeck();
  assert.deepEqual(shuffle(deck, 'table-1').map((c) => c.id), shuffle(deck, 'table-1').map((c) => c.id));
  assert.notDeepEqual(shuffle(deck, 'table-1').map((c) => c.id), shuffle(deck, 'table-2').map((c) => c.id));
});

test('shuffle pins one golden order for a fixed seed, so a change to the generator is noticed', () => {
  const order = shuffle(standardDeck(), 42).slice(0, 6).map((c) => c.id);
  assert.deepEqual(order, GOLDEN_42);
});

test('shuffle keeps every card and does not change its input', () => {
  const deck = standardDeck({ jokers: 2 });
  const before = deck.map((c) => c.id).join();
  const out = shuffle(deck, 'x');
  assert.equal(deck.map((c) => c.id).join(), before, 'input untouched');
  assert.deepEqual(out.map((c) => c.id).sort(), deck.map((c) => c.id).sort());
});

test('the rng gives floats in [0, 1) and the seed hash is stable', () => {
  const rng = createRng('abc');
  for (let i = 0; i < 1000; i += 1) {
    const v = rng();
    assert.ok(v >= 0 && v < 1, `value ${v}`);
  }
  assert.equal(hashSeed('abc'), hashSeed('abc'));
  assert.notEqual(hashSeed('abc'), hashSeed('abd'));
});

test('deck integrity: 52 cards with 52 unique ids, every rank and suit once', () => {
  const deck = standardDeck();
  assert.equal(deck.length, 52);
  assert.equal(new Set(deck.map((c) => c.id)).size, 52);
  assert.equal(new Set(deck.map((c) => `${c.rank}/${c.suit}`)).size, 52);
  assert.equal(deck.find((c) => c.id === 'AS').rank, 'A');
  assert.equal(deck.find((c) => c.id === '10H').suit, 'hearts');
});

test('jokers add unique ids and are limited to 0 to 4', () => {
  const deck = standardDeck({ jokers: 2 });
  assert.equal(deck.length, 54);
  assert.equal(new Set(deck.map((c) => c.id)).size, 54);
  assert.throws(() => standardDeck({ jokers: 5 }), RangeError);
  assert.throws(() => standardDeck({ jokers: 1.5 }), RangeError);
});

test('card model: labels and values', () => {
  assert.equal(cardName(makeCard('Q', 'hearts')), 'Queen of hearts');
  assert.equal(cardName(makeCard('7', 'spades')), '7 of spades');
  assert.equal(rankValue(makeCard('A', 'clubs')), 1);
  assert.equal(rankValue(makeCard('K', 'clubs')), 13);
  assert.equal(rankValue(makeCard('9', 'clubs')), 9);
  assert.throws(() => makeCard('1', 'clubs'), RangeError);
  assert.throws(() => makeCard('A', 'stars'), RangeError);
});

// Recorded from the first run of this generator. A changed value means the shuffle changed for every saved game.
const GOLDEN_42 = ['2H', '8D', 'AS', '5S', '5D', '10H'];
