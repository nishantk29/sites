// Clue state, plain-language explanations, board highlights and hints. Pure code, no DOM.
// Works on any square plan (the guided 3x3 puzzle and the 5x5 puzzles share it).
// ctx: { n, rooms[n*n], roomNames[], names[] }. cells: for each suspect, its placed cell or null.

export const makeCtx = (p, n = Math.round(Math.sqrt(p.rooms.length))) => {
  const adj = new Set();
  const nb = (c) => { const r = (c / n) | 0, k = c % n, o = []; if (r > 0) o.push(c - n); if (r < n - 1) o.push(c + n); if (k > 0) o.push(c - 1); if (k < n - 1) o.push(c + 1); return o; };
  for (let c = 0; c < n * n; c++) for (const d of nb(c)) if (p.rooms[c] !== p.rooms[d]) adj.add(`${p.rooms[c]}-${p.rooms[d]}`);
  return { n, rooms: p.rooms, roomNames: p.roomNames, names: p.names, adj };
};

const row = (x, n) => (x / n) | 0, col = (x, n) => x % n;
const wall = (x, n) => row(x, n) === 0 || row(x, n) === n - 1 || col(x, n) === 0 || col(x, n) === n - 1;
const ord = (i) => ['first', 'second', 'third', 'fourth', 'fifth'][i];
const where = (x, ctx) => `row ${row(x, ctx.n) + 1}, column ${col(x, ctx.n) + 1}, ${ctx.roomNames[ctx.rooms[x]]}`;

// Truth of a clue given a full set of cells (used by tests against the engine, and for the final check).
export function holdsFull(c, cells, ctx) {
  const { n, rooms, adj } = ctx;
  const a = cells[c.a], b = c.b != null ? cells[c.b] : null;
  switch (c.t) {
    case 'at': return a === c.v;
    case 'in': return rooms[a] === c.v;
    case 'notin': return rooms[a] !== c.v;
    case 'row': return row(a, n) === c.v;
    case 'col': return col(a, n) === c.v;
    case 'wall': return wall(a, n);
    case 'nowall': return !wall(a, n);
    case 'same': return rooms[a] === rooms[b];
    case 'diff': return rooms[a] !== rooms[b];
    case 'next': return rooms[a] !== rooms[b] && adj.has(`${rooms[a]}-${rooms[b]}`);
    case 'apart': return rooms[a] !== rooms[b] && !adj.has(`${rooms[a]}-${rooms[b]}`);
    case 'left': return col(a, n) < col(b, n);
    case 'above': return row(a, n) < row(b, n);
    case 'count': return cells.filter((x) => rooms[x] === c.r).length === c.v;
    default: throw new Error(`unknown clue ${c.t}`);
  }
}

// -> { state: 'open' | 'ok' | 'broken', why: string }.  'open' means not decidable yet from what is placed.
// 'broken' is reported as soon as no way of placing the rest could save the clue.
export function clueState(c, cells, ctx) {
  const { n, rooms, roomNames, names } = ctx;
  const A = names[c.a], B = c.b != null ? names[c.b] : '';
  const a = cells[c.a], b = c.b != null ? cells[c.b] : null;
  const ok = { state: 'ok', why: '' }, open = { state: 'open', why: '' };
  const bad = (why) => ({ state: 'broken', why });
  if (c.t === 'count') {
    const R = roomNames[c.r], placed = cells.filter((x) => x != null), inside = placed.filter((x) => rooms[x] === c.r).length;
    const free = cells.length - placed.length;
    if (inside > c.v) return bad(`The ${R} should hold ${c.v}, but ${inside} are in it already.`);
    if (inside + free < c.v) return bad(`The ${R} needs ${c.v} suspects, and there are not enough left to place.`);
    return free === 0 ? ok : open;
  }
  if (c.t === 'left' || c.t === 'above') {
    const f = c.t === 'left' ? col : row, word = c.t === 'left' ? 'column' : 'row';
    const [lo, hi] = c.t === 'left' ? ['left of', 'right of'] : ['above', 'below'];
    if (a != null && b != null) {
      if (f(a, n) < f(b, n)) return ok;
      return bad(f(a, n) === f(b, n) ? `${A} must be ${lo} ${B}, but they are in the same ${word}.` : `${A} must be ${lo} ${B}, but ${A} is ${hi} ${B}.`);
    }
    if (a != null && f(a, n) === n - 1) return bad(`${A} must be ${lo} ${B}, but ${A} is already in the last ${word}.`);
    if (b != null && f(b, n) === 0) return bad(`${B} must be ${hi} ${A}, but ${B} is already in the first ${word}.`);
    return open;
  }
  if (a == null) return open;
  const one = {
    at: () => (a === c.v ? ok : bad(`${A} must start in row ${row(c.v, n) + 1}, column ${col(c.v, n) + 1}, but is at ${where(a, ctx)}.`)),
    in: () => (rooms[a] === c.v ? ok : bad(`${A} must be in the ${roomNames[c.v]}, but is in the ${roomNames[rooms[a]]}.`)),
    notin: () => (rooms[a] !== c.v ? ok : bad(`${A} must not be in the ${roomNames[c.v]}, but is standing in it.`)),
    row: () => (row(a, n) === c.v ? ok : bad(`${A} must be in row ${c.v + 1}, but is in row ${row(a, n) + 1}.`)),
    col: () => (col(a, n) === c.v ? ok : bad(`${A} must be in column ${c.v + 1}, but is in column ${col(a, n) + 1}.`)),
    wall: () => (wall(a, n) ? ok : bad(`${A} must be on an outside wall, but is in the middle of the plan.`)),
    nowall: () => (!wall(a, n) ? ok : bad(`${A} must not be on an outside wall, but is on one.`)),
  }[c.t];
  if (one) return one();
  if (b == null) return open;
  const same = rooms[a] === rooms[b], touch = adj(ctx, a, b);
  switch (c.t) {
    case 'same': return same ? ok : bad(`${A} and ${B} must share a room, but ${A} is in the ${roomNames[rooms[a]]} and ${B} is in the ${roomNames[rooms[b]]}.`);
    case 'diff': return !same ? ok : bad(`${A} and ${B} must be in different rooms, but both are in the ${roomNames[rooms[a]]}.`);
    case 'next': return !same && touch ? ok : bad(same ? `${A} and ${B} must be in different, touching rooms, but both are in the ${roomNames[rooms[a]]}.` : `The ${roomNames[rooms[a]]} and the ${roomNames[rooms[b]]} do not touch, but ${A} and ${B} must be in rooms that do.`);
    case 'apart': return !same && !touch ? ok : bad(same ? `${A} and ${B} must be in rooms that do not touch, but both are in the ${roomNames[rooms[a]]}.` : `The ${roomNames[rooms[a]]} touches the ${roomNames[rooms[b]]}, but ${A} and ${B} must be in rooms that do not touch.`);
    default: return open;
  }
}
const adj = (ctx, a, b) => ctx.adj.has(`${ctx.rooms[a]}-${ctx.rooms[b]}`);

// Cells that share a row or column with another placed suspect. -> { cells: Set, notes: string[] }
export function conflicts(cells, ctx) {
  const set = new Set(), notes = [];
  const { n, names } = ctx;
  for (let i = 0; i < cells.length; i++) for (let j = i + 1; j < cells.length; j++) {
    if (cells[i] == null || cells[j] == null) continue;
    const sr = row(cells[i], n) === row(cells[j], n), sc = col(cells[i], n) === col(cells[j], n);
    if (sr || sc) { set.add(cells[i]); set.add(cells[j]); notes.push(`${names[i]} and ${names[j]} share ${sr ? `row ${row(cells[i], n) + 1}` : `column ${col(cells[i], n) + 1}`}. Each row and column holds one suspect.`); }
  }
  return { cells: set, notes };
}

// What a clue talks about, for highlighting: { cells: number[], rows, cols, suspects: number[] }
export function clueTargets(c, cells, ctx) {
  const { n, rooms } = ctx, all = [...Array(n * n).keys()];
  const T = { cells: [], rows: [], cols: [], suspects: [c.a, ...(c.b != null ? [c.b] : [])].filter((x) => x != null) };
  const roomCells = (r) => all.filter((x) => rooms[x] === r);
  switch (c.t) {
    case 'at': T.cells = [c.v]; break;
    case 'in': case 'notin': case 'count': T.cells = roomCells(c.t === 'count' ? c.r : c.v); T.suspects = c.t === 'count' ? [] : T.suspects; break;
    case 'row': T.rows = [c.v]; break;
    case 'col': T.cols = [c.v]; break;
    case 'wall': T.cells = all.filter((x) => wall(x, n)); break;
    case 'nowall': T.cells = all.filter((x) => !wall(x, n)); break;
    case 'same': case 'diff': case 'next': case 'apart':
      for (const s of [c.a, c.b]) if (cells[s] != null) T.cells.push(...roomCells(rooms[cells[s]]));
      break;
    case 'left': for (const s of [c.a, c.b]) if (cells[s] != null) T.cols.push(col(cells[s], n)); break;
    case 'above': for (const s of [c.a, c.b]) if (cells[s] != null) T.rows.push(row(cells[s], n)); break;
    default: break;
  }
  T.cells = [...new Set(T.cells)];
  return T;
}

// ---- Hints. Uses the clues themselves: no hidden answer is read. ----
// candidates: every full placement (array of cells per suspect) that satisfies all clues and the player's placed suspects.
export function candidates(clues, cells, ctx, limit = 200000) {
  const { n } = ctx, S = ctx.names.length, out = [], cur = Array(S).fill(0);
  const go = (s, ur, uc) => {
    if (out.length >= limit) return;
    if (s === S) { if (clues.every((c) => holdsFull(c, cur, ctx))) out.push(cur.slice()); return; }
    const opts = cells[s] != null ? [cells[s]] : [...Array(n * n).keys()];
    for (const x of opts) {
      const r = row(x, n), k = col(x, n);
      if (ur & (1 << r) || uc & (1 << k)) continue;
      cur[s] = x;
      // Prune early on clues whose suspects are all placed so far.
      if (clues.every((c) => {
        if (c.t === 'count') return true;
        if (c.a > s || (c.b != null && c.b > s)) return true;
        return holdsFull(c, cur, ctx);
      })) go(s + 1, ur | (1 << r), uc | (1 << k));
    }
  };
  go(0, 0, 0);
  return out;
}

// -> { kind: 'wrong' | 'cell' | 'narrow' | 'done', text, cells: number[], suspect?: number, clueIdx?: number[] }
export function hint(clues, cells, ctx) {
  const { names, n } = ctx;
  const placedAny = cells.some((x) => x != null);
  const cand = candidates(clues, cells, ctx);
  if (!cand.length) {
    // Find one placed suspect whose removal makes the rest consistent.
    for (let s = 0; s < cells.length; s++) {
      if (cells[s] == null) continue;
      const rest = cells.slice(); rest[s] = null;
      if (candidates(clues, rest, ctx, 1).length) return { kind: 'wrong', text: `Something placed so far cannot be right. Try lifting ${names[s]} off ${where(cells[s], ctx)} and look at the clues that mention ${names[s]} again.`, cells: [cells[s]], suspect: s };
    }
    return { kind: 'wrong', text: 'Two or more placements clash with each other. Lift the suspects that sit under a red clue and try again.', cells: [] };
  }
  const unplaced = cells.map((x, s) => (x == null ? s : -1)).filter((s) => s >= 0);
  if (!unplaced.length) return { kind: 'done', text: 'Every suspect is placed and every clue holds. Press Check.', cells: [] };
  const mentions = (s) => clues.map((c, i) => (c.a === s || c.b === s ? i : -1)).filter((i) => i >= 0);
  const listClues = (ix) => (ix.length ? `Clue${ix.length > 1 ? 's' : ''} ${ix.map((i) => i + 1).join(' and ')}` : 'The row and column rule');
  // A suspect with exactly one possible cell: say why.
  const options = (s) => [...new Set(cand.map((p) => p[s]))];
  const forced = unplaced.map((s) => ({ s, o: options(s) })).filter((x) => x.o.length === 1).sort((p, q) => mentions(p.s).length - mentions(q.s).length || p.s - q.s)[0];
  if (forced) {
    const ix = mentions(forced.s);
    return { kind: 'cell', suspect: forced.s, cells: forced.o, clueIdx: ix, text: `${names[forced.s]} has only one square left: ${where(forced.o[0], ctx)}. ${listClues(ix)} ${ix.length ? 'narrow' + (ix.length > 1 ? '' : 's') + ' it down' : 'leaves no other choice'}${placedAny ? ', together with what you have already placed' : ''}.` };
  }
  // Otherwise: the suspect with the fewest possible squares.
  const best = unplaced.map((s) => ({ s, o: options(s) })).sort((p, q) => p.o.length - q.o.length || p.s - q.s)[0];
  const ix = mentions(best.s);
  const rowsLeft = [...new Set(best.o.map((x) => row(x, n)))], colsLeft = [...new Set(best.o.map((x) => col(x, n)))];
  const shape = rowsLeft.length === 1 ? `all in row ${rowsLeft[0] + 1}` : colsLeft.length === 1 ? `all in column ${colsLeft[0] + 1}` : `spread over ${rowsLeft.length} rows and ${colsLeft.length} columns`;
  return { kind: 'narrow', suspect: best.s, cells: best.o, clueIdx: ix, text: `Look at ${names[best.s]}. ${listClues(ix)} ${ix.length ? 'are' : 'is'} about ${ix.length ? 'them' : 'everyone'}, and they leave ${best.o.length} squares (${shape}). Mark them with pencil notes, then use the others to rule some out.` };
}

export function summary(clues, cells, ctx) {
  const states = clues.map((c) => clueState(c, cells, ctx));
  return { states, ok: states.filter((s) => s.state === 'ok').length, broken: states.filter((s) => s.state === 'broken').length };
}
