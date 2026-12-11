// Last Letter in a room: everyone on their own phone. The player whose turn it is types their word; the server
// checks the letter and remembers every word said, so Already said is automatic. Anyone else can challenge the
// last word if it is not a real word or does not fit the category. The turn clock runs on the server.
// Plain data in, plain data out, so the room server can store the state and tests can replay it.
import { makeRoom } from '../rooms/core.js';
import { CATEGORIES, LIVES, LETTERS, MAX_PLAYERS, MIN_PLAYERS, nextAlive, normaliseCategory } from './engine.js';

// Typing takes longer than saying a word out loud, so a room's turns are longer than the single phone's.
export const ROOM_TIMERS = [10, 15, 20, 30];
export const ROOM_DEFAULT_TIMER = 15;
export const WORD_MAX = 30;
export const WORDS_SHOWN = 8;
// A phone works out the time from the server's clock, a little late, so a word typed as its clock hits zero
// still counts if it reaches the server within this long. Time's up waits out the same slack, so another phone's
// report can't end the turn before a late word arrives.
export const CLOCK_SLACK = 1000;
const START_LETTERS = LETTERS.split('').filter((l) => !'QXZ'.includes(l));

// Letters only, for comparing words and finding their first and last letters: "Café-au-lait" -> "CAFEAULAIT".
export const letters = (word) => String(word ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z]/g, '');
export const cleanWord = (word) => String(word ?? '').replace(/\s+/g, ' ').trim().slice(0, WORD_MAX);

export function settings(current, input = {}) {
  const next = { ...current };
  if ('category' in input) {
    if (!CATEGORIES.includes(input.category)) return { error: 'Pick a category from the list.' };
    next.category = input.category;
  }
  if ('timer' in input) {
    if (!ROOM_TIMERS.includes(input.timer)) return { error: 'Pick 10, 15, 20 or 30 seconds.' };
    next.timer = input.timer;
  }
  return next;
}

const alive = (state) => state.players.filter((p) => p.lives > 0);

// Start the next turn at players[turn], with a fresh clock. Every change of turn bumps seq, so a late
// Time's up or a stale challenge from an earlier turn does nothing.
const turnAt = (state, turn, now) => ({ ...state, turn, deadline: now + state.timer * 1000, seq: state.seq + 1 });

function finish(state) {
  const left = alive(state);
  return { ...state, status: 'over', turn: -1, deadline: null, lastWord: null, winner: left.length === 1 ? left[0].id : null };
}

// The player at `index` loses a life; the letter stays and the turn passes on (RULES.md, Losing a life).
function loseLife(state, index, type, now, word = null) {
  const players = state.players.map((p, i) => (i === index ? { ...p, lives: Math.max(0, p.lives - 1) } : p));
  const who = players[index];
  const next = { ...state, players, lastWord: null, last: { type, player: who.name, word, eliminated: who.lives === 0 } };
  if (alive(next).length <= 1) return finish(next);
  return turnAt(next, nextAlive(players, index), now);
}

export function startGame({ players, settings: s, rng, now }) {
  if (players.length < MIN_PLAYERS) return { error: `Last Letter needs at least ${MIN_PLAYERS} players.` };
  if (players.length > MAX_PLAYERS) return { error: `Up to ${MAX_PLAYERS} players can play.` };
  const letter = START_LETTERS[Math.floor(rng() * START_LETTERS.length) % START_LETTERS.length];
  const state = {
    category: normaliseCategory(s.category),
    timer: ROOM_TIMERS.includes(s.timer) ? s.timer : ROOM_DEFAULT_TIMER,
    players: players.map((p) => ({ id: p.id, name: p.name, lives: LIVES })),
    letter,
    words: [],      // the most recent words, newest last: { name, word }
    used: [],       // every word said this game, as letters only
    status: 'playing',
    winner: null,
    last: null,     // what just happened, for the status line
    lastWord: null, // the word that can still be challenged: { by, word, key, letter (the one before it) }
    seq: 0,
    turn: 0,
    deadline: null,
  };
  return { state: turnAt(state, 0, now) };
}

export function act(state, action, { now }) {
  if (state.status !== 'playing') return { error: 'The game is over.' };
  const meIndex = state.players.findIndex((p) => p.id === action.by);
  const current = state.players[state.turn];
  switch (action.type) {
    case 'word': {
      if (action.by !== current.id) return { error: 'Wait for your turn.' };
      if (action.seq !== state.seq) return { error: 'Your turn has ended.' };
      if (now > state.deadline + CLOCK_SLACK) return { error: 'Time is up.' };
      const word = cleanWord(action.word);
      const key = letters(word);
      if (key.length < 2) return { error: 'Type a word.' };
      if (key[0] !== state.letter) return { error: `Your word needs to start with ${state.letter}.` };
      if (state.used.includes(key)) return { error: 'That was already said. Try another word.' };
      const letter = key[key.length - 1];
      const next = {
        ...state,
        letter,
        words: [...state.words, { name: current.name, word }].slice(-WORDS_SHOWN),
        used: [...state.used, key],
        last: { type: 'accepted', player: current.name, word, letter, eliminated: false },
        lastWord: { by: current.id, word, key, letter: state.letter },
      };
      return { state: turnAt(next, nextAlive(next.players, state.turn), now) };
    }
    case 'pass':
      if (action.by !== current.id) return { error: 'Wait for your turn.' };
      if (action.seq !== state.seq) return { state };
      return { state: loseLife(state, state.turn, 'passed', now) };
    case 'timeout':
      // Any phone may report the time is up; the first report for this turn counts, the rest do nothing.
      if (action.seq !== state.seq) return { state };
      if (now < state.deadline + CLOCK_SLACK) return { error: 'There is still time on the clock.' };
      return { state: loseLife(state, state.turn, 'timeout', now) };
    case 'challenge': {
      const lw = state.lastWord;
      if (!lw || action.word !== lw.key) return { error: 'That word can no longer be challenged.' };
      if (lw.by === action.by) return { error: 'You cannot challenge your own word.' };
      if (meIndex === -1) return { error: 'Only players can challenge.' };
      // Out players (no lives left) still see the game, but they cannot challenge (RULES.md, Challenging a word).
      if (state.players[meIndex].lives === 0) return { error: 'You are out, so you cannot challenge.' };
      const byIndex = state.players.findIndex((p) => p.id === lw.by);
      // Take the word back: it was never said, and the letter goes back to the one before it.
      const undone = {
        ...state,
        letter: lw.letter,
        words: state.words.slice(0, -1),
        used: state.used.filter((k) => k !== lw.key),
      };
      return { state: loseLife(undone, byIndex, 'challenged', now, lw.word) };
    }
    default:
      return { error: 'Unknown move.' };
  }
}

// Everyone sees the same game. Someone sitting out (playerId null) sees it too but cannot act; a player who is out
// (no lives left) sees it and cannot challenge either.
export function viewGame(state, playerId) {
  const current = state.players[state.turn];
  const lw = state.lastWord;
  const viewer = state.players.find((p) => p.id === playerId);
  const winner = state.players.find((p) => p.id === state.winner);
  return {
    status: state.status,
    category: state.category,
    timer: state.timer,
    letter: state.letter,
    players: state.players,
    turn: current ? current.id : null,
    turnName: current ? current.name : null,
    seq: state.seq,
    deadline: state.deadline,
    words: state.words,
    last: state.last,
    challenge: lw && viewer && viewer.lives > 0 && lw.by !== playerId && state.status === 'playing'
      ? { word: lw.word, key: lw.key, name: state.players.find((p) => p.id === lw.by)?.name || 'Someone' }
      : null,
    winner: winner ? winner.name : null,
  };
}

// Someone who leaves loses their place. If it was their turn, the next player starts with a fresh clock.
// A word of theirs can no longer be challenged. If one player is left, they win.
export function leaveGame(state, id, now) {
  const index = state.players.findIndex((p) => p.id === id);
  if (index === -1) return { state };
  const players = state.players.filter((p) => p.id !== id);
  let next = { ...state, players, lastWord: state.lastWord?.by === id ? null : state.lastWord };
  if (state.status !== 'playing') return { state: next };
  if (alive(next).length <= 1) return { state: finish(next) };
  if (index === state.turn) {
    // nextAlive counts from the seat before the leaver's, so the player after them goes next.
    return { state: turnAt(next, nextAlive(players, (index - 1 + players.length) % players.length), now) };
  }
  return { state: { ...next, turn: index < state.turn ? state.turn - 1 : state.turn } };
}

export const room = makeRoom({
  min: MIN_PLAYERS,
  max: MAX_PLAYERS,
  defaults: { category: CATEGORIES[0], timer: ROOM_DEFAULT_TIMER },
  settings,
  settingsMidGame: true, // the Host menu's Settings: the game in progress keeps its clock; the next game uses the new settings
  start: startGame,
  act(state, action, ctx) {
    const r = act(state, action, ctx);
    if (r.state && r.state.status === 'over' && state.status === 'playing' && r.state.winner) return { state: r.state, points: { [r.state.winner]: 1 } };
    return r;
  },
  view: (state, playerId) => viewGame(state, playerId),
  isOver: (state) => state.status === 'over',
  roundWord: 'game',
  // A leave that leaves one player wins them the game, and the point, as if they had outlasted everyone.
  leave(state, id, { now }) {
    const r = leaveGame(state, id, now);
    if (r.state.status === 'over' && state.status === 'playing' && r.state.winner) return { state: r.state, points: { [r.state.winner]: 1 } };
    return r;
  },
});
