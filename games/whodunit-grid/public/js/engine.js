// Whodunit grid engine: seeded generation, solver and clue text. Pure code, no DOM.
// A mansion is a 5x5 plan split into five rooms of five cells. Five suspects each take one cell, with no two
// suspects in the same row or column. Clues are true of the hidden answer; the puzzle keeps only the clues it needs.

export const SIZE = 5;
export const SUSPECT_POOL = ['Ada', 'Bram', 'Cy', 'Dorrie', 'Ezra', 'Freya', 'Gil', 'Hana', 'Imre', 'Jun', 'Kit', 'Lark', 'Mina', 'Nell', 'Oskar', 'Pia'];
export const ROOM_POOL = ['Glasshouse', 'Clockroom', 'Scullery', 'Gallery', 'Boathouse', 'Attic', 'Orangery', 'Cellar', 'Stillroom', 'Morning room'];
export const ROOM_LETTERS = ['A', 'B', 'C', 'D', 'E'];

export function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}

export function rngFrom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// The UTC calendar date, the only clock the daily puzzle uses.
export const utcDay = (d = new Date()) => d.toISOString().slice(0, 10);

const nbrs = (c) => {
  const r = (c / SIZE) | 0, k = c % SIZE, out = [];
  if (r > 0) out.push(c - SIZE);
  if (r < SIZE - 1) out.push(c + SIZE);
  if (k > 0) out.push(c - 1);
  if (k < SIZE - 1) out.push(c + 1);
  return out;
};
const onWall = (c) => { const r = (c / SIZE) | 0, k = c % SIZE; return r === 0 || r === SIZE - 1 || k === 0 || k === SIZE - 1; };

// Grow five connected rooms of five cells each from random seeds.
export function makeRooms(rng) {
  for (let attempt = 0; attempt < 500; attempt++) {
    const room = new Array(25).fill(-1);
    const size = [0, 0, 0, 0, 0];
    shuffle([...Array(25).keys()], rng).slice(0, 5).forEach((c, i) => { room[c] = i; size[i] = 1; });
    let grew = true;
    while (grew) {
      grew = false;
      for (const i of shuffle([0, 1, 2, 3, 4], rng)) {
        if (size[i] >= 5) continue;
        const frontier = [];
        for (let c = 0; c < 25; c++) if (room[c] === i) for (const d of nbrs(c)) if (room[d] === -1) frontier.push(d);
        if (!frontier.length) continue;
        room[frontier[Math.floor(rng() * frontier.length)]] = i;
        size[i]++;
        grew = true;
      }
    }
    if (size.every((s) => s === 5)) return room;
  }
  throw new Error('could not build rooms');
}

export function adjacency(rooms) {
  const t = new Uint8Array(25);
  for (let c = 0; c < 25; c++) for (const d of nbrs(c)) if (rooms[c] !== rooms[d]) t[rooms[c] * 5 + rooms[d]] = 1;
  return t;
}

const perms = (n) => {
  const out = [];
  const a = [...Array(n).keys()];
  const go = (k) => {
    if (k === n) { out.push(a.slice()); return; }
    for (let i = k; i < n; i++) { [a[k], a[i]] = [a[i], a[k]]; go(k + 1); [a[k], a[i]] = [a[i], a[k]]; }
  };
  go(0);
  return out;
};

// All 14,400 placements (5! rows x 5! columns), flattened: CELLS[k * 5 + s] is suspect s's cell in placement k.
export const CELLS = (() => {
  const P = perms(5), out = new Uint8Array(P.length * P.length * 5);
  let k = 0;
  for (const R of P) for (const C of P) {
    for (let s = 0; s < 5; s++) out[k * 5 + s] = R[s] * 5 + C[s];
    k++;
  }
  return out;
})();
export const PLACEMENTS = CELLS.length / 5;

// Clue types. Level 1 is about one suspect, level 2 compares two, level 3 counts a room.
export const LEVEL = { at: 1, in: 1, notin: 1, row: 1, col: 1, wall: 1, nowall: 1, same: 2, diff: 2, next: 2, apart: 2, left: 2, above: 2, count: 3 };

export function holds(c, arr, off, rooms, adj) {
  const ca = arr[off + c.a], cb = c.b != null ? arr[off + c.b] : -1;
  switch (c.t) {
    case 'at': return ca === c.v;
    case 'in': return rooms[ca] === c.v;
    case 'notin': return rooms[ca] !== c.v;
    case 'row': return ((ca / SIZE) | 0) === c.v;
    case 'col': return (ca % SIZE) === c.v;
    case 'wall': return onWall(ca);
    case 'nowall': return !onWall(ca);
    case 'same': return rooms[ca] === rooms[cb];
    case 'diff': return rooms[ca] !== rooms[cb];
    case 'next': return rooms[ca] !== rooms[cb] && adj[rooms[ca] * 5 + rooms[cb]] === 1;
    case 'apart': return rooms[ca] !== rooms[cb] && adj[rooms[ca] * 5 + rooms[cb]] === 0;
    case 'left': return (ca % SIZE) < (cb % SIZE);
    case 'above': return ((ca / SIZE) | 0) < ((cb / SIZE) | 0);
    case 'count': {
      let n = 0;
      for (let s = 0; s < 5; s++) if (rooms[arr[off + s]] === c.r) n++;
      return n === c.v;
    }
    default: throw new Error(`unknown clue ${c.t}`);
  }
}

// Every clue that is true of the hidden answer.
function trueClues(rooms, adj, sol) {
  const off = sol * 5, out = [];
  const add = (c) => { if (holds(c, CELLS, off, rooms, adj)) out.push(c); };
  for (let s = 0; s < 5; s++) {
    for (let r = 0; r < 5; r++) add({ t: 'in', a: s, v: r });
    for (let i = 0; i < 5; i++) { add({ t: 'row', a: s, v: i }); add({ t: 'col', a: s, v: i }); }
    add({ t: 'wall', a: s }); add({ t: 'nowall', a: s });
    for (let u = 0; u < 5; u++) {
      if (u === s) continue;
      for (const t of ['same', 'diff', 'next', 'apart', 'left', 'above']) add({ t, a: s, b: u });
    }
  }
  for (let r = 0; r < 5; r++) for (let v = 0; v <= 5; v++) add({ t: 'count', r, v });
  return out;
}

const filterAll = (cands, clues, rooms, adj) => cands.filter((k) => clues.every((c) => holds(c, CELLS, k * 5, rooms, adj)));

export function clueLevel(clues, maxLevel) {
  return clues.filter((c) => LEVEL[c.t] <= maxLevel);
}

// Rating is the lowest clue level that already gives one answer: direct (single-suspect clues only),
// linked (pairs of suspects needed) or counting (room counts needed). The labels say exactly that.
export const DIFFICULTY_LABEL = { direct: 'Direct', linked: 'Linked', counting: 'Counting' };

export function rate(clues, rooms) {
  const adj = adjacency(rooms);
  const all = [...Array(PLACEMENTS).keys()];
  if (filterAll(all, clueLevel(clues, 1), rooms, adj).length === 1) return 'direct';
  if (filterAll(all, clueLevel(clues, 2), rooms, adj).length === 1) return 'linked';
  return 'counting';
}

// Build one puzzle from a seed string. Same seed, same puzzle, always.
// level: 'hard' (every clue kind, the original generator and the daily puzzle), 'medium' (no room counts) or
// 'easy' (one-suspect clues only, and two suspects are already placed for you as 'at' clues).
export const LEVELS = ['easy', 'medium', 'hard'];
export function generate(seedStr, level = 'hard') {
  const maxLevel = level === 'easy' ? 1 : level === 'medium' ? 2 : 3;
  const rng = rngFrom(hashSeed(seedStr));
  for (let tries = 0; tries < 200; tries++) {
    const rooms = makeRooms(rng);
    const adj = adjacency(rooms);
    const sol = Math.floor(rng() * PLACEMENTS);
    let pool = shuffle(trueClues(rooms, adj, sol), rng);
    if (maxLevel < 3) pool = pool.filter((c) => LEVEL[c.t] <= maxLevel);
    const all = [...Array(PLACEMENTS).keys()];
    let cur = all;
    const kept = [];
    if (level === 'easy') {
      // Two suspects start on the board, so the player only has to find the other three.
      for (const s of [0, 1]) kept.push({ t: 'at', a: s, v: CELLS[sol * 5 + s] });
      cur = filterAll(cur, kept, rooms, adj);
    }
    const given = kept.length;
    for (const c of pool) {
      if (cur.length === 1) break;
      const next = filterAll(cur, [c], rooms, adj);
      if (next.length < cur.length) { kept.push(c); cur = filterAll(cur, [c], rooms, adj); }
    }
    if (cur.length !== 1) continue;
    // Drop any clue the rest already make redundant.
    for (let i = kept.length - 1; i >= given; i--) {
      const others = kept.filter((_, j) => j !== i);
      if (filterAll(all, others, rooms, adj).length === 1) kept.splice(i, 1);
    }
    // Keep the solver's answer as the one that matches the placement.
    if (filterAll(all, kept, rooms, adj)[0] !== sol) continue;
    const names = shuffle(SUSPECT_POOL.slice(), rng).slice(0, 5);
    // Five distinct first letters, so each suspect has a clear one-letter mark.
    if (new Set(names.map((n) => n[0])).size !== 5) continue;
    const roomNames = shuffle(ROOM_POOL.slice(), rng).slice(0, 5);
    return {
      seed: seedStr,
      rooms,
      roomNames,
      names,
      clues: kept,
      solution: Array.from(CELLS.subarray(sol * 5, sol * 5 + 5)),
      level,
      difficulty: rate(kept, rooms),
      text: kept.map((c) => clueText(c, names, roomNames)),
    };
  }
  throw new Error(`no puzzle for seed ${seedStr}`);
}

export function clueText(c, names, roomNames) {
  const a = names[c.a], b = c.b != null ? names[c.b] : '';
  switch (c.t) {
    case 'at': return `${a} starts in row ${((c.v / SIZE) | 0) + 1}, column ${(c.v % SIZE) + 1}.`;
    case 'in': return `${a} is in the ${roomNames[c.v]}.`;
    case 'notin': return `${a} is not in the ${roomNames[c.v]}.`;
    case 'row': return `${a} is in row ${c.v + 1}, counting from the top.`;
    case 'col': return `${a} is in column ${c.v + 1}, counting from the left.`;
    case 'wall': return `${a} is on an outside wall.`;
    case 'nowall': return `${a} is not on an outside wall.`;
    case 'same': return `${a} and ${b} are in the same room.`;
    case 'diff': return `${a} and ${b} are in different rooms.`;
    case 'next': return `${a} is in a room that touches ${b}'s room.`;
    case 'apart': return `${a} is in a room that does not touch ${b}'s room.`;
    case 'left': return `${a} is in a column to the left of ${b}.`;
    case 'above': return `${a} is in a row above ${b}.`;
    case 'count': {
      const r = roomNames[c.r];
      if (c.v === 0) return `No suspect is in the ${r}.`;
      if (c.v === 1) return `Exactly one suspect is in the ${r}.`;
      return `Exactly ${['zero', 'one', 'two', 'three', 'four', 'five'][c.v]} suspects are in the ${r}.`;
    }
    default: return '';
  }
}

// Independent solver for tests: backtracking over suspects, counting full placements that satisfy every clue.
export function countSolutions(rooms, clues, limit = 2) {
  const adj = adjacency(rooms);
  const cells = [0, 0, 0, 0, 0];
  let found = 0;
  const go = (s, usedR, usedC) => {
    if (found >= limit) return;
    if (s === 5) {
      if (clues.every((c) => holds(c, cells, 0, rooms, adj))) found++;
      return;
    }
    for (let cell = 0; cell < 25; cell++) {
      const r = (cell / SIZE) | 0, k = cell % SIZE;
      if (usedR & (1 << r) || usedC & (1 << k)) continue;
      cells[s] = cell;
      go(s + 1, usedR | (1 << r), usedC | (1 << k));
    }
  };
  go(0, 0, 0);
  return found;
}

// Check the player's marks. marks: array of 25 entries, each null or the suspect index placed in that cell.
export function isSolved(puzzle, marks) {
  const placed = [null, null, null, null, null];
  for (let cell = 0; cell < 25; cell++) {
    const s = marks[cell];
    if (s == null) continue;
    if (placed[s] != null) return false;
    placed[s] = cell;
  }
  return placed.every((cell, s) => cell === puzzle.solution[s]);
}

export function shareText({ date, mode, difficulty, seconds, checks, streak, hints = 0 }) {
  const mm = Math.floor(seconds / 60), ss = String(seconds % 60).padStart(2, '0');
  const lines = [`Whodunit grid ${date}${mode === 'daily' ? '' : ' (practice)'}`, `${DIFFICULTY_LABEL[difficulty]} · ${mm}:${ss} · ${checks} ${checks === 1 ? 'check' : 'checks'}${hints ? ` · ${hints} ${hints === 1 ? 'hint' : 'hints'}` : ''}`];
  if (mode === 'daily') lines.push(`Streak: ${streak} ${streak === 1 ? 'day' : 'days'}`);
  return lines.join('\n');
}
