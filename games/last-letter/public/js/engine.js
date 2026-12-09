// Pure game logic for Last Letter. No DOM, no timers, no storage.
// Every function returns a new state object; nothing is changed in place.
// The rules these functions follow are written in RULES.md.

export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const CATEGORIES = ['Anything', 'Animals', 'Food', 'Places', 'Names', 'Movies and shows'];
export const TIMER_CHOICES = [5, 10, 15, 20];
export const DEFAULT_TIMER = 10;
export const LIVES = 3;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 8;
export const NAME_MAX = 16;
export const CHAIN_LENGTH = 8;
export const LOSS_REASONS = ['timeout', 'not-a-word', 'already-said'];

// Letters that rarely start a word, so a turn does not open on a dead letter.
const NO_START_LETTERS = 'QXZ';
const START_LETTERS = LETTERS.split('').filter((l) => !NO_START_LETTERS.includes(l));

export const isLetter = (x) => typeof x === 'string' && x.length === 1 && LETTERS.includes(x);

// Trims, collapses spaces, and checks the count, length and uniqueness of names.
// Returns { names } when valid, or { error } with a plain sentence.
export function cleanNames(list) {
  const names = (Array.isArray(list) ? list : [])
    .map((n) => String(n ?? '').replace(/\s+/g, ' ').trim())
    .filter((n) => n.length > 0);
  if (names.length < MIN_PLAYERS) return { error: `Add at least ${MIN_PLAYERS} players.` };
  if (names.length > MAX_PLAYERS) return { error: `Up to ${MAX_PLAYERS} players can play.` };
  if (names.some((n) => n.length > NAME_MAX)) return { error: `Names can be ${NAME_MAX} letters or fewer.` };
  const seen = new Set();
  for (const n of names) {
    const key = n.toLowerCase();
    if (seen.has(key)) return { error: 'Two players share a name. Change one of them.' };
    seen.add(key);
  }
  return { names };
}

export function normaliseTimer(value) {
  const n = Number(value);
  return TIMER_CHOICES.includes(n) ? n : DEFAULT_TIMER;
}

export function normaliseCategory(value) {
  return CATEGORIES.includes(value) ? value : CATEGORIES[0];
}

// `random` is injectable so tests can pin the starting letter.
export function newGame({ names, category, timer, startLetter, random = Math.random } = {}) {
  const cleaned = cleanNames(names);
  if (cleaned.error) throw new Error(cleaned.error);
  const letter = startLetter === undefined
    ? START_LETTERS[Math.floor(random() * START_LETTERS.length) % START_LETTERS.length]
    : requireLetter(startLetter);
  return {
    players: cleaned.names.map((name) => ({ name, lives: LIVES })),
    turn: 0,
    letter,
    category: normaliseCategory(category),
    timer: normaliseTimer(timer),
    chain: [letter],
    status: 'playing',
    winner: null,
    last: null,
  };
}

// Same players, category and timer, with fresh lives and a new starting letter.
export function playAgain(state, random = Math.random) {
  return newGame({
    names: state.players.map((p) => p.name),
    category: state.category,
    timer: state.timer,
    random,
  });
}

export const currentPlayer = (state) => state.players[state.turn];

export const alivePlayers = (state) => state.players.filter((p) => p.lives > 0);

// The next player after `from` who still has lives. Wraps round the table.
// Returns -1 when nobody has lives left.
export function nextAlive(players, from) {
  const n = players.length;
  for (let step = 1; step <= n; step++) {
    const idx = (from + step) % n;
    if (players[idx].lives > 0) return idx;
  }
  return -1;
}

function requireLetter(x) {
  const up = String(x ?? '').toUpperCase();
  if (!isLetter(up)) throw new TypeError(`Not a letter: ${x}`);
  return up;
}

// The referee tapped the last letter of an accepted word. The next letter becomes that
// letter, and the turn passes to the next player who still has lives.
export function acceptWord(state, lastLetter) {
  if (state.status !== 'playing') return state;
  const letter = requireLetter(lastLetter);
  const from = state.turn;
  return {
    ...state,
    letter,
    chain: [...state.chain, letter].slice(-CHAIN_LENGTH),
    turn: nextAlive(state.players, from),
    last: { type: 'accepted', player: state.players[from].name, letter, eliminated: false },
  };
}

// The current player loses a life. The letter does not change; the turn passes on.
// When one player or none is left, the game is over and that player is the winner.
export function loseLife(state, reason) {
  if (state.status !== 'playing') return state;
  if (!LOSS_REASONS.includes(reason)) throw new TypeError(`Unknown reason: ${reason}`);
  const from = state.turn;
  const players = state.players.map((p, i) =>
    i === from ? { ...p, lives: Math.max(0, p.lives - 1) } : p);
  const eliminated = players[from].lives === 0;
  const last = { type: reason, player: players[from].name, eliminated };
  const alive = players.map((p, i) => (p.lives > 0 ? i : -1)).filter((i) => i >= 0);

  if (alive.length <= 1) {
    return {
      ...state,
      players,
      status: 'over',
      winner: alive.length === 1 ? alive[0] : null,
      last,
    };
  }
  return { ...state, players, turn: nextAlive(players, from), last };
}

export const winnerName = (state) =>
  state.winner === null || state.winner === undefined ? null : state.players[state.winner].name;

// What the driver hears at the start of a turn, e.g. "Priya. Letter M. Animals."
export function speechLine(state) {
  return `${currentPlayer(state).name}. Letter ${state.letter}. ${state.category}.`;
}

// Milliseconds left in a turn. Never negative.
export function turnTimeLeft(seconds, elapsedMs) {
  return Math.max(0, seconds * 1000 - Math.max(0, elapsedMs));
}
