// Imposter Night engine: pure rules, no DOM and no network. Both the one-phone game and the room reducer run on it.
// Secrecy lives in viewFor(): the secret word and the imposter's name are only ever put in a view that may see them.
import { WORDS, CATEGORIES } from './words.js';
import { BOARD, SHAPES, SIZES } from './shapes.js';

export const MIN_PLAYERS = 4;
export const MAX_PLAYERS = 10;
export const TURN_CHOICES = [1, 2, 3];
export const SECOND_CHOICES = [15, 20, 30, 45];
export const MAX_POINTS = 240;     // points in one stroke
export const GRACE_MS = 2500;      // a stroke that arrives just after the timer still counts
export const TARGET_CHOICES = [3, 5, 7, 10, 15]; // the game ends once someone reaches this many points
export const DEFAULTS = { turns: 2, seconds: 20, category: null, target: 5 };

// The target for a game, from its settings. Games saved before there was a target play to the default.
export const targetOf = (settings) => (TARGET_CHOICES.includes(settings?.target) ? settings.target : DEFAULTS.target);

// Has the game been won? It ends after the round in which anyone reaches the target. The highest score wins, and
// players tied on the highest score share the win.
export function gameResult(scores, ids, target) {
  const top = Math.max(0, ...ids.map((id) => scores[id] || 0));
  if (top < target) return { over: false, winners: [], top };
  return { over: true, winners: ids.filter((id) => (scores[id] || 0) === top), top };
}

const err = (error) => ({ error });
const ok = (state) => ({ state });
const clone = (s) => structuredClone(s);

export function shuffle(list, rng = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// One lap = everyone draws once. Laps are reshuffled, and nobody draws twice in a row across a lap break.
export function turnOrder(ids, turns, rng = Math.random) {
  const out = [];
  for (let lap = 0; lap < turns; lap++) {
    let order = shuffle(ids, rng);
    if (out.length && order.length > 1 && order[0] === out[out.length - 1]) order = [...order.slice(1), order[0]];
    out.push(...order);
  }
  return out;
}

export function createGame({ players, rng = Math.random, settings = {}, now = 0, autoStart = true } = {}) {
  if (!Array.isArray(players) || players.length < MIN_PLAYERS) return err(`You need at least ${MIN_PLAYERS} players.`);
  if (players.length > MAX_PLAYERS) return err(`No more than ${MAX_PLAYERS} players.`);
  if (new Set(players.map((p) => p.id)).size !== players.length) return err('Every player needs their own id.');
  const turns = TURN_CHOICES.includes(settings.turns) ? settings.turns : DEFAULTS.turns;
  const seconds = SECOND_CHOICES.includes(settings.seconds) ? settings.seconds : DEFAULTS.seconds;
  const target = targetOf(settings);
  const category = CATEGORIES.includes(settings.category) ? settings.category : CATEGORIES[Math.floor(rng() * CATEGORIES.length)];
  const list = WORDS[category];
  const ids = players.map((p) => p.id);
  return ok({
    phase: 'reveal', players: players.map((p) => ({ id: p.id, name: p.name })),
    category, word: list[Math.floor(rng() * list.length)], imposter: ids[Math.floor(rng() * ids.length)],
    settings: { turns, seconds, target, autoStart: !!autoStart },
    order: turnOrder(ids, turns, rng), turn: 0, deadline: null, waiting: false,
    marks: [], seen: {}, votes: {}, tally: null, guess: null, result: null, startedAt: now,
  });
}

const current = (s) => (s.phase === 'draw' ? s.order[s.turn] : null);

function startTurn(s, now) {
  if (s.settings.autoStart) { s.deadline = now + s.settings.seconds * 1000; s.waiting = false; }
  else { s.deadline = null; s.waiting = true; }
}
function nextTurn(s, now) {
  s.turn += 1;
  if (s.turn >= s.order.length) { s.phase = 'vote'; s.deadline = null; s.waiting = false; } else startTurn(s, now);
}

// ---- drawing -----------------------------------------------------------------------------------
const inBoard = (n) => Number.isFinite(n) && n >= 0 && n <= BOARD;
export function cleanStroke(points) {
  if (!Array.isArray(points) || points.length < 2) return null;
  const out = [];
  for (const p of points.slice(0, MAX_POINTS)) {
    if (!Array.isArray(p) || !inBoard(p[0]) || !inBoard(p[1])) return null;
    out.push([Math.round(p[0]), Math.round(p[1])]);
  }
  return out;
}

// ---- voting ------------------------------------------------------------------------------------
// The most votes names the suspect. A tie for the most votes names nobody, and an empty table names nobody.
export function tally(votes, ids) {
  const counts = Object.fromEntries(ids.map((id) => [id, 0]));
  for (const t of Object.values(votes)) if (t in counts) counts[t] += 1;
  const max = Math.max(0, ...Object.values(counts));
  const top = max ? ids.filter((id) => counts[id] === max) : [];
  return { counts, top, suspect: top.length === 1 ? top[0] : null, tie: top.length > 1 };
}

const norm = (t) => String(t ?? '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
const dist1 = (a, b) => { // true when a and b differ by at most one edit
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const A = a.slice(i), B = b.slice(i);
  return A.slice(1) === B || A === B.slice(1) || A.slice(1) === B.slice(1);
};
// A guess is right when it matches the word, ignoring case, spaces and punctuation, a plural s, and one typo in a long word.
export function guessMatches(word, guess) {
  const w = norm(word), g = norm(guess);
  if (!g) return false;
  const bare = (t) => (t.length > 3 && t.endsWith('s') ? t.slice(0, -1) : t);
  if (w === g || bare(w) === bare(g)) return true;
  // The typo is measured against the word itself (or a plural guess of it), never against the word with its own
  // last s cut off, which would allow a second change: "Chess" must not accept "chef".
  return w.length >= 5 && (dist1(w, g) || dist1(w, bare(g)));
}

// Why the round ended as it did, for the result screen. A vote nobody cast catches nobody; it is not a wrong vote.
export function outcomeReason(outcome, t) {
  if (outcome === 'caught') return 'The crew caught the imposter, and the guess was wrong.';
  if (outcome === 'guessed') return 'The crew caught the imposter, but the imposter guessed the word.';
  if (t?.tie) return 'The vote was tied, so nobody was caught.';
  if (t && !t.top?.length) return 'Nobody voted, so nobody was caught.';
  return 'The crew voted for the wrong player.';
}

// Points. Crew who named the imposter always get 1. Escape: imposter 3. Right guess: imposter 2. Caught, wrong guess: every crew player 2.
export function pointsFor(s, outcome) {
  const pts = Object.fromEntries(s.players.map((p) => [p.id, 0]));
  for (const [voter, target] of Object.entries(s.votes)) if (target === s.imposter && voter !== s.imposter) pts[voter] += 1;
  if (outcome === 'escaped') pts[s.imposter] += 3;
  else if (outcome === 'guessed') pts[s.imposter] += 2;
  else for (const p of s.players) if (p.id !== s.imposter) pts[p.id] += 2;
  return pts;
}

function finish(s, outcome) {
  s.phase = 'result'; s.deadline = null; s.waiting = false;
  s.result = { outcome, winner: outcome === 'caught' ? 'crew' : 'imposter', points: pointsFor(s, outcome) };
}
function closeVote(s) {
  s.tally = tally(s.votes, s.players.map((p) => p.id));
  if (s.tally.suspect === s.imposter) { s.phase = 'guess'; } else finish(s, 'escaped');
}

// ---- the one entry point -----------------------------------------------------------------------
// act(state, action, now) -> { state } | { error }. The input state is never changed.
// Actions: ready, begin, stroke, shape, timeout, vote, guess, force. `by` is the acting player's id.
export function act(state, action, now = Date.now()) {
  const s = clone(state);
  const by = action.by;
  const isPlayer = s.players.some((p) => p.id === by);
  const t = action.type;

  if (t === 'force') { // the Host moves a stuck table along: a phone that left, or someone who walked away
    if (s.phase === 'reveal') { for (const p of s.players) s.seen[p.id] = true; s.phase = 'draw'; s.turn = 0; startTurn(s, now); return ok(s); }
    if (s.phase === 'vote') { closeVote(s); return ok(s); }
    if (s.phase === 'guess') { s.guess = { text: '', correct: false }; finish(s, 'caught'); return ok(s); }
    return err('Nothing is stuck.');
  }
  if (!isPlayer) return err('That player is not in this game.');

  switch (t) {
    case 'ready': {
      if (s.phase !== 'reveal') return err('Roles are already dealt.');
      s.seen[by] = true;
      if (s.players.every((p) => s.seen[p.id])) { s.phase = 'draw'; s.turn = 0; startTurn(s, now); }
      return ok(s);
    }
    case 'begin': {
      if (s.phase !== 'draw' || !s.waiting) return err('Nothing to start.');
      if (current(s) !== by) return err('It is not your turn.');
      s.deadline = now + s.settings.seconds * 1000; s.waiting = false;
      return ok(s);
    }
    case 'stroke':
    case 'shape':
    case 'timeout': {
      if (s.phase !== 'draw') return err('Drawing is over.');
      if (s.waiting) return err('The turn has not started.');
      if (t === 'timeout') {
        if (now < s.deadline) return err('There is still time.');
        s.marks.push({ n: s.marks.length + 1, by: current(s), kind: 'skip' });
        nextTurn(s, now); return ok(s);
      }
      if (current(s) !== by) return err('It is not your turn.');
      if (now > s.deadline + GRACE_MS) return err('Time ran out.');
      if (t === 'stroke') {
        const points = cleanStroke(action.points);
        if (!points) return err('Draw one line.');
        s.marks.push({ n: s.marks.length + 1, by, kind: 'stroke', points });
      } else {
        const size = SIZES[action.size] ?? SIZES.medium;
        if (!SHAPES.includes(action.shape) || !inBoard(action.x) || !inBoard(action.y)) return err('Pick a sticker and a spot.');
        s.marks.push({ n: s.marks.length + 1, by, kind: 'shape', shape: action.shape, x: Math.round(action.x), y: Math.round(action.y), size });
      }
      nextTurn(s, now);
      return ok(s);
    }
    case 'vote': {
      if (s.phase !== 'vote') return err('It is not time to vote.');
      if (!s.players.some((p) => p.id === action.target)) return err('Pick a player.');
      if (action.target === by) return err('You cannot vote for yourself.');
      if (by in s.votes) return err('You already voted.');
      s.votes[by] = action.target;
      if (s.players.every((p) => p.id in s.votes)) closeVote(s);
      return ok(s);
    }
    case 'guess': {
      if (s.phase !== 'guess') return err('Nobody is guessing.');
      if (by !== s.imposter) return err('Only the imposter guesses.');
      const text = String(action.text ?? '').trim().slice(0, 40);
      const correct = guessMatches(s.word, text);
      s.guess = { text, correct };
      finish(s, correct ? 'guessed' : 'caught');
      return ok(s);
    }
    default: return err('Unknown move.');
  }
}

// ---- what a viewer may see --------------------------------------------------------------------
// viewer: a player id, or null for a spectator (the shared phone between turns, a TV). The word and the imposter's name
// appear only to the crew (word), or to everybody once the result is in. The imposter's view has no word key at all.
export function viewFor(s, viewer) {
  const me = s.players.find((p) => p.id === viewer) || null;
  const done = s.phase === 'result';
  const isImposter = !!me && me.id === s.imposter;
  const v = {
    phase: s.phase, category: s.category, players: s.players, settings: s.settings, marks: s.marks,
    turn: s.turn, turns: s.order.length, current: current(s), deadline: s.deadline, waiting: s.waiting,
    you: me ? me.id : null, role: me ? (isImposter ? 'imposter' : 'crew') : null,
    seen: Object.keys(s.seen), voted: Object.keys(s.votes),
    myVote: me ? s.votes[me.id] ?? null : null,
  };
  if (me && !isImposter) v.word = s.word;
  if (['guess', 'result'].includes(s.phase)) { v.tally = s.tally; v.votes = s.votes; v.suspect = s.tally?.suspect ?? null; }
  if (done) { v.word = s.word; v.imposter = s.imposter; v.guess = s.guess; v.result = s.result; }
  return v;
}

// ---- words for people who cannot see the board ------------------------------------------------
const region = (x, y) => {
  const c = x < 334 ? 'left' : x < 667 ? 'middle' : 'right', r = y < 334 ? 'top' : y < 667 ? 'middle' : 'bottom';
  return r === 'middle' && c === 'middle' ? 'the center' : r === 'middle' ? `the middle ${c}` : c === 'middle' ? `the ${r} middle` : `the ${r} ${c}`;
};
const a = (w) => (/^[aeiou]/.test(w) ? 'an' : 'a');
export function describeMark(m) {
  if (m.kind === 'skip') return 'ran out of time and added nothing';
  if (m.kind === 'shape') { const sz = m.size <= SIZES.small ? 'small' : m.size >= SIZES.large ? 'large' : 'medium'; return `placed ${a(sz)} ${sz} ${m.shape} sticker near ${region(m.x, m.y)}`; }
  const xs = m.points.map((p) => p[0]), ys = m.points.map((p) => p[1]);
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const from = region(...m.points[0]), to = region(...m.points[m.points.length - 1]);
  if (span < 150) return `drew a short squiggle near ${from}`;
  return from === to ? `drew a loop around ${from}` : `drew a line from ${from} to ${to}`;
}
