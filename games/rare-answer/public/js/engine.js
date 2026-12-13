// Rare answer rules as pure functions: no DOM, no network, no storage. Tested with node --test.
// Rules are written in RULES.md; change both together.

export const PROMPT_COUNT = 7;
export const MIN_LENGTH = 2;
export const MAX_LENGTH = 40;
// An answer the bank does not list scores the median tier (Schooler, 30), not a rare one: otherwise typing nonsense
// would beat every real answer. It is labelled "Not in our list" and never called a tier.
export const UNLISTED_TIER = 3;
export const UNLISTED_LABEL = 'Not in our list';

// Points per tier. Tier 3 is also the score for an answer the bank does not list.
export const TIERS = {
  1: { name: 'Plankton', points: 10 },
  2: { name: 'Familiar', points: 15 },
  3: { name: 'Schooler', points: 30 },
  4: { name: 'Rare', points: 60 },
  5: { name: 'Deep cut', points: 85 },
  6: { name: 'One in a thousand', points: 100 },
};

const ARTICLES = ['a', 'an', 'the'];

// One word, singular where a plural is obvious. Words ending in ss, us or is stay as they are.
function singular(word) {
  if (word.length <= 3) return word;
  if (/(ches|shes|xes|zes)$/.test(word)) return word.slice(0, -2);
  if (/[^aeiou]ies$/.test(word) && word.length > 4) return word.slice(0, -3) + 'y';
  if (/ses$/.test(word)) return word.slice(0, -1);
  if (/s$/.test(word) && !/(ss|us|is)$/.test(word)) return word.slice(0, -1);
  return word;
}

// Case, accents, apostrophes and punctuation do not count; one leading a, an or the is dropped.
export function normalise(input) {
  let s = String(input ?? '')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
  let words = s.split(' ').filter(Boolean);
  if (words.length > 1 && ARTICLES.includes(words[0])) words = words.slice(1);
  return words.map(singular).join(' ');
}

export function checkBasics(raw) {
  const text = String(raw ?? '').trim();
  if (!text) return { ok: false, reason: 'empty' };
  if (text.length < MIN_LENGTH) return { ok: false, reason: 'too_short' };
  if (text.length > MAX_LENGTH) return { ok: false, reason: 'too_long' };
  if (!/[\p{L}\p{N}]/u.test(text)) return { ok: false, reason: 'no_letters' };
  return { ok: true };
}

// Map of normalised form to answer entry. A form that two different entries share is a data error.
const indexes = new WeakMap();
export function buildIndex(prompt) {
  const map = new Map();
  for (const entry of prompt.answers) {
    for (const form of [entry.a, ...(entry.alias || [])]) {
      const key = normalise(form);
      if (!key) throw new Error(`${prompt.id}: "${form}" normalises to nothing`);
      const prev = map.get(key);
      if (prev && prev !== entry) throw new Error(`${prompt.id}: "${form}" clashes with "${prev.a}"`);
      map.set(key, entry);
    }
  }
  return map;
}
function indexFor(prompt) {
  if (!indexes.has(prompt)) indexes.set(prompt, buildIndex(prompt));
  return indexes.get(prompt);
}

function levenshteinAtMostOne(a, b) {
  if (a === b) return false;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else { i++; j++; }
  }
  edits += (a.length - i) + (b.length - j);
  return edits === 1;
}

function listed(entry) {
  return {
    status: 'match',
    answer: entry.a,
    tier: entry.tier,
    points: TIERS[entry.tier].points,
    unverified: false,
  };
}

// Result kinds:
// invalid: fails the basic rules, 0 points.
// match: a canonical or alias answer, tier points.
// suggest: one letter off a listed answer (6+ letters). Not scored until the player confirms (resolveSuggestion).
// unlisted: not in the bank. Median tier (3) points, flagged unverified; room players can challenge it.
export function matchAnswer(prompt, raw) {
  const basics = checkBasics(raw);
  if (!basics.ok) return { status: 'invalid', reason: basics.reason, points: 0 };
  const key = normalise(raw);
  const index = indexFor(prompt);
  const hit = index.get(key);
  if (hit) return listed(hit);
  if (key.replace(/ /g, '').length >= 6) {
    const near = new Set();
    for (const [form, entry] of index) if (levenshteinAtMostOne(key, form)) near.add(entry);
    if (near.size === 1) {
      const [entry] = near;
      return { status: 'suggest', suggestion: entry.a, match: listed(entry), points: 0 };
    }
  }
  return {
    status: 'unlisted',
    key,
    tier: UNLISTED_TIER,
    points: TIERS[UNLISTED_TIER].points,
    unverified: true,
  };
}

// The player confirmed "Did you mean X?". Anything else is returned unchanged.
export function resolveSuggestion(result) {
  return result.status === 'suggest' ? result.match : result;
}

// answers: [{ player, result }] where result is from matchAnswer (after any confirmation).
// A group of two or more players with the same answer scores 0 for all of them. Each answer's
// group is its canonical answer (or its normalised text when unlisted), so aliases group together.
export function scoreRound(answers) {
  const groupOf = (result) => {
    if (result.status === 'match') return `e:${result.answer}`;
    if (result.status === 'unlisted') return `k:${result.key}`;
    return null;
  };
  const counts = new Map();
  for (const { result } of answers) {
    const g = groupOf(result);
    if (g) counts.set(g, (counts.get(g) || 0) + 1);
  }
  return answers.map(({ player, result }) => {
    const group = groupOf(result);
    if (!group) return { player, points: 0, status: result.status, duplicate: false };
    const duplicate = counts.get(group) >= 2;
    return {
      player,
      points: duplicate ? 0 : result.points,
      status: result.status,
      answer: result.answer ?? result.key,
      duplicate,
    };
  });
}

// votes: the other players' votes, true = valid. Majority of the others; a tie is valid.
export function challengeOutcome(votes) {
  const valid = votes.filter(Boolean).length;
  const invalid = votes.length - valid;
  return invalid > valid ? 'invalid' : 'valid';
}

export function hashSeed(text) {
  let h = 0x811c9dc5;
  for (const ch of String(text)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWith(items, rnd) {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// The bank in a fixed order, so the result never depends on how the file was written.
function sortedBank(bank) {
  return [...bank].sort((x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0));
}

export function utcDate(now = Date.now()) {
  return new Date(now).toISOString().slice(0, 10);
}

function dayNumber(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`bad date: ${date}`);
  const ms = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(ms)) throw new Error(`bad date: ${date}`);
  return Math.floor(ms / 86400000);
}

// The same seven prompts for everyone on a UTC date. The bank is shuffled once per cycle of
// floor(bank / 7) days, and each day takes the next slice, so no prompt repeats within a cycle.
export function dailyPrompts(bank, date = utcDate()) {
  const ordered = sortedBank(bank);
  const cycleLength = Math.floor(ordered.length / PROMPT_COUNT);
  if (cycleLength < 1) throw new Error(`bank needs at least ${PROMPT_COUNT} prompts`);
  const day = dayNumber(date);
  const cycle = Math.floor(day / cycleLength);
  const position = ((day % cycleLength) + cycleLength) % cycleLength;
  const order = shuffleWith(ordered, mulberry32(hashSeed(`daily:${cycle}`)));
  return order.slice(position * PROMPT_COUNT, position * PROMPT_COUNT + PROMPT_COUNT);
}

// Seven different prompts for a room. rnd defaults to Math.random; pass a seeded one in tests.
export function randomPrompts(bank, rnd = Math.random) {
  const ordered = sortedBank(bank);
  if (ordered.length < PROMPT_COUNT) throw new Error(`bank needs at least ${PROMPT_COUNT} prompts`);
  return shuffleWith(ordered, rnd).slice(0, PROMPT_COUNT);
}
