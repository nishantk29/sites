// Catalog search: forgiving about case, spaces, dashes and accents, no fuzzy guessing that could pick the wrong model.
import { normalize } from './names.js';

// Each catalog entry gets a haystack once: brand + model + aliases + category, normalized.
export function prepare(catalog) {
  return catalog.map((entry) => {
    const model = normalize(entry.model);
    const brand = normalize(entry.brand);
    const aliases = (entry.aliases ?? []).map(normalize);
    return {
      entry,
      model,
      brand,
      aliases,
      full: brand + model,
      hay: [brand, model, ...aliases, normalize(entry.category)].join('|'),
    };
  });
}

function queryTokens(q) {
  return String(q ?? '')
    .split(/\s+/)
    .map(normalize)
    .filter(Boolean);
}

function score(p, nq, tokens) {
  // Exact matches on the model (with or without the brand) beat everything.
  if (p.model === nq || p.full === nq || p.aliases.includes(nq)) return 1000;
  if (!tokens.every((t) => p.hay.includes(t))) return 0;
  let s = 100;
  if (p.model.startsWith(nq) || p.full.startsWith(nq)) s += 300;
  else if (p.model.includes(nq) || p.full.includes(nq)) s += 200;
  else if (p.aliases.some((a) => a.includes(nq))) s += 150;
  // Prefer tighter matches: a short model name that fits the query ranks above a long one.
  s -= Math.min(50, p.model.length);
  return s;
}

export function search(prepared, q, limit = 40) {
  const tokens = queryTokens(q);
  if (!tokens.length) return [];
  const nq = tokens.join('');
  return prepared
    .map((p) => ({ p, s: score(p, nq, tokens) }))
    .filter((r) => r.s > 0)
    .sort((a, b) => b.s - a.s || a.p.entry.model.localeCompare(b.p.entry.model))
    .slice(0, limit)
    .map((r) => r.p.entry);
}

// The one model a query names exactly (its model number, with or without the brand, or an alias), or null. The search
// page sends the visitor straight there instead of showing a list of one.
export function exactModel(prepared, q) {
  const nq = queryTokens(q).join('');
  if (!nq) return null;
  const hits = prepared.filter((p) => p.model === nq || p.full === nq || p.aliases.includes(nq));
  return hits.length === 1 ? hits[0].entry : null;
}

// Brands whose name holds the query. `exact` marks a brand the query names in full.
export function matchBrands(brands, q) {
  const nq = queryTokens(q).join('');
  if (nq.length < 2) return [];
  return brands
    .map((b) => ({ ...b, n: normalize(b.name) }))
    .filter((b) => b.n.includes(nq))
    .map(({ n, ...b }) => ({ ...b, exact: n === nq }));
}

function bigrams(s) {
  const out = new Map();
  for (let i = 0; i < s.length - 1; i++) {
    const g = s.slice(i, i + 2);
    out.set(g, (out.get(g) ?? 0) + 1);
  }
  return out;
}

function dice(a, b) {
  if (a.length < 2 || b.length < 2) return 0;
  const A = bigrams(a);
  const B = bigrams(b);
  let hits = 0;
  for (const [g, n] of A) hits += Math.min(n, B.get(g) ?? 0);
  return (2 * hits) / (a.length - 1 + (b.length - 1));
}

// "Did you mean" for a miss: close model names only. Shown as suggestions, never auto-picked.
export function suggest(prepared, q, limit = 5) {
  const nq = normalize(q);
  if (nq.length < 3) return [];
  return prepared
    .map((p) => ({ e: p.entry, d: Math.max(dice(nq, p.model), dice(nq, p.full)) }))
    .filter((r) => r.d >= 0.5)
    .sort((a, b) => b.d - a.d)
    .slice(0, limit)
    .map((r) => r.e);
}
