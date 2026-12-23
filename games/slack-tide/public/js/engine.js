// Slack Tide's rules (RULES.md). Pure and plain JSON: the same code runs on one screen and in a room.
//
// Three currents carry creatures. On your turn you take the first one, two or three from one current, then drop them into
// your pool in the order they came: each sinks to the lowest open space of the column you pick. Everyone fills all 20
// spaces, then each kind of creature scores its own way.

export const KINDS = ['kelp', 'mussel', 'star', 'urchin', 'crab'];
export const COLS = 5;
export const ROWS = 4;
export const CELLS = COLS * ROWS;
export const CURRENTS = 3;
export const SHOWN = 4;   // creatures in sight on each current
export const MAX_TAKE = 3;
export const ROW_BONUS = 5;

export class InvalidMove extends Error {}
const bad = (why) => { throw new InvalidMove(why); };

// ---- the shuffle: a small seeded generator (sfc32), so a game can be replayed from its seed ----
function random(seed, step) {
  let a = 0x9e3779b9, b = 0x243f6a88, c = 0xb7e15162, d = (step * 0x85ebca6b) >>> 0;
  const next = () => {
    a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
    let t = (a + b) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0; t = (t + d) | 0; c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
  const text = String(seed);
  for (let i = 0; i < text.length; i += 1) { a = (a ^ Math.imul(text.charCodeAt(i), 0x2c1b3c6d)) >>> 0; next(); }
  for (let i = 0; i < 12; i += 1) next();
  return next;
}

// The bag: four of each kind, shuffled; a new one is made when it runs out, so no kind goes missing for long.
function bag(seed, n) {
  const list = KINDS.flatMap((k) => [k, k, k, k]);
  const rng = random(seed, n);
  for (let i = list.length - 1; i > 0; i -= 1) { const j = Math.floor(rng() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  return list;
}

function fill(state) {
  const currents = state.currents.map((c) => [...c]);
  let { stock, bags } = state;
  stock = [...stock];
  for (const current of currents) {
    while (current.length < SHOWN) {
      if (!stock.length) { stock = bag(state.seed, bags); bags += 1; }
      current.push(stock.pop());
    }
  }
  return { ...state, currents, stock, bags };
}

export function newGame({ names, seed }) {
  if (!Array.isArray(names) || names.length < 2 || names.length > 4) bad('Two to four players');
  return fill({
    seed: String(seed), stock: [], bags: 0,
    currents: Array.from({ length: CURRENTS }, () => []),
    players: names.map((name) => ({ name, pool: Array(CELLS).fill(null) })),
    turn: 0, phase: 'play', moves: 0, last: null,
  });
}

// ---- the pool: cell = row * COLS + col, row 0 is the floor ----
export const free = (pool) => pool.reduce((n, x) => n + (x ? 0 : 1), 0);
export function landing(pool, col) {
  for (let row = 0; row < ROWS; row += 1) if (!pool[row * COLS + col]) return row * COLS + col;
  return -1;
}
export function drop(pool, col, kind) {
  const at = landing(pool, col);
  if (at < 0) return null;
  const next = [...pool];
  next[at] = kind;
  return next;
}

const neighbours = (i) => {
  const r = Math.floor(i / COLS), c = i % COLS, out = [];
  if (r > 0) out.push(i - COLS);
  if (r < ROWS - 1) out.push(i + COLS);
  if (c > 0) out.push(i - 1);
  if (c < COLS - 1) out.push(i + 1);
  return out;
};

// ---- scoring ----
const KELP = [0, 1, 4, 8, 13]; // by the height of an unbroken stalk

export function score(pool) {
  const points = { kelp: 0, mussel: 0, star: 0, urchin: 0, crab: 0, rows: 0 };
  for (let col = 0; col < COLS; col += 1) {
    let run = 0;
    for (let row = 0; row <= ROWS; row += 1) {
      if (row < ROWS && pool[row * COLS + col] === 'kelp') run += 1;
      else { points.kelp += KELP[run]; run = 0; }
    }
  }
  const seen = new Set();
  for (let i = 0; i < CELLS; i += 1) {
    const kind = pool[i];
    if (!kind) continue;
    if (kind === 'mussel' && !seen.has(i)) {
      const bed = [i];
      seen.add(i);
      for (let k = 0; k < bed.length; k += 1) for (const j of neighbours(bed[k])) if (pool[j] === 'mussel' && !seen.has(j)) { seen.add(j); bed.push(j); }
      if (bed.length > 1) points.mussel += 3 * bed.length;
    } else if (kind === 'star') {
      points.star += new Set(neighbours(i).map((j) => pool[j]).filter((k) => k && k !== 'star')).size;
    } else if (kind === 'urchin') {
      if (!neighbours(i).some((j) => pool[j] === 'urchin')) points.urchin += 3;
    } else if (kind === 'crab') {
      const col = i % COLS;
      points.crab += 2 * ((col === 0) + (col === COLS - 1) + (i < COLS));
    }
  }
  for (let row = 0; row < ROWS; row += 1) if (new Set(pool.slice(row * COLS, row * COLS + COLS).filter(Boolean)).size === KINDS.length) points.rows += ROW_BONUS;
  points.total = points.kelp + points.mussel + points.star + points.urchin + points.crab + points.rows;
  return points;
}

// The most that can be taken from a current right now.
export const maxTake = (state, seat = state.turn) => Math.min(MAX_TAKE, free(state.players[seat].pool));

export function apply(state, move) {
  if (!move || move.type !== 'take') bad('That is not a move');
  if (state.phase !== 'play') bad('The game is over');
  const { current, cols } = move;
  if (!Number.isInteger(current) || current < 0 || current >= CURRENTS) bad('Pick a current');
  if (!Array.isArray(cols) || cols.length < 1 || cols.length > maxTake(state)) bad('Take as many as you have room for, up to three');
  const taken = state.currents[current].slice(0, cols.length);
  let pool = state.players[state.turn].pool;
  const cells = [];
  cols.forEach((col, i) => {
    if (!Number.isInteger(col) || col < 0 || col >= COLS) bad('Pick a column');
    const at = landing(pool, col);
    if (at < 0) bad('That column is full');
    cells.push(at);
    pool = drop(pool, col, taken[i]);
  });
  const seat = state.turn;
  const players = state.players.with(seat, { ...state.players[seat], pool });
  const currents = state.currents.with(current, state.currents[current].slice(cols.length));
  const moves = state.moves + 1;
  const last = { seat, current, kinds: taken, cells, gained: score(pool).total - score(state.players[seat].pool).total, n: moves };
  // The turn passes to the next pool with room left; when every pool is full the tide is out.
  let turn = seat, phase = 'over';
  for (let k = 1; k <= players.length; k += 1) {
    const s = (seat + k) % players.length;
    if (free(players[s].pool)) { turn = s; phase = 'play'; break; }
  }
  return fill({ ...state, players, currents, moves, last, turn, phase });
}

// Highest score wins; level scores share the win.
export function winners(state) {
  const totals = state.players.map((p) => score(p.pool).total);
  const best = Math.max(...totals);
  return totals.flatMap((t, i) => (t === best ? [i] : []));
}

// What anyone may see: everything but the seed and the creatures still in the bag.
export function publicView(state) {
  return {
    currents: state.currents.map((c) => c.slice(0, SHOWN)),
    players: state.players.map((p) => ({ name: p.name, pool: [...p.pool] })),
    turn: state.turn, phase: state.phase, moves: state.moves, last: state.last,
  };
}

// Every move the player to act may make.
export function legalMoves(state) {
  if (state.phase !== 'play') return [];
  const out = [];
  const extend = (current, pool, cols, left) => {
    for (let col = 0; col < COLS; col += 1) {
      const next = drop(pool, col, state.currents[current][cols.length]);
      if (!next) continue;
      out.push({ type: 'take', current, cols: [...cols, col] });
      if (left > 1) extend(current, next, [...cols, col], left - 1);
    }
  };
  for (let current = 0; current < CURRENTS; current += 1) extend(current, state.players[state.turn].pool, [], maxTake(state));
  return out;
}
