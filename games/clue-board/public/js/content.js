// Clue content: validation, and dealing a pool of categories into boards. Pure (no DOM, no storage).
// A category is { name, clues: [{ q, a } x5] } with the easiest clue first. A final is { category, q, a }.
import { COLS, ROWS, mulberry32 } from './engine.js';

export const LIMITS = { name: 40, q: 280, a: 90 };

const text = (s, max) => typeof s === 'string' && s.trim().length > 0 && s.length <= max;

export function validCategory(c) {
  return !!c && text(c.name, LIMITS.name) && Array.isArray(c.clues) && c.clues.length === ROWS
    && c.clues.every((x) => x && text(x.q, LIMITS.q) && text(x.a, LIMITS.a));
}
export const validFinal = (f) => !!f && text(f.category, LIMITS.name) && text(f.q, LIMITS.q) && text(f.a, LIMITS.a);

// Trim everything and drop what the game does not read, so a pasted or saved file cannot smuggle extra fields.
export function clean(content) {
  const t = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
  const cat = (c) => ({ name: t(c?.name), clues: (c?.clues || []).map((x) => ({ q: t(x?.q), a: t(x?.a) })) });
  return {
    categories: (content?.categories || []).map(cat).filter(validCategory),
    finals: (content?.finals || []).map((f) => ({ category: t(f?.category), q: t(f?.q), a: t(f?.a) })).filter(validFinal),
  };
}

export function shuffle(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Deal rounds x 6 distinct categories from the pool, plus one final. Returns { boards, final } or { error }.
export function deal(pool, finals, { rounds = 2, seed = 1 } = {}) {
  const need = COLS * rounds;
  if (pool.length < need) return { error: `This game needs at least ${need} categories and you have ${pool.length}. Tap Edit questions and tick more.` };
  if (!finals.length) return { error: 'This game needs a final tie-break question. Tap Edit questions and tick or add one.' };
  const rng = mulberry32(seed);
  const cats = shuffle(pool, rng).slice(0, need);
  const boards = Array.from({ length: rounds }, (_, r) => cats.slice(r * COLS, (r + 1) * COLS));
  return { boards, final: finals[Math.floor(rng() * finals.length)] };
}
