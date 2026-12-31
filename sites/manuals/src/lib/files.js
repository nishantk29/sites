// The library as plain files instead of a database: one small JSON file per first three characters of the model key,
// rows sorted by key. Same rules as library.js (prefix search, then drop up to three characters off the end), so the
// two can be compared answer for answer. Row: [key, brandSlug, brand, model, kind, source, url].
import { parseQuery } from './library.js';
import { KIND_LABEL } from '../../import/clean.mjs';

const LIMIT = 30;
export const shardOf = (key) => key.slice(0, 3);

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
