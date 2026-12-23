// The Odd Card: pure game logic, no DOM. createGame(settings) / apply(state, action) -> new state.
import { ALL_WORDS, WORDS, GRID_SIZE, ANGLES } from './words.js';

export const MIN_PLAYERS = 4;
export const MAX_PLAYERS = 12;
export const MIN_TARGET = 4;
export const MAX_TARGET = 10;
export const DEFAULT_TARGET = 6;
// What a round pays: an Odd Card that stays hidden, a caught one that still names the word, and each Word Holder when it can't.
export const HIDDEN_POINTS = 3;
export const STEAL_POINTS = 2;
export const CATCH_POINTS = 2;
export const MAX_UNDO = 120;

export const MODES = ['classic', 'grid'];
// 'grid' is shown as "Six to pick"; the stored value is unchanged so saved games and presets still load.
export const modeName = mode => (mode === 'grid' ? 'Six to pick' : 'Classic');
// Clue laps: how many times the clue round goes round the table. There is no practical maximum (Nishant, 2026-12-10);
// MAX_LAPS only stops a broken or hostile number from building a huge turn list. Games saved before this setting had two.
export const MIN_LAPS = 1;
export const MAX_LAPS = 99;
export const DEFAULT_LAPS = 2;
export const validLaps = n => Number.isInteger(n) && n >= MIN_LAPS && n <= MAX_LAPS;
// 'full' is the whole game. 'deal' only deals (word, Odd Card, grid) and hands over to the table: no clues, vote or score.
export const PLAYS = ['full', 'deal'];
// "one lap", "two laps" ... for screens and summaries.
export const lapsLabel = n => ['', 'one lap', 'two laps', 'three laps', 'four laps', 'five laps'][n] ?? `${n} laps`;
export const lapsOf = st => st.laps ?? DEFAULT_LAPS;
export const playOf = st => st.play ?? 'full';
// Laps in this round: the game's setting plus any the Host added with "One more lap". Rounds saved before that read as none.
export const roundLaps = st => lapsOf(st) + (st.round?.extraLaps ?? 0);
export const clueTurns = st => roundLaps(st) * st.names.length;
// The dealer is the player who gave the first clue this round. They break a tied vote.
export const dealerOf = st => st.round.start;
export { GRID_SIZE, ANGLES };
// The angle every clue answers on a lap (0 is the first). It comes from the round's place in the game, never from the word.
export const angleFor = (r, lap) => ANGLES[((r.angle0 ?? r.no) + lap) % ANGLES.length];

export const spyCount = n => (n >= 8 ? 2 : 1);

function shuffle(arr, rnd) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---- rng (state-carried so apply stays reproducible) --------------------
function rngOf(st) {
  return () => {
    st.rng = (st.rng + 0x6d2b79f5) >>> 0;
    let t = st.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- cues ---------------------------------------------------------------
export const dirName = dir => (dir === 1 ? 'clockwise' : 'counter-clockwise');
export const say = text => ({ type: 'say', text });

// Seating. A player's index never changes in a game (scores, roles and votes are keyed by it). The seat order is a
// separate ring, st.seats: player indexes in the order they sit round the table, going clockwise. A game that was never
// reseated has no ring and uses 0..n-1. The ring decides the order of clue turns and of passing the phone.
export const seatsOf = st => st.seats ?? Array.from({ length: st.names.length }, (_, i) => i);
const isRing = (a, n) => Array.isArray(a) && a.length === n && new Set(a).size === n && a.every(i => Number.isInteger(i) && i >= 0 && i < n);

// The player who gives the clue on a turn. Rounds in a game with a seat ring carry r.seq: the player for every turn.
export function clueSeat(r, n, turn) {
  if (r.seq) return r.seq[turn];
  return (((r.start + r.dir * turn) % n) + n) % n;
}
// Every lap goes round the ring from the player who started, in the round's direction.
function buildSeq(ring, start, dir, laps) {
  const n = ring.length, at = ring.indexOf(start);
  return Array.from({ length: laps * n }, (_, t) => ring[(((at + dir * (t % n)) % n) + n) % n]);
}
// Who the phone goes to at position pos of the pass round (seat order, or the order fixed by a reseat mid-pass).
export const passSeat = (st, pos = st.round.pass) => st.round.passSeq ? st.round.passSeq[pos] : seatsOf(st)[pos];

// The lines the host reads out on the current screen, in order.
export function cueFor(state) {
  const r = state.round;
  const nm = i => state.names[i];
  switch (state.phase) {
    case 'pass': return [say(`Pass the phone to ${nm(passSeat(state))}.`)];
    case 'grid': return [say(`The secret word is one of these ${r.grid.length} words.`)];
    case 'clues': {
      const seat = clueSeat(r, state.names.length, r.turn);
      return [say(`${nm(seat)}, your clue.`)];
    }
    case 'table': return [say(r.tableRevealed ? 'Those were the cards. Ready for the next round?' : 'Play it out at the table.')];
    case 'vote': return [say('Count to three, then everyone points at who they think is the Odd Card.')];
    case 'tievote': return [say(`Tie vote. ${nm(r.start)} gave the first clue, so ${nm(r.start)} picks who is accused.`)];
    case 'reveal':
      if (r.accused === null) return [say('No votes. No one is accused. Every Odd Card escapes.')];
      return [say(r.spies.includes(r.accused) ? `${nm(r.accused)} is an Odd Card.` : `${nm(r.accused)} is not an Odd Card.`)];
    case 'guess':
      return [say(r.mode === 'grid' ? `${nm(r.accused)}, tap the secret word. You get one pick.` : `${nm(r.accused)}, you get one guess. What is the secret word?`)];
    case 'flip': {
      const out = [];
      if (r.guessRight === true) out.push(say('The guess was right.'));
      if (r.guessRight === false) out.push(say('The guess was wrong.'));
      return out;
    }
    default: return [];
  }
}

// ---- scoring & win ------------------------------------------------------
// outcome: 'escape' (nobody accused: no votes at all), 'agentAccused', 'spyRight', 'spyWrong'.
// A tied vote is broken by the dealer (see BREAK_TIE), so it scores like any other accusation.
export function scoreRound(n, spies, accused, guessRight) {
  const delta = new Array(n).fill(0);
  let outcome;
  if (accused === null) {
    outcome = 'escape';
    spies.forEach(s => (delta[s] += HIDDEN_POINTS));
  } else if (!spies.includes(accused)) {
    outcome = 'agentAccused';
    spies.forEach(s => (delta[s] += HIDDEN_POINTS));
  } else {
    spies.filter(s => s !== accused).forEach(s => (delta[s] += HIDDEN_POINTS));
    if (guessRight) {
      outcome = 'spyRight';
      delta[accused] += STEAL_POINTS;
    } else {
      outcome = 'spyWrong';
      for (let i = 0; i < n; i++) if (!spies.includes(i)) delta[i] += CATCH_POINTS;
    }
  }
  return { outcome, delta };
}

export const OUTCOME_TEXT = {
  escape: 'Nobody got a vote, so every Odd Card escaped.',
  agentAccused: 'A Word Holder was accused, so the Odd Cards win the round.',
  spyRight: 'The accused Odd Card named the word.',
  spyWrong: 'The accused Odd Card missed, so the Word Holders win the round.',
};

// 'none' | 'win' (one leader) | 'tie' (several leaders on the top score at/over target)
export function checkWin(scores, target) {
  const max = Math.max(...scores);
  if (max < target) return { status: 'none', leaders: [] };
  const leaders = scores.map((s, i) => (s === max ? i : -1)).filter(i => i >= 0);
  return { status: leaders.length === 1 ? 'win' : 'tie', leaders };
}

// ---- state --------------------------------------------------------------
export function validateSettings(s) {
  const names = (s.names || []).map(x => String(x).trim());
  if (names.length < MIN_PLAYERS || names.length > MAX_PLAYERS) throw new Error(`You need ${MIN_PLAYERS} to ${MAX_PLAYERS} players`);
  const target = s.target ?? DEFAULT_TARGET;
  if (!Number.isInteger(target) || target < MIN_TARGET || target > MAX_TARGET) throw new Error(`The target must be ${MIN_TARGET} to ${MAX_TARGET} points`);
  const mode = s.mode ?? 'classic';
  if (!MODES.includes(mode)) throw new Error('Mode must be classic or grid');
  const laps = s.laps ?? DEFAULT_LAPS;
  if (!validLaps(laps)) throw new Error('Clue laps must be a whole number, 1 or more');
  const play = s.play ?? 'full';
  if (!PLAYS.includes(play)) throw new Error('Play must be full or deal');
  if (s.seats !== undefined && !isRing(s.seats, names.length)) throw new Error('Seats must list every player once');
  return { names: names.map((x, i) => x || `Seat ${i + 1}`), target, mode, laps, play, seats: s.seats?.slice() };
}

export function startRound(st) {
  if (st.pend) { // settings picked mid-game (Menu, Settings) apply from this round
    if (st.pend.laps !== undefined) st.laps = st.pend.laps;
    if (st.pend.target !== undefined) st.target = st.pend.target;
    st.pend = null;
  }
  const rnd = rngOf(st);
  const n = st.names.length;
  let pool = ALL_WORDS.filter(w => !st.used.includes(w.word));
  if (!pool.length) { st.used = []; pool = ALL_WORDS; }
  const w = pool[Math.floor(rnd() * pool.length)];
  st.used.push(w.word);
  st.roundNo += 1;
  st.phase = 'deal';
  const spies = shuffle(Array.from({ length: n }, (_, i) => i), rnd).slice(0, spyCount(n)).sort((a, b) => a - b);
  const grid = st.mode === 'grid'
    ? shuffle([w.word, ...shuffle(WORDS[w.category].filter(x => x !== w.word), rnd).slice(0, GRID_SIZE - 1)], rnd)
    : null;
  const at = Math.floor(rnd() * n), dir = rnd() < 0.5 ? 1 : -1;
  const start = seatsOf(st)[at];
  st.round = {
    no: st.roundNo, word: w.word, category: w.category, mode: st.mode, grid, spyCount: spies.length, spies, pass: 0,
    start, dir, turn: 0, ...(st.seats ? { seq: buildSeq(st.seats, start, dir, lapsOf(st)) } : {}),
    tableRevealed: false, accused: undefined, tied: null, guess: null, guessRight: undefined, outcome: null, delta: null,
  };
  st.round.angle0 = st.rng % ANGLES.length;
  return st;
}

export function createGame(settings) {
  const { names, target, mode, laps, play, seats } = validateSettings(settings);
  const st = {
    names, target, mode, laps, play, ...(seats ? { seats } : {}), scores: names.map(() => 0), roundNo: 0, history: [], used: [], tiebreak: null,
    win: { status: 'none', leaders: [] }, phase: 'deal', round: null, undo: [],
    rng: (settings.seed ?? (Date.now() ^ (Math.random() * 2 ** 32))) >>> 0,
  };
  return startRound(st);
}

function finalize(st) {
  const r = st.round;
  const { outcome, delta } = scoreRound(st.names.length, r.spies, r.accused, r.guessRight);
  r.outcome = outcome;
  r.delta = delta;
  st.scores = st.scores.map((s, i) => s + delta[i]);
  st.history.push({
    no: r.no, word: r.word, category: r.category, mode: r.mode, spies: r.spies.map(i => st.names[i]),
    accused: r.accused === null ? null : st.names[r.accused], tied: r.tied ? r.tied.map(i => st.names[i]) : null, outcome, delta, scores: st.scores.slice(),
    tiebreak: st.tiebreak ? st.tiebreak.map(i => st.names[i]) : null,
  });
  st.win = checkWin(st.scores, st.target);
  st.phase = 'flip';
}

function reduce(st, a) {
  const r = st.round;
  const n = st.names.length;
  switch (a.type) {
    case 'NEXT':
      switch (st.phase) {
        case 'deal': st.phase = 'pass'; r.pass = 0; return st;
        case 'pass':
          if (r.pass < n - 1) { r.pass += 1; return st; }
          if (playOf(st) === 'deal') { st.phase = 'table'; return st; } // the grid, if any, shows on the table screen
          st.phase = 'clues'; // the shortlist stays hidden until an Odd Card is caught
          r.turn = 0;
          return st;
        case 'table': // first tap shows the cards, the next one deals the next round; nothing is scored or tracked
          if (!r.tableRevealed) { r.tableRevealed = true; return st; }
          return startRound(st);
        case 'grid': st.phase = 'clues'; r.turn = 0; return st;
        case 'clues':
          if (r.turn >= clueTurns(st) - 1) { st.phase = 'vote'; return st; }
          r.turn += 1;
          return st;
        case 'reveal':
          if (r.accused !== null && r.spies.includes(r.accused)) { st.phase = 'guess'; return st; }
          finalize(st);
          return st;
        case 'flip': st.phase = 'score'; return st;
        case 'score':
          if (st.win.status === 'win') { st.phase = 'over'; return st; }
          st.tiebreak = st.win.status === 'tie' ? st.win.leaders.slice() : null;
          return startRound(st);
        default: return null;
      }
    // The Host adds a lap to this round, at any point in the clues. The new lap goes round the current seat order.
    case 'MORE_LAP': {
      if (st.phase !== 'clues' || roundLaps(st) >= MAX_LAPS) return null;
      if (r.seq) r.seq = [...r.seq, ...buildSeq(seatsOf(st), r.start, r.dir, 1)];
      r.extraLaps = (r.extraLaps ?? 0) + 1;
      return st;
    }
    // The Host ends the clues early and goes straight to the vote.
    case 'TO_VOTE':
      if (st.phase !== 'clues') return null;
      st.phase = 'vote';
      return st;
    // { seat } accuses one player. { tied: [seats] } is a tie for the most votes: the dealer breaks it (BREAK_TIE).
    // { seat: null } means nobody got a vote at all, so nobody is accused.
    case 'VOTE': {
      if (st.phase !== 'vote') return null;
      const ok = i => Number.isInteger(i) && i >= 0 && i < n;
      if (Array.isArray(a.tied)) {
        const tied = [...new Set(a.tied)];
        if (tied.length < 2 || !tied.every(ok)) return null;
        r.tied = tied.sort((x, y) => seatsOf(st).indexOf(x) - seatsOf(st).indexOf(y));
        st.phase = 'tievote';
        return st;
      }
      if (a.seat === null) r.accused = null;
      else if (ok(a.seat)) r.accused = a.seat;
      else return null;
      st.phase = 'reveal';
      return st;
    }
    case 'BREAK_TIE':
      if (st.phase !== 'tievote' || !r.tied?.includes(a.seat)) return null;
      r.accused = a.seat;
      st.phase = 'reveal';
      return st;
    case 'GUESS':
      if (st.phase !== 'guess') return null;
      if (r.mode === 'grid') {
        if (!r.grid.includes(a.word)) return null;
        r.guess = a.word;
        r.guessRight = a.word === r.word;
      } else r.guessRight = !!a.right;
      finalize(st);
      return st;
    default: return null;
  }
}

// ---- reseating ----------------------------------------------------------
// The Host may move people round the table at any time. Rules (tested):
//  - Nobody's index, role, score or vote changes, so nothing secret moves and nothing is lost.
//  - The turn in progress stays with the same player: whoever is giving a clue still is.
//  - Clues already given stand. Players who have not spoken yet this lap speak in the new seat order, going on from the
//    current speaker in the round's direction. Later laps go round the new ring from the player who started.
//  - Passing the phone: players who already looked keep their place; the rest go in the new seat order.
// Works on a clone and keeps its undo list untouched.
function reseatOne(st, ring) {
  const n = st.names.length, old = seatsOf(st);
  st.seats = ring.slice();
  const r = st.round;
  if (!r) return st;
  if (st.phase === 'pass') {
    const seen = old.slice(0, r.pass + 1).map((_, i) => passSeat({ ...st, seats: old }, i));
    r.passSeq = [...seen, ...ring.filter(i => !seen.includes(i))];
  } else if (r.passSeq) {
    r.passSeq = r.passSeq.slice();
  }
  const laps = roundLaps(st);
  if (st.phase === 'clues') {
    const cur = r.turn, lapEnd = (Math.floor(cur / n) + 1) * n - 1;
    const done = Array.from({ length: cur + 1 }, (_, t) => clueSeat(r, n, t));
    const waiting = new Set(Array.from({ length: lapEnd - cur }, (_, k) => clueSeat(r, n, cur + 1 + k)));
    const at = ring.indexOf(done[cur]);
    const rest = Array.from({ length: n - 1 }, (_, k) => ring[(((at + r.dir * (k + 1)) % n) + n) % n]).filter(i => waiting.has(i));
    r.seq = [...done, ...rest, ...buildSeq(ring, r.start, r.dir, laps).slice(lapEnd + 1)];
  } else if (['deal', 'pass', 'grid', 'table'].includes(st.phase)) {
    r.seq = buildSeq(ring, r.start, r.dir, laps); // no clue has been given yet
  }
  return st;
}
function reseat(state, ring) {
  if (!isRing(ring, state.names.length)) return state;
  const { undo, ...rest } = state;
  return { ...reseatOne(structuredClone(rest), ring), undo: undo.map(u => reseatOne(structuredClone(u), ring)) };
}

// Returns a new state (the same object if the action is invalid or there is nothing to undo).
// Settings changed in the middle of a game (laps and target score) wait in `pend` and apply from the next round, so the
// round being played keeps the rules it started with. Not a game step: Undo does not touch it.
function pending(state, a) {
  const pend = { ...(state.pend || {}) };
  if (a.laps !== undefined) { if (!validLaps(a.laps)) return state; pend.laps = a.laps; }
  if (a.target !== undefined) { if (!Number.isInteger(a.target) || a.target < MIN_TARGET || a.target > MAX_TARGET) return state; pend.target = a.target; }
  return { ...state, pend };
}
export const settingsOf = st => ({ laps: st.pend?.laps ?? lapsOf(st), target: st.pend?.target ?? st.target });

export function apply(state, action) {
  if (action.type === 'RESEAT') return reseat(state, action.seats);
  if (action.type === 'SETTINGS') return pending(state, action);
  if (action.type === 'UNDO') {
    if (!state.undo.length) return state;
    const prev = state.undo[state.undo.length - 1];
    return { ...structuredClone(prev), ...(state.pend ? { pend: state.pend } : {}), undo: state.undo.slice(0, -1) };
  }
  const { undo, ...rest } = state;
  const next = reduce(structuredClone(rest), action);
  if (!next) return state;
  next.undo = [...undo, rest].slice(-MAX_UNDO);
  return next;
}

export const canUndo = state => state.undo.length > 0;
export const isSpy = (state, seat) => state.round.spies.includes(seat);
export const roleOf = (state, seat) => (state.round.spies.includes(seat) ? 'spy' : 'agent');
