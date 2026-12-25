// Word Ladder: pure game logic, no DOM. Change one letter at a time from the start word to the end word, and every step
// must be a real word from words.js. The daily pair comes from the UTC date, so every player gets the same one. A BFS
// solver finds the shortest ladder (par) and the pair is only offered when it is between PAR_MIN and PAR_MAX steps.
import { WORDS } from './words.js';

export const LEN = 4;
export const PAR_MIN = 3;
export const PAR_MAX = 6;
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';
const SET = new Set(WORDS);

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

export const dailySeed = (dateKey) => hashString(`word-ladder|${dateKey}`);

// UTC calendar day as YYYY-MM-DD.
export const dateKey = (date = new Date()) => date.toISOString().slice(0, 10);

// Whole days from one YYYY-MM-DD key to another (b - a), by calendar date.
export function dayDiff(a, b) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
}

export const isWord = (w) => SET.has(w);

// Every word in the list that differs from w in exactly one letter, in a fixed order.
export function neighborsOf(w) {
  const out = [];
  for (let i = 0; i < LEN; i++) {
    for (const L of LETTERS) {
      if (L === w[i]) continue;
      const c = w.slice(0, i) + L + w.slice(i + 1);
      if (SET.has(c)) out.push(c);
    }
  }
  return out;
}

let graph = null;
export function wordGraph() {
  if (!graph) {
    graph = new Map();
    for (const w of WORDS) graph.set(w, neighborsOf(w));
  }
  return graph;
}

export function oneLetterApart(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i] && ++d > 1) return false;
  return d === 1;
}

// Shortest ladder from start to end as a list of words (inclusive), or null when none exists.
export function bfs(start, end) {
  if (start === end) return [start];
  const g = wordGraph();
  if (!g.has(start) || !g.has(end)) return null;
  const prev = new Map([[start, null]]);
  const queue = [start];
  for (let qi = 0; qi < queue.length; qi++) {
    const w = queue[qi];
    for (const n of g.get(w)) {
      if (prev.has(n)) continue;
      prev.set(n, w);
      if (n === end) {
        const path = [];
        for (let c = end; c !== null; c = prev.get(c)) path.push(c);
        return path.reverse();
      }
      queue.push(n);
    }
  }
  return null;
}

// Par: the fewest steps between two words, or null when they are not connected.
export function par(start, end) {
  const p = bfs(start, end);
  return p ? p.length - 1 : null;
}

export const DIFFICULTY = { 3: 'Easy', 4: 'Easy', 5: 'Medium', 6: 'Hard' };

// The puzzle for a seed: a start and end word whose par is in range. The search is seeded, so it is repeatable.
export function generate(seed) {
  const rand = rng(seed);
  for (let tries = 0; tries < 5000; tries++) {
    const start = WORDS[Math.floor(rand() * WORDS.length)];
    const end = WORDS[Math.floor(rand() * WORDS.length)];
    const solution = bfs(start, end);
    if (!solution) continue;
    const steps = solution.length - 1;
    if (steps < PAR_MIN || steps > PAR_MAX) continue;
    return { start, end, par: steps, difficulty: DIFFICULTY[steps], solution };
  }
  throw new Error('no ladder found for this seed');
}

// Checks one proposed word after the last word in path.
export function checkStep(path, word) {
  const cur = path[path.length - 1];
  if (typeof word !== 'string' || word.length !== LEN) return { ok: false, reason: 'length' };
  if (!SET.has(word)) return { ok: false, reason: 'not-a-word' };
  if (path.includes(word)) return { ok: false, reason: 'repeat' };
  if (!oneLetterApart(cur, word)) return { ok: false, reason: 'not-one-letter' };
  return { ok: true };
}

// The next word on the shortest ladder from the last word of path to `end` that does not repeat a word already used,
// or null when every way through is used up (the player has to undo). This is what Hint plays.
export function hintStep(path, end) {
  const from = path[path.length - 1];
  if (from === end) return null;
  const used = new Set(path);
  const prev = new Map([[from, null]]);
  const queue = [from];
  for (let qi = 0; qi < queue.length; qi++) {
    const w = queue[qi];
    for (const n of wordGraph().get(w) || []) {
      if (prev.has(n) || used.has(n)) continue;
      prev.set(n, w);
      if (n === end) {
        let step = n;
        while (prev.get(step) !== from) step = prev.get(step);
        return step;
      }
      queue.push(n);
    }
  }
  return null;
}

// Which position differs between two words one letter apart.
export const changedAt = (a, b) => [...a].findIndex((c, i) => c !== b[i]);

export const isSolved = (puzzle, path) => path.length > 1 && path[path.length - 1] === puzzle.end;

// Steps taken against par: "Par" or "+2".
export function scoreText(steps, parSteps) {
  const over = steps - parSteps;
  return over > 0 ? `+${over}` : 'Par';
}

// Share text never shows any word; only the puzzle number, the steps, par and the streak.
export function shareText({ puzzleNo, steps, parSteps, streak = 0, hints = 0 }) {
  const lines = [`Word Ladder #${puzzleNo}`, `${steps} steps, par ${parSteps} (${scoreText(steps, parSteps)})`];
  if (hints > 0) lines.push(hints === 1 ? '1 hint' : `${hints} hints`);
  if (streak > 1) lines.push(`${streak}-day streak`);
  lines.push('Play the daily puzzle at wordladder.hatethespurs.com');
  return lines.join('\n');
}

// Local streak: { date, count } of consecutive UTC days with a solved daily.
export function nextStreak(prev, today) {
  if (prev?.date === today) return prev;
  const count = prev && dayDiff(prev.date, today) === 1 ? prev.count + 1 : 1;
  return { date: today, count };
}
