// Clue Board rules engine. Pure: no DOM, no network, no clock. The Worker's room and the one-phone mode both run it.
// A "unit" is whatever scores: a player, or a team in team mode. The engine never knows which.
// play(state, action) -> { state } | { error }. State is plain JSON and is never mutated.

export const COLS = 6;
export const ROWS = 5;
export const ROUND_VALUES = [[200, 400, 600, 800, 1000], [400, 800, 1200, 1600, 2000]];
export const MIN_WAGER = 5;
export const MAX_UNITS = 10;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clone = (o) => JSON.parse(JSON.stringify(o));
const unitOf = (s, id) => s.units.find((u) => u.id === id);
const fail = (error) => ({ error });
const isInt = (n) => Number.isInteger(n);

// boards: one array of 6 categories per round; each category { name, clues: [{ q, a } x5] }. final: { category, q, a }.
export function createGame({ units, boards, final, seed = 1, startUnit = 0 }) {
  if (!Array.isArray(units) || units.length < 1 || units.length > MAX_UNITS) throw new Error('units out of range');
  if (!boards.length || boards.length > 2) throw new Error('one or two rounds');
  const rng = mulberry32(seed);
  const built = boards.map((cats, r) => {
    if (cats.length !== COLS) throw new Error(`round ${r + 1} needs ${COLS} categories`);
    const cols = cats.map((c) => {
      if (c.clues.length !== ROWS) throw new Error(`${c.name} needs ${ROWS} clues`);
      return { name: c.name, cells: c.clues.map((cl, i) => ({ q: cl.q, a: cl.a, value: ROUND_VALUES[r][i], used: false, dd: false })) };
    });
    // Wager clues sit in rows 2 to 5 (never the top row), in different columns: one in round 1, two in round 2.
    const want = r === 0 ? 1 : 2;
    const colsLeft = [...Array(COLS).keys()];
    for (let k = 0; k < want; k++) {
      const col = colsLeft.splice(Math.floor(rng() * colsLeft.length), 1)[0];
      cols[col].cells[1 + Math.floor(rng() * (ROWS - 1))].dd = true;
    }
    return cols;
  });
  return {
    v: 1, phase: 'board', round: 0, rounds: boards.length,
    units: units.map((u) => ({ id: u.id, name: u.name, score: 0 })),
    control: units[Math.min(Math.max(0, startUnit), units.length - 1)].id,
    boards: built, finalClue: { category: final.category, q: final.q, a: final.a },
    cur: null, fin: null, prev: null,
  };
}

const roundMax = (s) => ROUND_VALUES[s.round][ROWS - 1];
export const wagerRange = (s, unitId) => {
  const score = unitOf(s, unitId).score;
  return { min: MIN_WAGER, max: Math.max(score, roundMax(s)) };
};

function lowestUnit(s) {
  return s.units.reduce((lo, u) => (u.score < lo.score ? u : lo), s.units[0]).id;
}

function reveal(s) {
  const c = s.boards[s.round][s.cur.col].cells[s.cur.row];
  c.used = true;
  s.cur.open = false; s.cur.buzzed = null; s.cur.revealed = true;
  s.phase = 'reveal';
}

function boardDone(s) {
  return s.boards[s.round].every((col) => col.cells.every((c) => c.used));
}

function startFinal(s) {
  const eligible = s.units.filter((u) => u.score > 0).map((u) => u.id);
  s.fin = { eligible, wagers: {}, order: [...eligible].sort((x, y) => unitOf(s, x).score - unitOf(s, y).score), idx: 0, results: [] };
  s.cur = null;
  s.phase = eligible.length ? 'final-wager' : 'over';
}

// The highest score wins, and a tie is a shared win. If nobody ends above $0, nobody wins (as on the show).
export function winners(s) {
  const top = Math.max(...s.units.map((u) => u.score));
  if (top <= 0) return [];
  return s.units.filter((u) => u.score === top).map((u) => u.id);
}

export function play(state, action) {
  const s = clone(state);
  const a = action || {};
  s.prev = null; // only one step of undo, so the saved game stays small
  const done = () => { s.prev = (({ prev, ...rest }) => rest)(state); return { state: s }; };

  switch (a.type) {
    case 'PICK': {
      if (s.phase !== 'board') return fail('Pick a clue from the board.');
      const cell = s.boards[s.round][a.col]?.cells[a.row];
      if (!cell) return fail('There is no such clue.');
      if (cell.used) return fail('That clue was already played. Pick another one.');
      s.cur = { col: a.col, row: a.row, value: cell.value, dd: cell.dd, wager: null, open: false, buzzed: null, locked: [], revealed: false, history: [] };
      if (cell.dd) s.phase = 'dd-wager'; else s.phase = 'clue';
      return done();
    }
    case 'DD_WAGER': {
      if (s.phase !== 'dd-wager') return fail('No wager is due.');
      const { min, max } = wagerRange(s, s.control);
      if (!isInt(a.wager) || a.wager < min || a.wager > max) return fail(`Pick a whole-dollar wager from $${min.toLocaleString('en-US')} to $${max.toLocaleString('en-US')}.`);
      s.cur.wager = a.wager; s.cur.value = a.wager; s.cur.buzzed = s.control;
      s.phase = 'clue';
      return done();
    }
    case 'OPEN': {
      if (s.phase !== 'clue' || s.cur.dd) return fail('Nothing to open.');
      if (s.cur.open || s.cur.buzzed) return fail('Buzzers are already open.');
      s.cur.open = true;
      return done();
    }
    case 'BUZZ': {
      if (s.phase !== 'clue' || s.cur.dd) return fail('Buzzers are closed.');
      if (!s.cur.open) return fail('Buzzers are closed. Wait for the Host to open them.');
      const u = unitOf(s, a.unit);
      if (!u) return fail('Unknown player.');
      if (s.cur.locked.includes(u.id)) return fail('You already missed this one.');
      s.cur.buzzed = u.id; s.cur.open = false; // first buzz wins; the lock is the state change itself
      return done();
    }
    case 'JUDGE': {
      if (s.phase !== 'clue' || !s.cur.buzzed) return fail('Nobody is answering.');
      if (typeof a.correct !== 'boolean') return fail('Right or wrong?');
      const u = unitOf(s, s.cur.buzzed);
      const delta = a.correct ? s.cur.value : -s.cur.value;
      u.score += delta;
      s.cur.history.push({ unit: u.id, correct: a.correct, delta });
      if (a.correct) { s.control = u.id; reveal(s); return done(); }
      if (s.cur.dd) { reveal(s); return done(); }
      s.cur.locked.push(u.id); s.cur.buzzed = null;
      // a miss reopens for everyone else; `out` lists units nobody can buzz for (in a room, a player who became Host)
      const out = Array.isArray(a.out) ? a.out : [];
      if (s.units.every((x) => s.cur.locked.includes(x.id) || out.includes(x.id))) reveal(s); else s.cur.open = true;
      return done();
    }
    case 'REVEAL': {
      if (s.phase !== 'clue' || s.cur.dd) return fail('Judge the answer first.');
      if (s.cur.buzzed) return fail('Judge the answer first.');
      reveal(s);
      return done();
    }
    case 'NEXT': {
      if (s.phase !== 'reveal') return fail('Nothing to move past.');
      s.cur = null;
      if (!boardDone(s)) { s.phase = 'board'; return done(); }
      if (s.round + 1 < s.rounds) { s.round += 1; s.control = lowestUnit(s); s.phase = 'board'; return done(); }
      startFinal(s);
      return done();
    }
    case 'FINAL_WAGER': {
      // override: the Host sets or changes a player's wager (a typo, a player who can't reach their phone). It may replace
      // a locked wager until judging starts, and it is never secret: every screen is told who was changed and to what.
      const override = a.override === true;
      if (s.phase !== 'final-wager' && !(override && s.phase === 'final-clue')) return fail('No wager is due.');
      if (!s.fin.eligible.includes(a.unit)) return fail('That player is not in the final.');
      if (a.unit in s.fin.wagers && !override) return fail('That wager is locked in.');
      const score = unitOf(s, a.unit).score;
      if (!isInt(a.wager) || a.wager < 0 || a.wager > score) return fail(`Pick a whole-dollar wager from $0 to $${score.toLocaleString('en-US')}.`);
      s.fin.wagers[a.unit] = a.wager;
      if (override) s.fin.overrides = [...(s.fin.overrides || []).filter((o) => o.unit !== a.unit), { unit: a.unit, wager: a.wager }];
      if (s.phase === 'final-wager' && s.fin.eligible.every((id) => id in s.fin.wagers)) s.phase = 'final-clue';
      return done();
    }
    case 'FINAL_FORCE': { // the host moves on without a late wager: it counts as 0
      if (s.phase !== 'final-wager') return fail('No wager is due.');
      for (const id of s.fin.eligible) if (!(id in s.fin.wagers)) s.fin.wagers[id] = 0;
      s.phase = 'final-clue';
      return done();
    }
    case 'FINAL_JUDGING': {
      if (s.phase !== 'final-clue') return fail('Not ready to judge.');
      s.phase = 'final-judge';
      return done();
    }
    case 'FINAL_JUDGE': {
      if (s.phase !== 'final-judge') return fail('Not judging yet.');
      if (typeof a.correct !== 'boolean') return fail('Right or wrong?');
      const id = s.fin.order[s.fin.idx];
      const wager = s.fin.wagers[id];
      unitOf(s, id).score += a.correct ? wager : -wager;
      s.fin.results.push({ unit: id, correct: a.correct, wager });
      s.fin.idx += 1;
      if (s.fin.idx >= s.fin.order.length) s.phase = 'over';
      return done();
    }
    case 'ADJUST': { // the host fixes a score after a dispute
      const u = unitOf(s, a.unit);
      if (!u || !isInt(a.delta) || a.delta === 0 || Math.abs(a.delta) > 100000) return fail('Type a score change other than 0, no more than 100,000 either way.');
      u.score += a.delta;
      return done();
    }
    case 'END': {
      if (s.phase === 'over') return fail('The game is over.');
      s.phase = 'over'; s.cur = null;
      return done();
    }
    case 'UNDO': {
      if (!state.prev) return fail('Nothing to undo.');
      return { state: { ...clone(state.prev), prev: null } };
    }
    default:
      return fail('Unknown move.');
  }
}

// What each kind of screen may see. 'host' and 'local' (one phone) see the current answer; 'player' and 'screen' only after the
// reveal. Nobody sees the answer or the question of a clue that has not been picked, or the Wager clue's question before the wager,
// or another unit's secret final wager before it is judged.
export function viewOf(state, role = 'player', unitId = null) {
  const host = role === 'host' || role === 'local';
  const s = state;
  const v = {
    phase: s.phase, round: s.round, rounds: s.rounds, control: s.control,
    units: s.units.map((u) => ({ id: u.id, name: u.name, score: u.score })),
    board: s.boards[Math.min(s.round, s.boards.length - 1)].map((col) => ({ name: col.name, cells: col.cells.map((c) => ({ value: c.value, used: c.used })) })),
    cur: null, final: null, winners: s.phase === 'over' ? winners(s) : null, canUndo: host && !!s.prev,
  };
  if (s.cur) {
    const c = s.cur;
    const showQ = !(c.dd && c.wager === null);
    const cell = s.boards[s.round][c.col].cells[c.row];
    v.cur = {
      col: c.col, row: c.row, category: s.boards[s.round][c.col].name, value: c.value, dd: c.dd, wager: c.wager,
      open: c.open, buzzed: c.buzzed, locked: [...c.locked], revealed: c.revealed, history: c.history.map((h) => ({ ...h })),
      q: showQ ? cell.q : null,
      a: (host && showQ) || c.revealed ? cell.a : null,
    };
    if (c.dd && c.wager === null) v.cur.range = wagerRange(s, s.control);
  }
  if (s.fin) {
    const f = s.fin;
    const judging = s.phase === 'final-judge' || s.phase === 'over';
    v.final = {
      eligible: [...f.eligible],
      waiting: s.phase === 'final-wager' ? f.eligible.filter((id) => !(id in f.wagers)) : [],
      mine: unitId && unitId in f.wagers ? f.wagers[unitId] : null,
      category: s.phase === 'final-wager' || s.phase === 'final-clue' || judging ? s.finalClue.category : null,
      q: s.phase === 'final-clue' || judging ? s.finalClue.q : null,
      a: judging || (host && s.phase === 'final-clue') ? s.finalClue.a : null,
      next: s.phase === 'final-judge' ? f.order[f.idx] : null,
      nextWager: s.phase === 'final-judge' ? f.wagers[f.order[f.idx]] : null, // revealed only as that unit is judged
      results: f.results.map((r) => ({ ...r })),
      overrides: (f.overrides || []).map((o) => ({ ...o })), // Host-set wagers are public on every screen
      max: unitId && f.eligible.includes(unitId) ? unitOf(s, unitId).score : null,
    };
  }
  return v;
}
