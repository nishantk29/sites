// Threestep: pure game logic, no DOM. Draw one path that covers every square of a grid, stepping circle, triangle,
// square, circle and so on, from the start to the flag, never through a wall. The puzzle for a date is made from that
// date, so every player gets the same one, and a solver proves there is exactly one path before it is offered.
// (The folder and address keep the game's first name, Number path.)

export const SHAPES = ['circle', 'triangle', 'square'];
export const LEVELS = { small: 5, medium: 6, large: 7 };
export const LEVEL_NAMES = { small: 'Small', medium: 'Medium', large: 'Large' };
export const DAILY_LEVEL = 'medium';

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

export const dailySeed = (dateKey) => hashString(`threestep|${dateKey}`);

// UTC calendar day as YYYY-MM-DD.
export const dateKey = (date = new Date()) => date.toISOString().slice(0, 10);

// Whole days from one YYYY-MM-DD key to another (b - a), by calendar date, not clock time.
export function dayDiff(a, b) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
}

export function neighbors(cell, size) {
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

// A random path through every square (squares listed in visiting order). It starts as a snake and is reshuffled by
// "backbite" moves: join an end to a neighbour, then cut the loop that makes. Every seed gives a path, at any size.
export function randomPath(size, rand) {
  const n = size * size;
  const path = [];
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) path.push(r * size + (r % 2 ? size - 1 - c : c));
  for (let move = 0; move < n * 40; move++) {
    if (rand() < 0.5) path.reverse();
    const near = neighbors(path[0], size).filter((c) => c !== path[1]);
    const at = path.indexOf(near[Math.floor(rand() * near.length)]);
    path.splice(0, at, ...path.slice(0, at).reverse());
  }
  return path;
}

export const edgeKey = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);

// Counts the paths that solve a puzzle, stopping at `cap`. Returns { count, paths, limited }: limited is true when the
// node budget ran out, so the count is not trustworthy.
export function solve(puzzle, cap = 2, nodeLimit = 200000) {
  const { size, shapes, start, end } = puzzle;
  const n = size * size;
  const walls = new Set(puzzle.walls);
  const next = Array.from({ length: n }, (_, a) => neighbors(a, size).filter((b) => !walls.has(edgeKey(a, b))));
  const used = new Array(n).fill(false);
  const path = [start];
  const paths = [];
  let nodes = 0;
  let limited = false;
  used[start] = true;
  // Every square still empty must be reachable from the head, or the path can never cover it.
  const connected = (head, left) => {
    const seen = new Set([head]);
    const queue = [head];
    while (queue.length) {
      for (const j of next[queue.pop()]) {
        if (!used[j] && !seen.has(j)) { seen.add(j); queue.push(j); }
      }
    }
    return seen.size - 1 === left;
  };
  const dfs = (cell) => {
    if (path.length === n) { if (cell === end) paths.push(path.slice()); return; }
    const want = (shapes[cell] + 1) % 3;
    for (const j of next[cell]) {
      if (used[j] || shapes[j] !== want || (j === end && path.length !== n - 1)) continue;
      if (++nodes > nodeLimit) { limited = true; return; }
      used[j] = true;
      path.push(j);
      if (path.length === n || connected(j, n - path.length)) dfs(j);
      path.pop();
      used[j] = false;
      if (paths.length >= cap || limited) return;
    }
  };
  dfs(start);
  return { count: paths.length, paths, limited };
}

// The puzzle for a seed and size. solution[k] is the k-th square of the path; shapes[cell] is 0, 1 or 2; walls are the
// edge keys the path may not cross. Walls are added only where they are needed to leave a single path.
export function generate(seed, level = DAILY_LEVEL) {
  const size = LEVELS[level];
  const rand = rng(seed ^ size);
  const n = size * size;
  const solution = randomPath(size, rand);
  const shapes = new Array(n);
  solution.forEach((cell, k) => { shapes[cell] = k % 3; });
  const onPath = new Set(solution.slice(1).map((c, k) => edgeKey(solution[k], c)));
  const puzzle = { size, level, seed, solution, shapes, start: solution[0], end: solution[n - 1], walls: [] };
  const spare = [];
  for (let a = 0; a < n; a++) {
    for (const b of neighbors(a, size)) if (b > a && !onPath.has(edgeKey(a, b))) spare.push(edgeKey(a, b));
  }
  const order = shuffle(spare, rand);
  for (;;) {
    const { paths, limited } = solve(puzzle);
    const other = paths.find((p) => p.some((c, k) => c !== solution[k]));
    if (!other && !limited) break;
    // A wall across a step the other path takes and the answer does not, or any spare wall if the search gave up.
    const steps = other ? other.slice(1).map((c, k) => edgeKey(other[k], c)).filter((e) => !onPath.has(e)) : [];
    const free = order.filter((e) => !puzzle.walls.includes(e));
    puzzle.walls.push(steps.length ? steps[Math.floor(rand() * steps.length)] : free[0]);
  }
  // Then take down every wall the answer does not need.
  for (const wall of shuffle(puzzle.walls, rand)) {
    const fewer = puzzle.walls.filter((w) => w !== wall);
    const { count, limited } = solve({ ...puzzle, walls: fewer });
    if (count === 1 && !limited) puzzle.walls = fewer;
  }
  puzzle.difficulty = LEVEL_NAMES[level];
  return puzzle;
}

// May the path (squares from the start) step onto `cell`? Returns { ok, reason, complete }.
export function checkMove(puzzle, path, cell) {
  const { size, shapes, walls, end } = puzzle;
  const n = size * size;
  if (!path.length) return cell === puzzle.start ? { ok: true, complete: false } : { ok: false, reason: 'start' };
  const head = path[path.length - 1];
  if (!neighbors(head, size).includes(cell)) return { ok: false, reason: 'not-adjacent' };
  if (path.includes(cell)) return { ok: false, reason: 'used' };
  if (walls.includes(edgeKey(head, cell))) return { ok: false, reason: 'wall' };
  if (shapes[cell] !== (shapes[head] + 1) % 3) return { ok: false, reason: 'shape' };
  if (cell === end && path.length !== n - 1) return { ok: false, reason: 'early' };
  return { ok: true, complete: path.length + 1 === n };
}

export function isSolved(puzzle, path) {
  return path.length === puzzle.solution.length && path.every((cell, k) => cell === puzzle.solution[k]);
}

// A hint: cut the path back to the last right square and take one more right step.
export function hint(puzzle, path) {
  let right = 0;
  while (right < path.length && path[right] === puzzle.solution[right]) right++;
  return { path: puzzle.solution.slice(0, right + 1), cut: path.length - right };
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// Spoiler-free share text: the puzzle number, difficulty, time and the streak. Never the path or the clues.
export function shareText({ puzzleNo, difficulty, seconds, streak = 0, hints = 0, url = 'numberpath.hatethespurs.com' }) {
  const lines = [`Threestep #${puzzleNo} (${difficulty}): solved in ${formatTime(seconds)}${hints ? `, ${hints} ${hints === 1 ? 'hint' : 'hints'}` : ''}`];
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
