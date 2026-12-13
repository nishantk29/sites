// Four groups: pure game logic, no DOM. A puzzle is sixteen words that make four groups of four. Each group comes from a
// different tier of the category bank (bank.js), in the fixed order Easy, Medium, Hard, Tricky. The daily puzzle is picked
// from the UTC date, so every player gets the same one; practice picks at random.
import { BANK, TAGS } from './bank.js';
import { PUZZLES } from './puzzles.js';

export const MAX_MISTAKES = 4;
export const LAUNCH = '2026-12-13'; // puzzle #1
// Each tier has a name and a shape as well as a colour, so colour is never the only cue (shapes are drawn in app.js).
export const TIERS = [
  { name: 'Easy', letter: 'E', shape: 'circle' },
  { name: 'Medium', letter: 'M', shape: 'square' },
  { name: 'Hard', letter: 'H', shape: 'triangle' },
  { name: 'Tricky', letter: 'T', shape: 'diamond' },
];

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

// Fisher-Yates on a copy, driven by a generator.
export function shuffled(list, rnd = Math.random) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const dateKey = (date = new Date()) => date.toISOString().slice(0, 10);
export function dayDiff(a, b) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
}

// ---- the bank -------------------------------------------------------------------------------------------------------
const letters = (s) => s.toLowerCase().replace(/[^a-z]/g, '');
export const keyOf = (s) => s.toUpperCase().replace(/\s+/g, ' ').trim();

export function parseBank(text = BANK) {
  const cats = [];
  for (const line of text.split('\n').map((l) => l.trim()).filter(Boolean)) {
    const [tier, id, title, items, rule = ''] = line.split('|');
    const list = items.split(',').map((x) => x.trim()).filter(Boolean).map((x) => {
      const [show, answer] = x.split('=');
      return { show: keyOf(show), answer: answer ? keyOf(answer) : null };
    });
    cats.push({ tier: Number(tier), id, title, items: list, rule: rule.trim() });
  }
  return cats;
}

export const CATS = parseBank();
export const BY_ID = new Map(CATS.map((c) => [c.id, c]));

export function parseTags(text = TAGS) {
  const map = new Map();
  for (const line of text.split('\n').map((l) => l.trim()).filter(Boolean)) {
    const i = line.indexOf(':');
    const key = keyOf(line.slice(0, i));
    const ids = line.slice(i + 1).split(',').map((x) => x.trim()).filter(Boolean);
    map.set(key, [...(map.get(key) || []), ...ids]);
  }
  return map;
}
export const TAG_MAP = parseTags();

// Does this word fit this group? True for the group's own words, for any tagged clash, and for words that a hidden-word
// rule would catch (so a puzzle can never put "PEARL" beside "Parts of the body" by accident).
export function fits(cat, word) {
  const k = keyOf(word);
  if (cat.items.some((it) => it.show === k)) return true;
  if (TAG_MAP.get(k)?.includes(cat.id)) return true;
  const [kind, args = ''] = cat.rule.split(':');
  const flat = letters(k);
  const list = args.split(',').filter(Boolean);
  if (kind === 'has') return list.some((w) => flat.includes(w));
  if (kind === 'starts') return list.some((w) => flat.startsWith(w));
  return false;
}

// ---- puzzles --------------------------------------------------------------------------------------------------------
// Four words from each group, none of which fits another group of the same puzzle. Deterministic for one seed.
export function buildPuzzle(index, seed) {
  const ids = PUZZLES[((index % PUZZLES.length) + PUZZLES.length) % PUZZLES.length];
  const cats = ids.map((id) => BY_ID.get(id));
  const rnd = rng(seed);
  const groups = cats.map((cat, t) => {
    const ok = cat.items.filter((it) => !cats.some((other, j) => j !== t && fits(other, it.show)));
    if (ok.length < 4) throw new Error(`puzzle ${index}: only ${ok.length} usable words in ${cat.id}`);
    return { tier: t, id: cat.id, title: cat.title, words: shuffled(ok, rnd).slice(0, 4).map((it) => it.show) };
  });
  const tiles = shuffled(groups.flatMap((g) => g.words.map((w) => ({ text: w, tier: g.tier }))), rnd).map((t, id) => ({ ...t, id }));
  return { index: ((index % PUZZLES.length) + PUZZLES.length) % PUZZLES.length, groups, tiles };
}

// How many ways can the sixteen words be split into four groups of four, each group fitting one category? A puzzle is
// fair when the answer is exactly one.
export function countSolutions(puzzle) {
  const cats = puzzle.groups.map((g) => BY_ID.get(g.id));
  const options = puzzle.tiles.map((t) => cats.map((c, i) => (fits(c, t.text) ? i : -1)).filter((i) => i >= 0));
  const used = [0, 0, 0, 0];
  let count = 0;
  (function place(n) {
    if (n === options.length) { count++; return; }
    for (const c of options[n]) {
      if (used[c] < 4) { used[c]++; place(n + 1); used[c]--; }
    }
  })(0);
  return count;
}

export const dailyIndex = (date) => {
  const n = dayDiff(LAUNCH, date);
  return ((n % PUZZLES.length) + PUZZLES.length) % PUZZLES.length;
};
export const dailySeed = (date) => hashString(`four-groups|${date}`);
export const dailyPuzzle = (date) => buildPuzzle(dailyIndex(date), dailySeed(date));
export const puzzleNo = (date) => dayDiff(LAUNCH, date) + 1;

// ---- a game ---------------------------------------------------------------------------------------------------------
export function newGame(puzzle, extra = {}) {
  return { order: puzzle.tiles.map((t) => t.id), solved: [], mistakes: 0, guesses: [], tried: [], ...extra };
}
export const isWon = (g) => g.solved.length === 4;
export const isLost = (g) => g.mistakes >= MAX_MISTAKES;
export const isOver = (g) => isWon(g) || isLost(g);

// Judge four chosen tile ids. Returns { kind, game } with kind one of: solved, away, wrong, repeat, invalid.
// "away" is a wrong guess where three of the four share a group.
export function guess(puzzle, game, picked) {
  const ids = [...new Set(picked)];
  if (ids.length !== 4 || isOver(game)) return { kind: 'invalid', game };
  const key = ids.slice().sort((a, b) => a - b).join(',');
  if (game.tried.includes(key)) return { kind: 'repeat', game };
  const tiers = ids.map((id) => puzzle.tiles[id].tier);
  const counts = [0, 0, 0, 0];
  for (const t of tiers) counts[t]++;
  const best = Math.max(...counts);
  const next = { ...game, guesses: [...game.guesses, tiers], tried: [...game.tried, key] };
  if (best === 4) {
    const tier = tiers[0];
    next.solved = [...game.solved, tier];
    next.order = game.order.filter((id) => !ids.includes(id));
    // Three groups found: the last four words can only be the last group, so it is shown without a guess.
    if (next.solved.length === 3) {
      next.solved.push([0, 1, 2, 3].find((t) => !next.solved.includes(t)));
      next.order = [];
    }
    return { kind: 'solved', tier, game: next };
  }
  next.mistakes = game.mistakes + 1;
  return { kind: best === 3 ? 'away' : 'wrong', game: next };
}

// On a loss the remaining groups are shown in tier order.
export function revealRest(puzzle, game) {
  const left = [0, 1, 2, 3].filter((t) => !game.solved.includes(t));
  return { ...game, solved: [...game.solved, ...left], order: [] };
}

// ---- sharing and streaks --------------------------------------------------------------------------------------------
// Emoji-free: one row of four tier letters per guess (E M H T), never a word. A row of one letter four times is a hit.
export function shareText({ no, game, streak = 0 }) {
  const won = isWon(game);
  const lines = [`Four groups #${no}`, won ? `Solved with ${game.mistakes} mistake${game.mistakes === 1 ? '' : 's'}` : 'Not solved this time'];
  for (const row of game.guesses) lines.push(row.map((t) => TIERS[t].letter).join(' '));
  lines.push('E Easy, M Medium, H Hard, T Tricky');
  if (streak > 1) lines.push(`${streak}-day streak`);
  lines.push('Play the daily puzzle at fourgroups.hatethespurs.com');
  return lines.join('\n');
}

// Local streak: { date, count } of consecutive UTC days with a solved daily.
export function nextStreak(prev, today) {
  if (prev?.date === today) return prev;
  const count = prev && dayDiff(prev.date, today) === 1 ? prev.count + 1 : 1;
  return { date: today, count };
}
