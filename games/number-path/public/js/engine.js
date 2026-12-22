// Number path: pure game logic, no DOM. Draw one path that visits every cell of a grid once, numbered 1 to N in order.
// Some cells show their number (the clues). The puzzle for a date is generated from that date, so every player gets
// the same one, and a solver proves the clues leave exactly one path before the puzzle is offered.

export const SIZE = 5;

// FNV-1a over the string's UTF-16 code units: a stable 32-bit seed.
export function hashString(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

// mulberry32: a small seeded generator returning floats in [0, 1).
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const dailySeed = (dateKey) => hashString(`number-path|${dateKey}`);

// UTC calendar day as YYYY-MM-DD.
export const dateKey = (date = new Date()) => date.toISOString().slice(0, 10);

// Whole days from one YYYY-MM-DD key to another (b - a), by calendar date, not clock time.
export function dayDiff(a, b) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
}

export function neighbors(cell, size = SIZE) {
  const r = Math.floor(cell / size);
  const c = cell % size;
  const out = [];
  if (r > 0) out.push(cell - size);
  if (r < size - 1) out.push(cell + size);
  if (c > 0) out.push(cell - 1);
  if (c < size - 1) out.push(cell + 1);
  return out;
}

function shuffle(list, rand) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// A random path through every cell (cells listed in visiting order), by randomised depth-first search.
// The search budget is fixed, so the same seed always gives the same result.
export function randomPath(size, rand) {
  const n = size * size;
  for (let attempt = 0; attempt < 50; attempt++) {
    const path = [];
    const used = new Array(n).fill(false);
    let budget = 20000;
    const dfs = (cell) => {
      path.push(cell);
      used[cell] = true;
      if (path.length === n) return true;
      // Out of budget: take this cell back off the path before giving up, or the search goes on from a stale tip and
      // can "finish" a path with a diagonal jump in it (a puzzle nobody can solve).
      if (--budget < 0) { path.pop(); used[cell] = false; return false; }
      for (const j of shuffle(neighbors(cell, size).filter((k) => !used[k]), rand)) {
        if (dfs(j)) return true;
      }
      path.pop();
      used[cell] = false;
      return false;
    };
    if (dfs(Math.floor(rand() * n))) return path;
  }
  throw new Error('no path found');
}

// Counts the paths that fit the clues, stopping at `cap`. clues[cell] is the number shown there, or 0 when hidden.
// Returns { count, limited }: limited is true when the node budget ran out, so the count is not trustworthy.
export function countSolutions(size, clues, cap = 2, nodeLimit = 300000) {
  const n = size * size;
  const at = new Array(n + 1).fill(-1); // number -> cell, for clued numbers
  clues.forEach((v, cell) => { if (v) at[v] = cell; });
  const used = new Array(n).fill(false);
  let count = 0;
  let nodes = 0;
  let limited = false;
  const dfs = (cell, k) => {
    if (k === n) { count++; return; }
    for (const j of neighbors(cell, size)) {
      if (used[j]) continue;
      const v = k + 1;
      if (clues[j] && clues[j] !== v) continue;
      if (at[v] !== -1 && at[v] !== j) continue;
      if (++nodes > nodeLimit) { limited = true; return; }
      used[j] = true;
      dfs(j, v);
      used[j] = false;
      if (count >= cap || limited) return;
    }
  };
  for (let s = 0; s < n && count < cap && !limited; s++) {
    if (clues[s] && clues[s] !== 1) continue;
    if (at[1] !== -1 && at[1] !== s) continue;
    used[s] = true;
    dfs(s, 1);
    used[s] = false;
  }
  return { count, limited };
}

export function rate(givens) {
  if (givens >= 9) return 'Easy';
  if (givens >= 7) return 'Medium';
  return 'Hard';
}

// The puzzle for a seed: { size, seed, solution, clues, givens, difficulty }.
// solution[k] is the cell holding number k+1. clues[cell] is the shown number (0 when hidden).
// The first and last numbers are always shown so the path has a clear start and end.
export function generate(seed, size = SIZE) {
  const rand = rng(seed);
  const n = size * size;
  const solution = randomPath(size, rand);
  const clues = new Array(n).fill(0);
  solution.forEach((cell, k) => { clues[cell] = k + 1; });
  // Hide clues in a seeded order until the target count, keeping a hide only if the puzzle stays unique.
  const target = 6 + Math.floor(rand() * 4);
  let givens = n;
  for (const v of shuffle(Array.from({ length: n - 2 }, (_, i) => i + 2), rand)) {
    if (givens <= target) break;
    const cell = solution[v - 1];
    clues[cell] = 0;
    const { count, limited } = countSolutions(size, clues, 2);
    if (count === 1 && !limited) givens--;
    else clues[cell] = v;
  }
  return { size, seed, solution, clues, givens, difficulty: rate(givens) };
}

// Checks a player's path (cells in order from number 1). Returns { ok, reason, complete }.
export function checkMove(puzzle, path, cell) {
  const { size, clues } = puzzle;
  const next = path.length + 1;
  if (path.length && !neighbors(path[path.length - 1], size).includes(cell)) return { ok: false, reason: 'not-adjacent' };
  if (path.includes(cell)) return { ok: false, reason: 'used' };
  if (clues[cell] && clues[cell] !== next) return { ok: false, reason: 'wrong-number' };
  if (path.length === 0 && clues[cell] !== 1) return { ok: false, reason: 'start' };
  return { ok: true, complete: next === puzzle.solution.length };
}

// True when the path is the whole solution: every cell visited in order and every clue on its cell.
export function isSolved(puzzle, path) {
  if (path.length !== puzzle.solution.length) return false;
  return path.every((cell, k) => cell === puzzle.solution[k]);
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// Spoiler-free share text: the puzzle number, difficulty, time and the streak. Never the path or the clues.
export function shareText({ puzzleNo, difficulty, seconds, streak = 0, url = 'numberpath.hatethespurs.com' }) {
  const lines = [`Number path #${puzzleNo} (${difficulty}): solved in ${formatTime(seconds)}`];
  if (streak > 1) lines.push(`Streak: ${streak} days`);
  lines.push(url);
  return lines.join('\n');
}

// Streak after solving the daily puzzle on `today`. `last` is the previous solved date or null.
export function nextStreak(prev, today) {
  const last = prev?.last ?? null;
  if (last === today) return { last, count: prev.count, best: prev.best };
  const count = last && dayDiff(last, today) === 1 ? prev.count + 1 : 1;
  return { last: today, count, best: Math.max(count, prev?.best ?? 0) };
}
