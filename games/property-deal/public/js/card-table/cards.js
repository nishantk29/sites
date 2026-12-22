// Card model, deck and seeded shuffle. Pure: no DOM, no Math.random, nothing mutates its input.

export const SUITS = Object.freeze(['clubs', 'diamonds', 'hearts', 'spades']);
export const RANKS = Object.freeze(['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']);
export const JOKER = 'JOKER';

const SUIT_CODE = { clubs: 'C', diamonds: 'D', hearts: 'H', spades: 'S' };
// Plain suit glyphs. U+FE0E asks for the text form, so no platform draws them as colour emoji.
export const SUIT_GLYPH = Object.freeze({
  clubs: '♣︎', diamonds: '♦︎', hearts: '♥︎', spades: '♠︎',
});
const RANK_WORD = { A: 'Ace', J: 'Jack', Q: 'Queen', K: 'King' };
const RANK_VALUE = { A: 1, J: 11, Q: 12, K: 13 };

// A card is { id, rank, suit }. Ids are stable and unique: "AS" (ace of spades), "10H", "JK1" (joker).
export function makeCard(rank, suit) {
  if (!RANKS.includes(rank)) throw new RangeError(`unknown rank ${rank}`);
  if (!SUITS.includes(suit)) throw new RangeError(`unknown suit ${suit}`);
  return { id: `${rank}${SUIT_CODE[suit]}`, rank, suit };
}

export function standardDeck({ jokers = 0 } = {}) {
  if (!Number.isInteger(jokers) || jokers < 0 || jokers > 4) throw new RangeError('jokers must be 0 to 4');
  const cards = [];
  for (const suit of SUITS) for (const rank of RANKS) cards.push(makeCard(rank, suit));
  for (let i = 1; i <= jokers; i += 1) cards.push({ id: `JK${i}`, rank: JOKER, suit: null });
  return cards;
}

export function isJoker(card) {
  return card.rank === JOKER;
}

export function isRed(card) {
  return card.suit === 'hearts' || card.suit === 'diamonds';
}

// Ace is 1, face cards 11 to 13, jokers have no value.
export function rankValue(card) {
  if (isJoker(card)) return null;
  return RANK_VALUE[card.rank] ?? Number(card.rank);
}

export function cardName(card) {
  if (isJoker(card)) return 'Joker';
  return `${RANK_WORD[card.rank] ?? card.rank} of ${card.suit}`;
}

// FNV-1a: a string or number seed becomes a 32-bit start value, the same in every JavaScript engine.
export function hashSeed(seed) {
  const text = String(seed);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

// mulberry32: a small generator with a fixed sequence for a fixed seed. Returns floats in [0, 1).
// A seed that starts with '~' (rooms deal with one, packages/rooms/public/rooms/seats.js) is 128 random bits and keeps
// all of them, so nobody can work out the deal by trying seeds against their own hand.
export function createRng(seed) {
  if (typeof seed === 'string' && seed[0] === '~') return wideRng(seed);
  let a = hashSeed(seed);
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// sfc32 with its 128-bit state filled by four independent hashes of the text.
function wideRng(text) {
  const mix = (k) => {
    let h = k >>> 0;
    for (let i = 0; i < text.length; i += 1) {
      h = Math.imul(h ^ text.charCodeAt(i), 0x9e3779b1);
      h = (h << 13) | (h >>> 19);
    }
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
    return (h ^ (h >>> 13)) >>> 0;
  };
  let [a, b, c, d] = [0x243f6a88, 0x85a308d3, 0x13198a2e, 0x03707344].map(mix);
  const next = () => {
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
  for (let i = 0; i < 12; i += 1) next();
  return next;
}

// Fisher-Yates over a copy. The same cards and seed always give the same order.
export function shuffle(cards, seed) {
  const out = cards.slice();
  const rng = createRng(seed);
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
