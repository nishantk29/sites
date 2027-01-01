// The library as plain files instead of a database: one small JSON file per first two characters of the model key,
// rows sorted by key. Same rules as library.js (prefix search, then drop up to three characters off the end), so the
// two can be compared answer for answer. Row: [key, brandSlug, brand, model, kind, source, url].
import { parseQuery } from './library.js';
import { KIND_LABEL } from '../../import/clean.mjs';

const LIMIT = 30;
// Two characters: on the real list (236,138 rows) that is 1,245 files, the biggest 74 KB compressed. Three made 16,986 files, too close to the free limit of 20,000.
export const shardOf = (key) => key.slice(0, 2);

// Rows are [key, brandSlug, brand, model, kind, source, url]; the title is rebuilt, never stored.
const toRow = (r) => ({ brand: r[2], model: r[3], kind: r[4], title: `${r[2]} ${r[3]} ${KIND_LABEL[r[4]].toLowerCase()}`, source: r[5], url: r[6] });

// Binary search for the first row whose key is not below `from`.
function lowerBound(rows, from) {
  let lo = 0; let hi = rows.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (rows[mid][0] < from) lo = mid + 1; else hi = mid; }
  return lo;
}

export function prefixRows(rows, key, brand = '', limit = LIMIT) {
  const out = [];
  for (let i = lowerBound(rows, key); i < rows.length && rows[i][0].startsWith(key) && out.length < limit; i += 1) {
    if (!brand || rows[i][1] === brand) out.push(toRow(rows[i]));
  }
  return out;
}

// load(shard) resolves to the shard's rows, or [] when there is no such file.
export async function findInFiles(load, q) {
  const { brand, keys } = parseQuery(q);
  for (const key of keys) {
    const rows = prefixRows(await load(shardOf(key)), key, brand);
    if (rows.length) return rows;
  }
  return [];
}

export async function findNearInFiles(load, q) {
  const { brand, keys } = parseQuery(q);
  for (const key of keys) {
    for (let cut = 1; cut <= 3 && key.length - cut >= 3; cut += 1) {
      const part = key.slice(0, key.length - cut);
      const rows = prefixRows(await load(shardOf(part)), part, brand);
      if (rows.length) return { rows, tried: part.toUpperCase() };
    }
  }
  return { rows: [], tried: '' };
}

// ---- Beyond today's search: plain words and typos ----------------------------------------------------------------
// "lg washer 2018": a brand and a kind of device. The brand's rows for that kind sit in their own small file
// (b/<brand>/<kind>.json, rows [key, brandSlug, brand, model, kind, source, url]). Words we do not know, such as the
// year, are ignored, because rows carry no year.
export const KIND_WORDS = {
  televisions: ['tv', 'tvs', 'television', 'televisions', 'monitor', 'monitors'],
  'video-players': ['vcr', 'dvd', 'bluray', 'blu-ray'],
  consoles: ['console', 'consoles', 'playstation', 'xbox'],
  'home-audio': ['stereo', 'speaker', 'speakers', 'amplifier', 'receiver'],
  'car-audio': ['carstereo'],
  'portable-audio': ['headphones', 'earbuds', 'walkman'],
  instruments: ['keyboard', 'piano', 'synth', 'synthesizer'],
  'pro-audio': ['mixer', 'microphone', 'mic', 'dj'],
  cameras: ['camera', 'cameras', 'camcorder'],
  phones: ['phone', 'phones', 'tablet', 'smartphone'],
  watches: ['watch', 'watches', 'tracker'],
  computers: ['computer', 'laptop', 'laptops', 'pc', 'desktop'],
  printers: ['printer', 'printers', 'scanner'],
  network: ['router', 'modem', 'switch', 'wifi'],
  dishwashers: ['dishwasher', 'dishwashers'],
  refrigerators: ['fridge', 'refrigerator', 'refrigerators', 'freezer'],
  laundry: ['washer', 'washers', 'dryer', 'dryers', 'washing', 'laundry'],
  cooking: ['oven', 'ovens', 'range', 'microwave', 'stove', 'cooktop'],
  'espresso-machine': ['espresso', 'coffee'],
  'small-kitchen': ['blender', 'mixer', 'toaster', 'kettle'],
  'air-conditioners': ['ac', 'aircon', 'heater', 'conditioner', 'furnace'],
  vacuums: ['vacuum', 'vacuums', 'hoover'],
  furniture: ['furniture', 'bed', 'desk', 'wardrobe', 'bookcase', 'shelf'],
};
const WORD_KIND = new Map(Object.entries(KIND_WORDS).flatMap(([k, ws]) => ws.map((w) => [w, k])));

export function wordsQuery(q) {
  const { brand } = parseQuery(q);
  const text = String(q ?? '').toLowerCase().split(/[^a-z0-9-]+/).filter(Boolean);
  const kinds = [...new Set(text.map((w) => WORD_KIND.get(w)).filter(Boolean))];
  return { brand, kinds };
}

// loadBrandKind(brandSlug, kind) resolves to that file's rows, or [].
export async function findByWords(loadBrandKind, q) {
  const { brand, kinds } = wordsQuery(q);
  if (!brand || !kinds.length) return [];
  const out = [];
  for (const kind of kinds) {
    for (const r of await loadBrandKind(brand, kind)) { if (out.length < LIMIT) out.push(toRow(r)); }
  }
  return out;
}

// One edit away: a letter more, fewer, different, or two neighbours swapped.
export function withinOne(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i += 1;
  const rest = (s, n) => s.slice(n);
  if (a.length === b.length) {
    return rest(a, i + 1) === rest(b, i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && rest(a, i + 2) === rest(b, i + 2));
  }
  const [long, short] = a.length > b.length ? [a, b] : [b, a];
  return rest(long, i + 1) === rest(short, i);
}

// A model number with one wrong letter: look through the file(s) its first three characters (or a swap of the first two)
// point to, for a number whose start is one edit from what was typed. Never for keys under five characters.
export async function findTypo(load, q) {
  const { brand, keys } = parseQuery(q);
  for (const key of keys) {
    if (key.length < 5) continue;
    const firsts = new Set([shardOf(key), shardOf(key[1] + key[0] + key.slice(2))]);
    const out = [];
    for (const s of firsts) {
      for (const r of await load(s)) {
        if (brand && r[1] !== brand) continue;
        if (withinOne(key, r[0].slice(0, key.length)) || withinOne(key, r[0].slice(0, key.length - 1)) || withinOne(key, r[0].slice(0, key.length + 1))) out.push(toRow(r));
        if (out.length >= LIMIT) break;
      }
    }
    if (out.length) return { rows: out, tried: key.toUpperCase() };
  }
  return { rows: [], tried: '' };
}
