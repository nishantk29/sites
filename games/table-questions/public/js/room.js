// Table Questions in a room: every phone shows the same card. Anyone at the table can move to the next card,
// pass it, or pick someone; the Host changes the level. Keep stays on each phone. Nobody scores.
// The state is plain data (no functions), because the room server stores it between messages.
import { makeRoom } from '../rooms/core.js';
import { CROWDS, LEVEL_OPTIONS, MAX_PEOPLE, MIN_PEOPLE, cardById, cardsFor, createDeck, drawFromDeck, skipInDeck } from './engine.js';

export const DEFAULTS = { crowd: 'family', level: 'warmup' };

// The engine's decks hold an rng; the stored deck keeps only its order and the card on show.
function withDeck(state, level, rng, change) {
  const ids = cardsFor(state.crowd, level).map((c) => c.id);
  const saved = state.decks[level] || { queue: [], current: null };
  const deck = { ...createDeck(ids, rng), queue: [...saved.queue], current: saved.current };
  if (deck.current === null) drawFromDeck(deck);
  if (change) change(deck);
  return { ...state, decks: { ...state.decks, [level]: { queue: deck.queue, current: deck.current } } };
}

export const cardOf = (state) => state.decks[state.level]?.current ?? null;

export function settings(current, input) {
  const next = { ...current };
  if ('crowd' in input) {
    if (!CROWDS.includes(input.crowd)) return { error: 'Pick family or friends.' };
    next.crowd = input.crowd;
  }
  if ('level' in input) {
    if (!LEVEL_OPTIONS.includes(input.level)) return { error: 'Pick a level.' };
    next.level = input.level;
  }
  return next;
}

export function startGame({ players, settings: s, rng }) {
  const crowd = CROWDS.includes(s.crowd) ? s.crowd : DEFAULTS.crowd;
  const level = LEVEL_OPTIONS.includes(s.level) ? s.level : DEFAULTS.level;
  const state = { crowd, level, decks: {}, players: players.map((p) => ({ id: p.id, name: p.name })), picked: null, turn: 0 };
  return { state: withDeck(state, level, rng) };
}

// Two phones may tap Next on the same card at once. Each tap names the card it saw, so the second one does nothing.
const stale = (state, action) => action.card != null && action.card !== cardOf(state);

export function act(state, action, { rng }) {
  switch (action.type) {
    case 'next':
      if (stale(state, action)) return { state };
      return { state: { ...withDeck(state, state.level, rng, drawFromDeck), picked: null, turn: state.turn + 1 } };
    case 'pass':
      if (stale(state, action)) return { state };
      return { state: { ...withDeck(state, state.level, rng, skipInDeck), picked: null, turn: state.turn + 1 } };
    case 'pick': {
      const p = state.players[Math.floor(rng() * state.players.length)];
      return { state: { ...state, picked: { id: p.id, name: p.name, n: (state.picked?.n || 0) + 1 } } };
    }
    case 'level':
      if (!action.host) return { error: 'Only the Host can change the level.' };
      if (!LEVEL_OPTIONS.includes(action.level)) return { error: 'Pick a level.' };
      if (action.level === state.level) return { state };
      return { state: { ...withDeck({ ...state, level: action.level }, action.level, rng), picked: null, turn: state.turn + 1 } };
    default:
      return { error: 'Unknown move.' };
  }
}

export function viewGame(state) {
  const card = cardById(cardOf(state));
  return {
    crowd: state.crowd,
    level: state.level,
    card: card ? { id: card.id, text: card.text, crowd: card.crowd } : null,
    picked: state.picked,
    turn: state.turn,
    players: state.players,
  };
}

// Someone who joins mid-game sits straight down: there are no turns to wait for.
export function joinGame(state, player) {
  if (state.players.some((p) => p.id === player.id)) return { state };
  return { state: { ...state, players: [...state.players, { id: player.id, name: player.name }] } };
}

export function leaveGame(state, id) {
  const players = state.players.filter((p) => p.id !== id);
  const picked = state.picked?.id === id ? null : state.picked;
  return { state: { ...state, players, picked } };
}

export const room = makeRoom({
  min: MIN_PEOPLE,
  max: MAX_PEOPLE,
  roundWord: 'game',
  defaults: DEFAULTS,
  settings,
  start: startGame,
  act,
  view: (state) => viewGame(state),
  isOver: () => false,
  lateJoin: (state, player) => joinGame(state, player),
  leave: (state, id) => leaveGame(state, id),
});
