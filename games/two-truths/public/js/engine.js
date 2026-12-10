// Pure rules for Two Truths. No DOM and no timers: every function takes state and returns new state.
// The app owns the clock and the screens; this file owns who tells, who guesses and who scores.
import { PROMPTS } from './prompts.js';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 10;
export const NAME_MAX = 20;
export const SECONDS_OPTIONS = Object.freeze([60, 90, 120]);
export const ROTATION_OPTIONS = Object.freeze([1, 2]);
export const DEFAULT_SETTINGS = Object.freeze({ seconds: 90, rotations: 1 });

// Small seeded generator so shuffles can be replayed in tests. Returns floats in [0, 1).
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

// Fisher-Yates on a copy, so the caller's array is never changed.
export function shuffle(items, rng = Math.random) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function cleanName(raw) {
  return String(raw ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX).trim();
}

// Returns { names } when the list can play, otherwise { error } with a sentence for the screen.
export function checkNames(rawNames) {
  const names = rawNames.map(cleanName);
  if (names.some((n) => n === '')) return { error: 'Every player needs a name. Fill in or remove the empty row.' };
  if (names.length < MIN_PLAYERS) return { error: `Add at least ${MIN_PLAYERS} players.` };
  if (names.length > MAX_PLAYERS) return { error: `Two Truths takes up to ${MAX_PLAYERS} players. Remove one to start.` };
  const seen = new Set();
  for (const name of names) {
    const key = name.toLowerCase();
    if (seen.has(key)) return { error: `Two players are called ${name}. Give each player a different name.` };
    seen.add(key);
  }
  return { names };
}

export function normaliseSettings({ seconds, rotations } = {}) {
  return {
    seconds: SECONDS_OPTIONS.includes(seconds) ? seconds : DEFAULT_SETTINGS.seconds,
    rotations: ROTATION_OPTIONS.includes(rotations) ? rotations : DEFAULT_SETTINGS.rotations,
  };
}

export const totalRounds = (playerCount, rotations) => playerCount * rotations;

// Everyone except the storyteller, starting with the person after them and wrapping round.
export function guessersOf(names, storyteller) {
  const i = names.indexOf(storyteller);
  return [...names.slice(i + 1), ...names.slice(0, i)];
}

// Deck: `all` is every prompt id, `remaining` is what is left in this pass, `lastId` the last drawn.
export function drawFromDeck(deck, rng = Math.random) {
  let remaining = deck.remaining;
  if (remaining.length === 0) {
    remaining = shuffle(deck.all, rng);
    // A reshuffle must not show the card that was just on screen first.
    if (remaining.length > 1 && remaining[0] === deck.lastId) {
      [remaining[0], remaining[1]] = [remaining[1], remaining[0]];
    }
  }
  const [id, ...rest] = remaining;
  return { id, deck: { all: deck.all, remaining: rest, lastId: id } };
}

const promptsById = new Map(PROMPTS.map((p) => [p.id, p]));
export const promptById = (id) => promptsById.get(id) ?? null;

export function createGame({ names, seconds, rotations, rng = Math.random }) {
  const checked = checkNames(names);
  if (checked.error) throw new Error(checked.error);
  const settings = normaliseSettings({ seconds, rotations });
  const all = PROMPTS.map((p) => p.id);
  return {
    names: checked.names,
    seconds: settings.seconds,
    rotations: settings.rotations,
    total: totalRounds(checked.names.length, settings.rotations),
    roundIndex: 0,
    scores: Object.fromEntries(checked.names.map((n) => [n, 0])),
    deck: { all, remaining: shuffle(all, rng), lastId: null },
    current: null,
    log: [],
  };
}

export const isFinished = (game) => game.roundIndex >= game.total;

// Null once the game is over.
export function currentRound(game) {
  if (isFinished(game)) return null;
  const storyteller = game.names[game.roundIndex % game.names.length];
  return {
    number: game.roundIndex + 1,
    total: game.total,
    storyteller,
    guessers: guessersOf(game.names, storyteller),
  };
}

// Draws the next prompt for the current round, or a replacement when the storyteller skips.
export function nextPrompt(game, rng = Math.random) {
  const { id, deck } = drawFromDeck(game.deck, rng);
  return { ...game, deck, current: promptById(id) };
}

export function checkCount(count, guessers) {
  return Number.isInteger(count) && count >= 0 && count <= guessers;
}

// rightGuessers: the names of the guessers who picked the lie.
// Right guessers get 1 point each; the storyteller gets 1 point per wrong guesser.
export function scoreRound(game, rightGuessers) {
  const round = currentRound(game);
  if (!round) throw new Error('The game is already finished.');
  const right = [...rightGuessers];
  if (new Set(right).size !== right.length) throw new Error('A name is picked twice.');
  if (right.some((n) => !round.guessers.includes(n))) throw new Error('Only guessers can score this round.');

  const gained = Object.fromEntries(game.names.map((n) => [n, 0]));
  for (const n of right) gained[n] += 1;
  gained[round.storyteller] += round.guessers.length - right.length;

  const scores = Object.fromEntries(game.names.map((n) => [n, game.scores[n] + gained[n]]));
  const entry = {
    round: round.number,
    storyteller: round.storyteller,
    promptId: game.current?.id ?? null,
    right,
    gained,
  };
  return {
    game: { ...game, scores, roundIndex: game.roundIndex + 1, current: null, log: [...game.log, entry] },
    gained,
  };
}

// Highest score first; equal scores keep entry order and share a place ("1, 2, 2, 4").
export function standings(game) {
  const rows = game.names.map((name, i) => ({ name, score: game.scores[name], i }));
  rows.sort((a, b) => b.score - a.score || a.i - b.i);
  return rows.map((row) => ({
    name: row.name,
    score: row.score,
    place: 1 + rows.filter((other) => other.score > row.score).length,
  }));
}

const pointsText = (n) => `${n} ${n === 1 ? 'point' : 'points'}`;

function joinNames(list) {
  if (list.length <= 1) return list.join('');
  return `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;
}

export function winnerLine(game) {
  const top = standings(game).filter((row) => row.place === 1);
  const names = joinNames(top.map((row) => row.name));
  const points = pointsText(top[0].score);
  return top.length === 1 ? `${names} wins with ${points}.` : `${names} tie for the win with ${points}.`;
}

// Clock helpers. The deadline is a timestamp so a sleeping phone does not stop the count.
export const timeLeft = (deadline, now) => Math.max(0, deadline - now);

export function formatClock(ms) {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
