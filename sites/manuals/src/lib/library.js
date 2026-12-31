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
    const { results } = await db.prepare("SELECT brand, model, kind, title, source, url FROM docs WHERE model_key >= ?1 AND model_key < ?2 AND (?3 = '' OR brand_slug = ?3) ORDER BY model_key, id LIMIT ?4")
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
      const { results } = await db.prepare("SELECT brand, model, kind, title, source, url FROM docs WHERE model_key >= ?1 AND model_key < ?2 AND (?3 = '' OR brand_slug = ?3) ORDER BY model_key, id LIMIT ?4")
        .bind(part, `${part}{`, brand, LIMIT).all();
      if (results.length) return { rows: results, tried: part.toUpperCase() };
    }
  }
  return { rows: [], tried: '' };
}

export const titleFor = async (db, url) => (await db.prepare('SELECT title FROM docs WHERE url = ?1 LIMIT 1').bind(url).first())?.title ?? null;


// The same answer for the same question is kept at the edge. A brand page scans the brand's id range (thousands of rows for
// a big brand, and a rare kind reads the whole range to find its first rows), so without this a crawler walking the pages
// spends the free 5 million daily reads. No cache (tests, local) just runs the query.
async function kept(key, seconds, run) {
  const cache = globalThis.caches?.default;
  const at = new Request(`https://manuals-cache.invalid/${encodeURIComponent(key)}`);
  const hit = await cache?.match(at).catch(() => null);
  if (hit) return hit.json();
  const value = await run();
  try { await cache?.put(at, new Response(JSON.stringify(value), { headers: { 'cache-control': `public, max-age=${seconds}` } })); } catch {}
  return value;
}

// One brand's manuals, in id order. Ids start with "<brand slug>/", so this is a range on the primary key; "0" sorts just after "/".
// `known` is how many of this kind the stats table says the brand has: a rare kind then stops at its last row instead of
// walking the brand's whole id range looking for more. A kind list is kept a day, the brand-wide list an hour.
export function brandDocs(db, slug, after = '', limit = 50, device = null, known = 0) {
  return kept(`docs|${slug}|${after}|${limit}|${device}`, device === null ? 3600 : 86400, () => readBrandDocs(db, slug, after, limit, device, known));
}
async function readBrandDocs(db, slug, after, limit, device, known) {
  const from = after > `${slug}/` ? after : `${slug}/`;
  // Ids run `brand/model|kind|source`, so one model's documents sit side by side. Read a little past the page so a
  // model is never cut in half, then show one line per model with its other documents under it. Nothing is hidden or deleted.
  const full = limit + 30;
  const take = device !== null && known > 0 ? Math.min(full, known) : full;
  const { results } = device === null
    ? await db.prepare('SELECT id, model, kind, title, url FROM docs WHERE id > ?1 AND id < ?2 ORDER BY id LIMIT ?3').bind(from, `${slug}0`, take).all()
    : await db.prepare('SELECT id, model, kind, title, url FROM docs WHERE id > ?1 AND id < ?2 AND COALESCE(device, \'\') = ?4 ORDER BY id LIMIT ?3').bind(from, `${slug}0`, take, device).all();
  const groups = [];
  for (const r of results) {
    const key = r.id.split('|')[0];
    const g = groups[groups.length - 1];
    if (g && g.key === key) g.rows.push(r); else groups.push({ key, rows: [r] });
  }
  const cut = results.length === full; // the last model may continue past what we read
  const whole = cut && groups.length > 1 ? groups.slice(0, -1) : groups;
  const shown = whole.slice(0, limit);
  const rows = shown.map((g) => {
    const main = g.rows.find((r) => r.kind === 'user-manual') ?? g.rows[0];
    return { ...main, also: g.rows.filter((r) => r !== main).map((r) => ({ kind: r.kind, url: r.url })) };
  });
  const lastRows = shown.length ? shown[shown.length - 1].rows : [];
  const next = (whole.length > limit || cut) && lastRows.length ? lastRows[lastRows.length - 1].id : '';
  return { rows, next };
}

// Where a long list can be entered: the first three characters of the model numbers in a brand (inside one kind when
// given), with how many each has. The three-letter groups are the model lines (KDL, KV, WM). Kept in the Worker for a few minutes.
const jumps = new Map();
export async function brandJumps(db, slug, device = null, now = Date.now()) {
  const key = `${slug}|${device}`;
  const have = jumps.get(key);
  if (have && now - have.at < 10 * 60 * 1000) return have.list;
  const list = await kept(`jumps|${key}`, 604800, () => readJumps(db, slug, device));
  jumps.set(key, { at: now, list });
  return list;
}
async function readJumps(db, slug, device) {
  const from = slug.length + 2;
  const sql = `SELECT substr(id, ?3, 3) AS p, COUNT(*) AS n FROM docs WHERE id > ?1 AND id < ?2${device === null ? '' : " AND COALESCE(device, '') = ?4"} GROUP BY p HAVING n >= 5 ORDER BY p LIMIT 40`;
  const stmt = db.prepare(sql);
  const { results } = await (device === null ? stmt.bind(`${slug}/`, `${slug}0`, from) : stmt.bind(`${slug}/`, `${slug}0`, from, device)).all();
  return results.map((r) => ({ prefix: r.p, n: r.n }));
}
