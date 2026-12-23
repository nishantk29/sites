// The computer players. Each move is scored by the points it adds now, what the shape of the pool could still become,
// and (on hard) what it leaves on the currents for the next player. Only what is in sight is used: never the bag.
import { score, drop, legalMoves, free, maxTake, COLS, ROWS, CELLS, CURRENTS } from './engine.js';

// Worth that is not points yet: a mussel or kelp waiting for a partner, and the walls kept for crabs.
function promise(pool) {
  let n = 0;
  for (let col = 0; col < COLS; col += 1) {
    let height = 0;
    while (height < ROWS && pool[height * COLS + col]) height += 1;
    if (height < ROWS && height > 0 && pool[(height - 1) * COLS + col] === 'kelp') n += 1.2;
    if (height < ROWS && height > 0 && pool[(height - 1) * COLS + col] === 'mussel') n += 1;
  }
  for (let i = 0; i < CELLS; i += 1) {
    // A starfish with open water beside it may still meet new neighbours.
    if (pool[i] === 'star') n += [i + COLS, i % COLS ? i - 1 : -1, i % COLS < COLS - 1 ? i + 1 : -1].filter((j) => j >= 0 && j < CELLS && !pool[j]).length * 0.5;
  }
  return n;
}

function value(state, seat, move) {
  let pool = state.players[seat].pool;
  move.cols.forEach((col, i) => { pool = drop(pool, col, state.currents[move.current][i]); });
  const gain = score(pool).total - score(state.players[seat].pool).total;
  // A creature is worth something just for filling: every one can join a full row later.
  return { pool, worth: gain + promise(pool) - promise(state.players[seat].pool) };
}

// The best a player could add from these currents.
function bestGain(pool, currents) {
  const before = score(pool).total;
  let best = 0;
  const max = Math.min(3, free(pool));
  const go = (current, at, k) => {
    for (let col = 0; col < COLS; col += 1) {
      const next = drop(at, col, currents[current][k]);
      if (!next) continue;
      best = Math.max(best, score(next).total - before);
      if (k + 1 < max) go(current, next, k + 1);
    }
  };
  for (let c = 0; c < CURRENTS; c += 1) if (max) go(c, pool, 0);
  return best;
}

export function computerMove(state, level = 'hard', rng = Math.random) {
  const seat = state.turn;
  const moves = legalMoves(state);
  if (!moves.length) return null;
  const ranked = moves.map((move) => {
    const v = value(state, seat, move);
    // Taking more fills the pool sooner and leaves fewer choices later, so each creature has a price.
    return { move, pool: v.pool, worth: v.worth - move.cols.length * 1.6 + rng() * 0.01 };
  }).sort((a, b) => b.worth - a.worth);
  if (level === 'easy') return ranked[Math.floor(rng() * Math.max(1, Math.ceil(ranked.length * 0.25)))].move;
  if (level === 'medium') return ranked[rng() < 0.75 ? 0 : Math.min(ranked.length - 1, 1 + Math.floor(rng() * 6))].move;
  const next = state.players[(seat + 1) % state.players.length].pool;
  let best = null;
  for (const r of ranked.slice(0, 14)) {
    // Only the creatures that stay in sight count: what comes out of the bag is unknown.
    const left = state.currents.map((c, i) => (i === r.move.current ? c.slice(r.move.cols.length) : c));
    const theirs = bestGain(next, left.map((c) => c.slice(0, maxTake(state, (seat + 1) % state.players.length) || 0)).map((c) => c));
    const worth = r.worth - 0.25 * theirs;
    if (!best || worth > best.worth) best = { move: r.move, worth };
  }
  return best.move;
}
