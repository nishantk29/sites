// Gather (at fourgroups.hatethespurs.com): pure game logic, no DOM. A puzzle is eighteen words in four sets of unknown size. Each set comes from a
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
// A puzzle is eighteen words in four sets. How big each set is (3 to 6) is part of the secret, and follows the seed.
export const TOTAL_WORDS = 18;
export const MIN_SET = 3;
export const MAX_SET = 6;

// Every way of splitting 18 into four sets that the groups' word lists can fill, in a fixed order.
function splits(room) {
  const out = [];
  for (let a = MIN_SET; a <= MAX_SET; a++) for (let b = MIN_SET; b <= MAX_SET; b++) for (let c = MIN_SET; c <= MAX_SET; c++) {
    const d = TOTAL_WORDS - a - b - c;
    if (d >= MIN_SET && d <= MAX_SET && [a, b, c, d].every((n, i) => n <= room[i])) out.push([a, b, c, d]);
  }
  return out;
}

// The words of each group that fit no other group of the same puzzle.
function usable(cats) {
  return cats.map((cat, t) => cat.items.filter((it) => !cats.some((other, j) => j !== t && fits(other, it.show))));
}

function assemble(index, seed, sizesFor) {
  const n = ((index % PUZZLES.length) + PUZZLES.length) % PUZZLES.length;
  const cats = PUZZLES[n].map((id) => BY_ID.get(id));
  const rnd = rng(seed);
  const ok = usable(cats);
  const sizes = sizesFor(ok.map((list) => list.length), seed);
  const groups = cats.map((cat, t) => {
    if (ok[t].length < sizes[t]) throw new Error(`puzzle ${index}: only ${ok[t].length} usable words in ${cat.id}`);
    return { tier: t, id: cat.id, title: cat.title, words: shuffled(ok[t], rnd).slice(0, sizes[t]).map((it) => it.show) };
  });
  const tiles = shuffled(groups.flatMap((g) => g.words.map((w) => ({ text: w, tier: g.tier }))), rnd).map((t, id) => ({ ...t, id }));
  return { index: n, groups, tiles };
}

// Deterministic for one seed.
export function buildPuzzle(index, seed) {
  return assemble(index, seed, (room) => {
    const all = splits(room);
    return all[Math.floor(rng(seed ^ 0x5ca1ab1e)() * all.length)];
  });
}

// The four-by-four board this game used before 2026-12-23. Kept so a puzzle saved then still opens with its own words.
export const buildLegacy = (index, seed) => assemble(index, seed, () => [4, 4, 4, 4]);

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
      if (used[c] < puzzle.groups[c].words.length) { used[c]++; place(n + 1); used[c]--; }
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
// order: loose words. held: words linked but not yet a whole set, by set. log: one of link, set or miss per try.
export const PAR_LINKS = 4;
export function newGame(puzzle, extra = {}) {
  return { order: puzzle.tiles.map((t) => t.id), held: [[], [], [], []], solved: [], misses: 0, links: 0, log: [], tried: [], ...extra };
}
// A lost game has all four on screen too (they are revealed), so a win also needs a miss to spare.
export const isWon = (g) => g.solved.length === 4 && g.misses < MAX_MISTAKES;
export const isLost = (g) => g.misses >= MAX_MISTAKES;
export const isOver = (g) => isWon(g) || isLost(g);

// Try to link the picked tile ids (loose words, plus at most one linked bunch, which always comes whole).
// Returns { kind, game }: kind is set (a whole set, now named), link (they belong together, more to find), away (all but
// one belong together), miss, repeat or invalid.
export function link(puzzle, game, picked) {
  if (isOver(game)) return { kind: 'invalid', game };
  const ids = new Set(picked);
  for (const bunch of game.held) if (bunch.some((id) => ids.has(id))) for (const id of bunch) ids.add(id);
  const list = [...ids].sort((a, b) => a - b);
  const open = new Set([...game.order, ...game.held.flat()]);
  // Something new has to come in: a lone bunch, one word, or a solved word is not a try.
  if (list.length < 2 || !list.every((id) => open.has(id)) || !list.some((id) => game.order.includes(id))) return { kind: 'invalid', game };
  const key = list.join(',');
  if (game.tried.includes(key)) return { kind: 'repeat', game };
  const counts = [0, 0, 0, 0];
  for (const id of list) counts[puzzle.tiles[id].tier]++;
  const best = Math.max(...counts);
  if (best < list.length) {
    const next = { ...game, misses: game.misses + 1, log: [...game.log, 'miss'], tried: [...game.tried, key] };
    return { kind: list.length > 2 && best === list.length - 1 ? 'away' : 'miss', game: next };
  }
  const tier = puzzle.tiles[list[0]].tier;
  const whole = list.length === puzzle.groups[tier].words.length;
  const next = {
    ...game,
    links: game.links + 1,
    log: [...game.log, whole ? 'set' : 'link'],
    order: game.order.filter((id) => !ids.has(id)),
    held: game.held.map((bunch, t) => (t === tier ? (whole ? [] : list) : bunch)),
  };
  if (!whole) return { kind: 'link', tier, game: next };
  next.solved = [...game.solved, tier];
  // Three sets named: everything left can only be the fourth, so it is shown without another try.
  if (next.solved.length === 3) {
    next.solved.push([0, 1, 2, 3].find((t) => !next.solved.includes(t)));
    next.order = [];
    next.held = [[], [], [], []];
  }
  return { kind: 'set', tier, game: next };
}

// On a loss the remaining sets are shown.
export function revealRest(puzzle, game) {
  const left = [0, 1, 2, 3].filter((t) => !game.solved.includes(t));
  return { ...game, solved: [...game.solved, ...left], order: [], held: [[], [], [], []], found: game.solved.length };
}

// A game saved on the old four-by-four board, carried over without losing any of it.
export function fromLegacy(old) {
  const misses = old.mistakes || 0;
  return {
    // Kept on the save, so every later load rebuilds the same sixteen words.
    legacy: true,
    order: old.order, held: [[], [], [], []], solved: old.solved, misses, links: old.guesses.length - misses,
    log: old.guesses.map((row) => (row.every((t) => t === row[0]) ? 'set' : 'miss')), tried: old.tried || [],
    ...(misses >= MAX_MISTAKES ? { found: old.guesses.length - misses } : {}),
  };
}

// ---- sharing and streaks --------------------------------------------------------------------------------------------
const plural = (n, word, more = `${word}s`) => `${n} ${n === 1 ? word : more}`;
export const tally = (g) => `${plural(g.links, 'link')}, ${plural(g.misses, 'miss', 'misses')}`;

// One letter per try (S a whole set, L a link, M a miss), never a word.
export function shareText({ no, game, streak = 0 }) {
  const lines = [`Gather #${no}`, isWon(game) ? `All four sets: ${tally(game)} (par ${PAR_LINKS} links)` : `Not this time: ${game.found ?? game.solved.length} of 4 sets`];
  if (game.log.length) lines.push(game.log.map((k) => k[0].toUpperCase()).join(' '));
  lines.push('S set, L link, M miss');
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
