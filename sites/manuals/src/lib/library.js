// Looks up the imported index (db/schema.sql). A search needs a model number; the catalog handles brand names alone.
import { BRANDS } from '../../import/brands.mjs';
import { normalize, slugify } from './names.js';

const LIMIT = 30;

export function parseQuery(q) {
  let text = ` ${String(q ?? '').toLowerCase()} `;
  let brand = '';
  const spellings = BRANDS.flatMap((b) => [b.name, ...b.also].map((s) => [s.toLowerCase(), b.name])).sort((a, b) => b[0].length - a[0].length);
  const hit = spellings.find(([s]) => text.includes(` ${s} `));
  if (hit) {
    brand = slugify(hit[1]);
    text = text.replace(` ${hit[0]} `, ' ');
  }
  const words = text.split(/\s+/).filter(Boolean);
  const keys = new Set();
  words.forEach((w, i) => {
    if (!/\d/.test(w)) return;
    // "tr 808" is the model TR808.
    if (i > 0 && /^[a-z]{1,4}$/.test(words[i - 1])) keys.add(normalize(words[i - 1] + w));
    keys.add(normalize(w));
  });
  // Two characters ("A7") are only a search worth running when the brand narrows it.
  return { brand, keys: [...keys].filter((k) => k.length >= (brand ? 2 : 3)) };
}

export async function findInLibrary(db, q) {
  const { brand, keys } = parseQuery(q);
  for (const key of keys) {
    // Everything starting with the number typed: '{' sorts just after 'z'.
    const { results } = await db.prepare("SELECT brand, model, kind, title, source, url FROM docs WHERE model_key >= ?1 AND model_key < ?2 AND (?3 = '' OR brand_slug = ?3) ORDER BY model_key, kind LIMIT ?4")
      .bind(key, `${key}{`, brand, LIMIT).all();
    if (results.length) return results;
  }
  return [];
}

export const titleFor = async (db, url) => (await db.prepare('SELECT title FROM docs WHERE url = ?1 LIMIT 1').bind(url).first())?.title ?? null;

// Counts per brand come from a small table the loading job rewrites after each batch, so a home page view reads
// about a hundred rows instead of scanning the whole index. Null when the table is not there yet.
export async function libraryStats(db) {
  try {
    const { results } = await db.prepare('SELECT brand, brand_slug AS slug, n FROM brand_stats ORDER BY brand COLLATE NOCASE').all();
    if (!results.length) return null;
    return { total: results.reduce((sum, b) => sum + b.n, 0), brands: results };
  } catch {
    return null;
  }
}

// One brand's manuals, in id order. Ids start with "<brand slug>/", so this is a range on the primary key; "0" sorts just after "/".
export async function brandDocs(db, slug, after = '', limit = 50) {
  const from = after > `${slug}/` ? after : `${slug}/`;
  const { results } = await db.prepare('SELECT id, model, kind, title, url FROM docs WHERE id > ?1 AND id < ?2 ORDER BY id LIMIT ?3')
    .bind(from, `${slug}0`, limit + 1).all();
  return { rows: results.slice(0, limit), next: results.length > limit ? results[limit - 1].id : '' };
}
