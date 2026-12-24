// Top Rung rules engine. Pure: no DOM, no network, no clock. The Worker's room and the one-phone mode both run it.
// A "unit" is whatever scores: a player, or a team in team mode. The engine never knows which.
// play(state, action) -> { state } | { error }. State is plain JSON and is never mutated.
//
// The game: six ladders (categories) of five rungs. On your turn you climb one ladder, question by question. Each right
// answer goes in your pot; bank it, or climb on and risk it. A miss drops the pot, and anyone else may buzz to take it.

export const COLS = 6;
export const ROWS = 5;
export const ROUND_VALUES = [[1, 2, 3, 4, 5], [2, 4, 6, 8, 10]];
export const MAX_UNITS = 10;
export const VERSION = 2; // bumped when saved games changed shape; an older one is dropped, not misread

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

// boards: one array of 6 categories per round; each category { name, clues: [{ q, a } x5] }. final: { category, q, a },
// asked only to break a tie.
export function createGame({ units, boards, final, startUnit = 0 }) {
  if (!Array.isArray(units) || units.length < 1 || units.length > MAX_UNITS) throw new Error('units out of range');
  if (!boards.length || boards.length > 2) throw new Error('one or two rounds');
  const built = boards.map((cats, r) => {
    if (cats.length !== COLS) throw new Error(`round ${r + 1} needs ${COLS} categories`);
    return cats.map((c) => {
      if (c.clues.length !== ROWS) throw new Error(`${c.name} needs ${ROWS} questions`);
      return { name: c.name, cells: c.clues.map((cl, i) => ({ q: cl.q, a: cl.a, value: ROUND_VALUES[r][i], used: false })) };
    });
  });
  return {
    v: VERSION, phase: 'board', round: 0, rounds: boards.length,
    units: units.map((u) => ({ id: u.id, name: u.name, score: 0 })),
    control: units[Math.min(Math.max(0, startUnit), units.length - 1)].id,
    boards: built, finalClue: { category: final.category, q: final.q, a: final.a },
    cur: null, prev: null,
  };
}

// The next rung still to be played on a ladder, or -1 when the ladder is finished.
export const nextRung = (col) => col.cells.findIndex((c) => !c.used);
const boardDone = (s) => s.boards[s.round].every((col) => nextRung(col) < 0);
const cellOf = (s) => s.boards[s.round][s.cur.col].cells[s.cur.row];

function lowestUnit(s) {
  return s.units.reduce((lo, u) => (u.score < lo.score ? u : lo), s.units[0]).id;
}

// The highest score wins; a tie still standing is shared. If nobody scored, nobody wins.
export function winners(s) {
  const top = Math.max(...s.units.map((u) => u.score));
  if (top <= 0) return [];
  return s.units.filter((u) => u.score === top).map((u) => u.id);
}

function finish(s) {
  const tied = winners(s);
  if (tied.length > 1) {
    s.phase = 'tie';
    s.cur = { tied, open: false, buzzed: null, locked: [], revealed: false, last: null };
  } else { s.phase = 'over'; s.cur = null; }
}

// Put the climber on the next rung of a ladder.
function climb(s, col, pot) {
  const row = nextRung(s.boards[s.round][col]);
  s.cur = { col, row, value: s.boards[s.round][col].cells[row].value, pot, open: false, buzzed: null, locked: [], revealed: false, last: null };
  s.phase = 'clue';
}

// The question is finished with: show the answer and what happened, then wait for NEXT.
function close(s, last) {
  cellOf(s).used = true;
  Object.assign(s.cur, { open: false, buzzed: null, revealed: true, last });
  s.phase = 'reveal';
}

export function play(state, action) {
  const s = clone(state);
  const a = action || {};
  s.prev = null; // only one step of undo, so the saved game stays small
  const done = () => { s.prev = (({ prev, ...rest }) => rest)(state); return { state: s }; };

  switch (a.type) {
    case 'PICK': {
      if (s.phase !== 'board') return fail('Pick a ladder from the board.');
      const col = s.boards[s.round][a.col];
      if (!col) return fail('There is no such ladder.');
      if (nextRung(col) < 0) return fail('That ladder is finished. Pick another one.');
      climb(s, a.col, 0);
      return done();
    }
    case 'OPEN': { // only the tie-break waits for the Host to open the buzzers
      if (s.phase !== 'tie' || s.cur.open || s.cur.buzzed) return fail('Nothing to open.');
      s.cur.open = true;
      return done();
    }
    case 'BUZZ': {
      if ((s.phase !== 'steal' && s.phase !== 'tie') || !s.cur.open) return fail('Buzzers are closed.');
      const u = unitOf(s, a.unit);
      if (!u) return fail('Unknown player.');
      if (s.phase === 'steal' && u.id === s.control) return fail('You already missed this one.');
      if (s.phase === 'tie' && !s.cur.tied.includes(u.id)) return fail('Only the players who are tied can buzz.');
      if (s.cur.locked.includes(u.id)) return fail('You already missed this one.');
      s.cur.buzzed = u.id; s.cur.open = false; // first buzz wins; the lock is the state change itself
      return done();
    }
    case 'JUDGE': {
      if (typeof a.correct !== 'boolean') return fail('Right or wrong?');
      // a miss reopens for everyone else; `out` lists units nobody can buzz for (in a room, a player who became Host)
      const out = Array.isArray(a.out) ? a.out : [];
      const spent = (ids) => ids.every((id) => s.cur.locked.includes(id) || out.includes(id));
      if (s.phase === 'clue') {
        if (a.correct) {
          const c = cellOf(s);
          s.cur.pot += s.cur.value; c.used = true; s.cur.revealed = true;
          const top = s.cur.row === ROWS - 1;
          if (top || nextRung(s.boards[s.round][s.cur.col]) < 0) {
            const points = top ? s.cur.pot * 2 : s.cur.pot;
            unitOf(s, s.control).score += points;
            close(s, { unit: s.control, how: top ? 'top' : 'banked', points });
          } else { s.phase = 'choice'; s.cur.last = { unit: s.control, how: 'right', points: s.cur.value }; }
          return done();
        }
        s.cur.last = { unit: s.control, how: 'missed', points: s.cur.pot };
        const others = s.units.map((u) => u.id).filter((id) => id !== s.control);
        if (spent(others)) close(s, s.cur.last);
        else { s.phase = 'steal'; s.cur.open = true; }
        return done();
      }
      if ((s.phase !== 'steal' && s.phase !== 'tie') || !s.cur.buzzed) return fail('Nobody is answering.');
      const u = unitOf(s, s.cur.buzzed);
      if (a.correct) {
        const points = s.phase === 'tie' ? 1 : s.cur.pot + s.cur.value;
        u.score += points;
        if (s.phase === 'tie') { s.phase = 'over'; s.cur = null; } else close(s, { unit: u.id, how: 'stolen', points });
        return done();
      }
      s.cur.locked.push(u.id); s.cur.buzzed = null;
      if (s.phase === 'tie') {
        if (spent(s.cur.tied)) { s.phase = 'over'; s.cur = null; } else s.cur.open = true;
      } else if (spent(s.units.map((x) => x.id).filter((id) => id !== s.control))) close(s, s.cur.last);
      else s.cur.open = true;
      return done();
    }
    case 'REVEAL': {
      if ((s.phase !== 'steal' && s.phase !== 'tie') || s.cur.buzzed) return fail('Judge the answer first.');
      if (s.phase === 'tie') { s.phase = 'over'; s.cur = null; } else close(s, s.cur.last);
      return done();
    }
    case 'CLIMB': {
      if (s.phase !== 'choice') return fail('Answer a question first.');
      climb(s, s.cur.col, s.cur.pot);
      return done();
    }
    case 'BANK': {
      if (s.phase !== 'choice') return fail('There is nothing to bank.');
      const points = s.cur.pot;
      unitOf(s, s.control).score += points;
      s.cur.last = { unit: s.control, how: 'banked', points };
      s.phase = 'reveal';
      return done();
    }
    case 'NEXT': {
      if (s.phase !== 'reveal') return fail('Nothing to move past.');
      s.cur = null;
      s.control = s.units[(s.units.findIndex((u) => u.id === s.control) + 1) % s.units.length].id;
      if (!boardDone(s)) { s.phase = 'board'; return done(); }
      if (s.round + 1 < s.rounds) { s.round += 1; s.control = lowestUnit(s); s.phase = 'board'; return done(); }
      finish(s);
      return done();
    }
    case 'ADJUST': { // the host fixes a score after a dispute
      const u = unitOf(s, a.unit);
      if (!u || !isInt(a.delta) || a.delta === 0 || Math.abs(a.delta) > 1000) return fail('Type a score change other than 0, no more than 1,000 either way.');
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

// What each kind of screen may see. 'host' and 'local' (one phone) see the current answer; 'player' and 'screen' only after
// it is revealed. Nobody sees the question or answer of a rung that nobody has climbed to.
export function viewOf(state, role = 'player') {
  const host = role === 'host' || role === 'local';
  const s = state;
  const v = {
    phase: s.phase, round: s.round, rounds: s.rounds, control: s.control,
    units: s.units.map((u) => ({ id: u.id, name: u.name, score: u.score })),
    board: s.boards[s.round].map((col) => ({ name: col.name, cells: col.cells.map((c) => ({ value: c.value, used: c.used })) })),
    cur: null, winners: s.phase === 'over' ? winners(s) : null, canUndo: host && !!s.prev,
  };
  if (s.cur) {
    const c = s.cur;
    const tie = s.phase === 'tie';
    const source = tie ? s.finalClue : cellOf(s);
    v.cur = {
      category: tie ? s.finalClue.category : s.boards[s.round][c.col].name,
      col: tie ? null : c.col, row: tie ? null : c.row, value: tie ? null : c.value, pot: tie ? 0 : c.pot,
      tied: tie ? [...c.tied] : null, open: c.open, buzzed: c.buzzed, locked: [...c.locked], revealed: c.revealed,
      last: c.last ? { ...c.last } : null,
      // a tie-break question stays hidden from players until the Host has read it and opened the buzzers
      q: !tie || host || c.open || c.buzzed || c.locked.length ? source.q : null,
      a: host || c.revealed ? source.a : null,
    };
  }
  return v;
}
