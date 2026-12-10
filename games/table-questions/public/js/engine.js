// The rules of Table Questions as plain functions. No DOM here, so the tests can run in Node.
// Shuffles take an injected random source so tests can be seeded. Storage is passed in too,
// so a broken or missing localStorage can never throw out of this file.
import { QUESTIONS } from './cards.js';

export const CROWDS = ['family', 'friends'];
export const LEVELS = ['warmup', 'stories', 'deeper', 'silly'];
export const MIX = 'mix';
export const LEVEL_OPTIONS = [...LEVELS, MIX];
export const CROWD_LABELS = { family: 'Family', friends: 'Friends' };
export const LEVEL_LABELS = { warmup: 'Warm-up', stories: 'Stories', deeper: 'Deeper', silly: 'Silly', mix: 'Mix' };
export const MIN_PEOPLE = 2;
export const MAX_PEOPLE = 12;
export const MAX_NAMES = 12;
export const MAX_NAME_LENGTH = 24;
export const FAVOURITES_KEY = 'table-questions.favorites';
export const NAMES_KEY = 'table-questions.names';

// Seeded generator (mulberry32) so tests get the same shuffle every run.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(items, rng = Math.random) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Every card, built once from the bank. The id is crowd, level and position, which is what
// saved favorites store, so the bank must only ever grow at the end of a list.
export const ALL_CARDS = Object.freeze(
  CROWDS.flatMap((crowd) => LEVELS.flatMap((level) =>
    QUESTIONS[crowd][level].map((text, i) => ({
      id: `${crowd}-${level}-${String(i + 1).padStart(2, '0')}`, crowd, level, text,
    })))),
);
const BY_ID = new Map(ALL_CARDS.map((card) => [card.id, card]));

export function cardById(id) {
  return BY_ID.get(id) ?? null;
}

export function cardsFor(crowd, level) {
  return ALL_CARDS.filter((card) => card.crowd === crowd && (level === MIX || card.level === level));
}

// A deck is a queue of the cards not yet shown this round, plus the card on screen.
// `current` is the card on screen; `queue` is what comes next, in order.
export function createDeck(ids, rng = Math.random) {
  return { ids: [...ids], queue: [], current: null, rng };
}

function freshRound(deck, skip) {
  const order = shuffle(deck.ids, deck.rng);
  // Stops the card on screen from being first again when a new round starts.
  if (order.length > 1 && order[0] === skip) [order[0], order[1]] = [order[1], order[0]];
  return order;
}

export function drawFromDeck(deck) {
  if (deck.queue.length === 0) deck.queue = freshRound(deck, deck.current);
  deck.current = deck.queue.shift();
  return deck.current;
}

// Pass: the card on screen goes to the bottom of the deck, so it returns only after the rest.
export function skipInDeck(deck) {
  if (deck.current === null) return drawFromDeck(deck);
  if (deck.queue.length === 0) {
    deck.queue = shuffle(deck.ids.filter((id) => id !== deck.current), deck.rng);
  }
  deck.queue.push(deck.current);
  deck.current = deck.queue.shift();
  return deck.current;
}

// A session is one game: one crowd, and a deck per level that keeps its place while unused.
export function createSession({ crowd = 'family', rng = Math.random } = {}) {
  return { crowd, rng, level: null, decks: {} };
}

function deckOf(session) {
  if (!session.decks[session.level]) {
    const ids = cardsFor(session.crowd, session.level).map((card) => card.id);
    session.decks[session.level] = createDeck(ids, session.rng);
  }
  return session.decks[session.level];
}

export function setLevel(session, level) {
  if (!LEVEL_OPTIONS.includes(level)) throw new TypeError(`unknown level: ${level}`);
  session.level = level;
  return currentCard(session);
}

export function currentCard(session) {
  const deck = deckOf(session);
  return cardById(deck.current ?? drawFromDeck(deck));
}

export function nextQuestion(session) {
  const deck = deckOf(session);
  drawFromDeck(deck);
  return cardById(deck.current);
}

export function passQuestion(session) {
  const deck = deckOf(session);
  skipInDeck(deck);
  return cardById(deck.current);
}

// New round: a fresh shuffle of the same deck. The card on screen is not first again.
export function reshuffleDeck(deck) {
  const prev = deck.current;
  deck.queue = freshRound(deck, prev);
  deck.current = deck.queue.shift();
  return deck.current;
}

export function reshuffle(session) {
  return cardById(reshuffleDeck(deckOf(session)));
}

// Audience change: the decks are per audience, so a new one starts a fresh deck (and a Friends card shows at once).
export function setCrowd(session, crowd) {
  if (!CROWDS.includes(crowd)) throw new TypeError(`unknown crowd: ${crowd}`);
  if (session.crowd !== crowd) {
    session.crowd = crowd;
    session.decks = {};
  }
  return currentCard(session);
}

// What a saved game keeps: the audience, the level and, for each level, the deck's order and the card on screen.
// The bank and the random source come back on load, so a save is small and plain.
export function sessionToJSON(session) {
  const decks = {};
  for (const [level, deck] of Object.entries(session.decks)) {
    decks[level] = { queue: [...deck.queue], current: deck.current };
  }
  return { crowd: session.crowd, level: session.level, decks };
}

// Returns null when the saved shape is not one this game can read.
export function sessionFromJSON(data, rng = Math.random) {
  if (!data || !CROWDS.includes(data.crowd) || !LEVEL_OPTIONS.includes(data.level)) return null;
  const session = createSession({ crowd: data.crowd, rng });
  session.level = data.level;
  for (const level of LEVEL_OPTIONS) {
    const saved = data.decks?.[level];
    if (!saved) continue;
    const ids = cardsFor(data.crowd, level).map((card) => card.id);
    const known = new Set(ids);
    const deck = createDeck(ids, rng);
    deck.queue = Array.isArray(saved.queue) ? saved.queue.filter((id) => known.has(id)) : [];
    deck.current = known.has(saved.current) ? saved.current : null;
    session.decks[level] = deck;
  }
  return session;
}

// Favorites and names live in localStorage. Every read and write is guarded, so a blocked
// or missing storage just means nothing is remembered.
export function readFavorites(storage) {
  try {
    const list = JSON.parse(storage.getItem(FAVOURITES_KEY) ?? '[]');
    if (!Array.isArray(list)) return [];
    return [...new Set(list.filter((id) => typeof id === 'string'))];
  } catch {
    return [];
  }
}

function writeFavorites(storage, ids) {
  try {
    storage.setItem(FAVOURITES_KEY, JSON.stringify(ids));
    return true;
  } catch {
    return false;
  }
}

export function keepCard(storage, id) {
  const ids = readFavorites(storage);
  if (!ids.includes(id)) ids.push(id);
  return writeFavorites(storage, ids);
}

export function unkeepCard(storage, id) {
  return writeFavorites(storage, readFavorites(storage).filter((x) => x !== id));
}

export function parseNames(text) {
  return String(text)
    .split(/\r?\n/)
    .map((line) => line.trim().slice(0, MAX_NAME_LENGTH))
    .filter(Boolean)
    .slice(0, MAX_NAMES);
}

export function readNames(storage) {
  try {
    const list = JSON.parse(storage.getItem(NAMES_KEY) ?? '[]');
    return Array.isArray(list) ? list.filter((n) => typeof n === 'string').slice(0, MAX_NAMES) : [];
  } catch {
    return [];
  }
}

export function writeNames(storage, names) {
  try {
    storage.setItem(NAMES_KEY, JSON.stringify(names));
    return true;
  } catch {
    return false;
  }
}

export function clampPeople(n) {
  const v = Math.round(Number(n));
  if (!Number.isFinite(v)) return 4;
  return Math.min(MAX_PEOPLE, Math.max(MIN_PEOPLE, v));
}

// Picks a name if there are any, otherwise a numbered seat. Never returns an empty string.
// avoid: the last person picked. With more than one person to choose from, the same one is never picked twice running.
export function pickPlayer(names, count, rng = Math.random, avoid = null) {
  const pool = names.length ? names : Array.from({ length: clampPeople(count) }, (_, i) => `Player ${i + 1}`);
  const others = avoid !== null && pool.length > 1 ? pool.filter((n) => n !== avoid) : pool;
  const options = others.length ? others : pool;
  return options[Math.floor(rng() * options.length)];
}
