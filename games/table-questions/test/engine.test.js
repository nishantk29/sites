import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  CROWDS, LEVELS, MIX, LEVEL_OPTIONS, MAX_NAMES, FAVOURITES_KEY, NAMES_KEY,
  ALL_CARDS, cardsFor, cardById, mulberry32, shuffle,
  createDeck, drawFromDeck, skipInDeck,
  createSession, setLevel, currentCard, nextQuestion, passQuestion,
  readFavourites, keepCard, unkeepCard, readNames, writeNames, parseNames,
  pickPlayer, clampPeople,
} from '../public/js/engine.js';
import { QUESTIONS } from '../public/js/cards.js';

function fakeStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => { data.set(k, String(v)); },
    removeItem: (k) => { data.delete(k); },
  };
}

const brokenStorage = {
  getItem() { throw new Error('storage denied'); },
  setItem() { throw new Error('storage denied'); },
  removeItem() { throw new Error('storage denied'); },
};

const idsFor = (crowd, level) => cardsFor(crowd, level).map((c) => c.id);

test('the seeded generator gives the same sequence and shuffle is a permutation', () => {
  const a = mulberry32(42), b = mulberry32(42);
  for (let i = 0; i < 20; i++) assert.equal(a(), b());
  const items = [1, 2, 3, 4, 5, 6, 7, 8];
  const s = shuffle(items, mulberry32(9));
  assert.deepEqual([...s].sort((x, y) => x - y), items);
  assert.deepEqual(items, [1, 2, 3, 4, 5, 6, 7, 8], 'shuffle must not change its input');
});

test('no repeats until the deck is exhausted, then it reshuffles', () => {
  for (const crowd of CROWDS) {
    for (const level of LEVEL_OPTIONS) {
      const ids = idsFor(crowd, level);
      const deck = createDeck(ids, mulberry32(7));
      const sorted = [...ids].sort();
      for (let round = 0; round < 3; round++) {
        const drawn = Array.from({ length: ids.length }, () => drawFromDeck(deck));
        assert.deepEqual([...drawn].sort(), sorted, `${crowd}/${level} round ${round + 1} shows every card once`);
      }
    }
  }
});

test('a reshuffle does not reuse the same order and never starts on the card just shown', () => {
  const ids = idsFor('family', 'warmup');
  const first = [];
  const second = [];
  const deck = createDeck(ids, mulberry32(3));
  for (let i = 0; i < ids.length; i++) first.push(drawFromDeck(deck));
  for (let i = 0; i < ids.length; i++) second.push(drawFromDeck(deck));
  assert.notDeepEqual(first, second);

  for (let seed = 1; seed <= 50; seed++) {
    const d = createDeck(['a', 'b', 'c'], mulberry32(seed));
    let last = null;
    for (let i = 0; i < 9; i++) {
      const card = drawFromDeck(d);
      if (i % 3 === 0 && last !== null) assert.notEqual(card, last, `seed ${seed}`);
      last = card;
    }
  }
});

test('pass moves the card to the bottom of the deck', () => {
  const ids = idsFor('friends', 'deeper');
  const n = ids.length;
  const deck = createDeck(ids, mulberry32(11));
  const a = drawFromDeck(deck);
  const b = skipInDeck(deck);
  assert.notEqual(b, a);
  const rest = Array.from({ length: n - 1 }, () => drawFromDeck(deck));
  assert.equal(rest.at(-1), a, 'the passed card is the last one before the deck runs out');
  assert.deepEqual([b, ...rest.slice(0, -1)].sort(), [...ids].filter((id) => id !== a).sort());
});

test('pass on the last card of a round does not show it straight away', () => {
  const ids = ['a', 'b', 'c', 'd', 'e'];
  for (let seed = 1; seed <= 30; seed++) {
    const deck = createDeck(ids, mulberry32(seed));
    for (let i = 0; i < ids.length - 1; i++) drawFromDeck(deck);
    const last = drawFromDeck(deck);
    const after = skipInDeck(deck);
    assert.notEqual(after, last, `seed ${seed}`);
    const restOfRound = Array.from({ length: ids.length - 1 }, () => drawFromDeck(deck));
    assert.equal(restOfRound.at(-1), last, `seed ${seed}: passed card returns at the bottom`);
  }
});

test('switching level keeps every other level where it was', () => {
  const session = createSession({ crowd: 'family', rng: mulberry32(5) });
  const total = idsFor('family', 'warmup').length;

  setLevel(session, 'warmup');
  const seen = [currentCard(session).id];
  for (let i = 0; i < 9; i++) seen.push(nextQuestion(session).id);

  setLevel(session, 'silly');
  for (let i = 0; i < 6; i++) nextQuestion(session);

  const back = setLevel(session, 'warmup');
  assert.equal(back.id, seen.at(-1), 'returning shows the card that was on screen');
  for (let i = seen.length; i < total; i++) seen.push(nextQuestion(session).id);
  assert.equal(new Set(seen).size, total, 'warm-up still has no repeats after the detour');
  assert.ok(seen.every((id) => id.startsWith('family-warmup-')));
});

test('the mix deck covers all four levels for the crowd and nothing else', () => {
  const ids = idsFor('family', MIX);
  assert.equal(ids.length, 100);
  assert.ok(ids.every((id) => id.startsWith('family-')));
  for (const level of LEVELS) assert.ok(ids.some((id) => id.startsWith(`family-${level}-`)));
});

test('a session only draws from its own crowd', () => {
  const session = createSession({ crowd: 'friends', rng: mulberry32(2) });
  setLevel(session, MIX);
  for (let i = 0; i < 150; i++) assert.ok(nextQuestion(session).id.startsWith('friends-'));
});

test('every level has at least 25 questions for each crowd', () => {
  for (const crowd of CROWDS) {
    for (const level of LEVELS) {
      assert.ok(QUESTIONS[crowd][level].length >= 25, `${crowd}/${level} has ${QUESTIONS[crowd][level].length}`);
    }
  }
  assert.ok(ALL_CARDS.length >= 200);
});

test('no question appears twice', () => {
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
  const seen = new Set();
  for (const card of ALL_CARDS) {
    const key = norm(card.text);
    assert.ok(!seen.has(key), `duplicate: ${card.text}`);
    seen.add(key);
  }
});

test('every question is one plain question in the house style', () => {
  for (const card of ALL_CARDS) {
    assert.equal((card.text.match(/\?/g) || []).length, 1, card.text);
    assert.ok(card.text.endsWith('?'), card.text);
    assert.ok(!card.text.includes('!'), card.text);
    assert.ok(card.text.length >= 20 && card.text.length <= 160, card.text);
    assert.doesNotMatch(card.text, /unlock|journey|embrace|delve|tapestry/i, card.text);
  }
});

test('card ids are unique and resolve to their card', () => {
  assert.equal(new Set(ALL_CARDS.map((c) => c.id)).size, ALL_CARDS.length);
  for (const card of ALL_CARDS) assert.equal(cardById(card.id), card);
  assert.equal(cardById('nope'), null);
});

test('favourites add, do not duplicate, and remove, with a fake storage', () => {
  const storage = fakeStorage();
  assert.deepEqual(readFavourites(storage), []);
  assert.equal(keepCard(storage, 'family-warmup-01'), true);
  assert.equal(keepCard(storage, 'family-warmup-01'), true);
  assert.equal(keepCard(storage, 'friends-silly-03'), true);
  assert.deepEqual(readFavourites(storage), ['family-warmup-01', 'friends-silly-03']);
  assert.ok(storage.data.has(FAVOURITES_KEY));

  assert.equal(unkeepCard(storage, 'family-warmup-01'), true);
  assert.deepEqual(readFavourites(storage), ['friends-silly-03']);
});

test('favourites survive bad stored data', () => {
  assert.deepEqual(readFavourites(fakeStorage({ [FAVOURITES_KEY]: '{not json' })), []);
  assert.deepEqual(readFavourites(fakeStorage({ [FAVOURITES_KEY]: '{"a":1}' })), []);
  assert.deepEqual(readFavourites(fakeStorage({ [FAVOURITES_KEY]: '["x", 4, "x"]' })), ['x']);
});

test('the game still runs when storage is blocked or missing', () => {
  for (const storage of [brokenStorage, null]) {
    assert.deepEqual(readFavourites(storage), []);
    assert.equal(keepCard(storage, 'family-warmup-01'), false);
    assert.equal(unkeepCard(storage, 'family-warmup-01'), false);
    assert.deepEqual(readNames(storage), []);
    assert.equal(writeNames(storage, ['Ana']), false);
  }
  const session = createSession({ crowd: 'family', rng: mulberry32(1) });
  assert.ok(setLevel(session, 'stories'));
});

test('names are optional, trimmed, capped and remembered', () => {
  assert.deepEqual(parseNames('  Ana \n\n Ben\r\n'), ['Ana', 'Ben']);
  const many = Array.from({ length: 20 }, (_, i) => `P${i}`).join('\n');
  assert.equal(parseNames(many).length, MAX_NAMES);
  assert.ok(parseNames('x'.repeat(100))[0].length <= 24);

  const storage = fakeStorage();
  assert.equal(writeNames(storage, ['Ana', 'Ben']), true);
  assert.ok(storage.data.has(NAMES_KEY));
  assert.deepEqual(readNames(storage), ['Ana', 'Ben']);
});

test('pick someone chooses a name, or a numbered seat when there are no names', () => {
  const names = ['Ana', 'Ben', 'Cy'];
  for (let seed = 1; seed <= 20; seed++) {
    assert.ok(names.includes(pickPlayer(names, 4, mulberry32(seed))));
    const seat = pickPlayer([], 5, mulberry32(seed));
    assert.match(seat, /^Player [1-5]$/);
  }
  assert.equal(clampPeople(1), 2);
  assert.equal(clampPeople(99), 12);
  assert.equal(clampPeople('nonsense'), 4);
});

test('the engine never touches the DOM', () => {
  const src = readFileSync(new URL('../public/js/engine.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /\bdocument\.|\bwindow\./);
});
