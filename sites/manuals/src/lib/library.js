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

// A half-typed or slightly wrong number: drop characters off the end (up to three, never below three left) until
// something starts with what is left. Returns { rows, tried } so the page can say what it matched.
export async function findNear(db, q) {
  const { brand, keys } = parseQuery(q);
  for (const key of keys) {
    for (let cut = 1; cut <= 3 && key.length - cut >= 3; cut += 1) {
      const part = key.slice(0, key.length - cut);
      const { results } = await db.prepare("SELECT brand, model, kind, title, source, url FROM docs WHERE model_key >= ?1 AND model_key < ?2 AND (?3 = '' OR brand_slug = ?3) ORDER BY model_key, kind LIMIT ?4")
        .bind(part, `${part}{`, brand, LIMIT).all();
      if (results.length) return { rows: results, tried: part.toUpperCase() };
    }
  }
  return { rows: [], tried: '' };
}

export const titleFor = async (db, url) => (await db.prepare('SELECT title FROM docs WHERE url = ?1 LIMIT 1').bind(url).first())?.title ?? null;

// One brand's manuals, in id order. Ids start with "<brand slug>/", so this is a range on the primary key; "0" sorts just after "/".
export async function brandDocs(db, slug, after = '', limit = 50, device = null) {
  const from = after > `${slug}/` ? after : `${slug}/`;
  // A kind narrows inside the brand's own id range. Brands are a few thousand rows at most, so this stays small.
  const { results } = device === null
    ? await db.prepare('SELECT id, model, kind, title, url FROM docs WHERE id > ?1 AND id < ?2 ORDER BY id LIMIT ?3').bind(from, `${slug}0`, limit + 1).all()
    : await db.prepare('SELECT id, model, kind, title, url FROM docs WHERE id > ?1 AND id < ?2 AND COALESCE(device, \'\') = ?4 ORDER BY id LIMIT ?3').bind(from, `${slug}0`, limit + 1, device).all();
  return { rows: results.slice(0, limit), next: results.length > limit ? results[limit - 1].id : '' };
}

// Where a long list can be entered: the first three characters of the model numbers in a brand (inside one kind when
// given), with how many each has. The three-letter groups are the model lines (KDL, KV, WM). Kept in the Worker for a few minutes.
const jumps = new Map();
export async function brandJumps(db, slug, device = null, now = Date.now()) {
  const key = `${slug}|${device}`;
  const have = jumps.get(key);
  if (have && now - have.at < 10 * 60 * 1000) return have.list;
  const from = slug.length + 2;
  const sql = `SELECT substr(id, ?3, 3) AS p, COUNT(*) AS n FROM docs WHERE id > ?1 AND id < ?2${device === null ? '' : " AND COALESCE(device, '') = ?4"} GROUP BY p HAVING n >= 5 ORDER BY p LIMIT 40`;
  const stmt = db.prepare(sql);
  const { results } = await (device === null ? stmt.bind(`${slug}/`, `${slug}0`, from) : stmt.bind(`${slug}/`, `${slug}0`, from, device)).all();
  const list = results.map((r) => ({ prefix: r.p, n: r.n }));
  jumps.set(key, { at: now, list });
  return list;
}
