// One directory over both sources: the catalog (maker's own PDFs, in src/generated/catalog.js) and the imported
// Internet Archive library (db/schema.sql). The library's own device types are sorted into the catalog's types here, and
// brands are joined by slug, so a brand and a type each show up once.
//
// A page must not scan the library, so everything here reads two small tables the loading job rewrites after each batch
// (brand_stats, type_stats; db/stats.sql). The result is kept in the Worker for a few minutes.

const TYPE_TO_GROUP = {
  'Phones and tablets': 'phones',
  'Health, fitness and watches': 'phones',
  'Computers and printers': 'computers',
  'TVs and video': 'tv',
  'Games consoles': 'tv',
  Cameras: 'cameras',
  'Kitchen and laundry': 'kitchen',
  'Heating, cooling and cleaning': 'cleaning',
  'Audio and DJ': 'audio',
  Furniture: 'furniture',
};
export const groupForLibraryType = (type) => TYPE_TO_GROUP[type] ?? 'other';

const TTL_MS = 10 * 60 * 1000;
let kept = null;

const EMPTY = { total: 0, brands: [], byGroup: new Map() };

// { total, brands: [{ slug, name, n }], byGroup: Map(group slug -> Map(brand slug -> n)) }, or EMPTY when there is no library.
export async function libraryDirectory(db, { now = Date.now(), fresh = false } = {}) {
  if (!db) return EMPTY;
  if (!fresh && kept && now - kept.at < TTL_MS && kept.db === db) return kept.value;
  try {
    const [b, t] = await Promise.all([
      db.prepare('SELECT brand AS name, brand_slug AS slug, n FROM brand_stats ORDER BY brand COLLATE NOCASE').all(),
      db.prepare('SELECT type, brand_slug AS slug, n FROM type_stats').all(),
    ]);
    const byGroup = new Map();
    for (const r of t.results) {
      const g = groupForLibraryType(r.type);
      if (!byGroup.has(g)) byGroup.set(g, new Map());
      const m = byGroup.get(g);
      m.set(r.slug, (m.get(r.slug) ?? 0) + r.n);
    }
    const value = { total: b.results.reduce((sum, x) => sum + x.n, 0), brands: b.results, byGroup };
    kept = { at: now, db, value };
    return value;
  } catch {
    return EMPTY;
  }
}

// The catalog's brands joined with the library's: one row per brand slug, `count` = catalog models + library manuals.
export function mergeBrands(catalogBrands, library) {
  const all = new Map(catalogBrands.map((b) => [b.slug, { slug: b.slug, name: b.name, models: b.count, docs: 0 }]));
  for (const b of library.brands) {
    const have = all.get(b.slug);
    if (have) have.docs = b.n; else all.set(b.slug, { slug: b.slug, name: b.name, models: 0, docs: b.n });
  }
  return [...all.values()].map((b) => ({ ...b, count: b.models + b.docs })).sort((a, b) => a.name.localeCompare(b.name));
}

// Per device type: how many manuals in all, and the brands in it (catalog brands by their models, library brands by their manuals).
export function typeSummary(groups, entries, groupOf, library) {
  const out = new Map(groups.map((g) => [g.slug, { count: 0, brands: new Map() }]));
  for (const e of entries) {
    const o = out.get(groupOf(e).slug);
    o.count += 1;
    const b = o.brands.get(e.brandSlug) ?? { slug: e.brandSlug, name: e.brand, count: 0 };
    b.count += 1;
    o.brands.set(e.brandSlug, b);
  }
  const names = new Map(library.brands.map((b) => [b.slug, b.name]));
  for (const [g, m] of library.byGroup) {
    const o = out.get(g);
    if (!o) continue;
    for (const [slug, n] of m) {
      o.count += n;
      const b = o.brands.get(slug) ?? { slug, name: names.get(slug) ?? slug, count: 0 };
      b.count += n;
      o.brands.set(slug, b);
    }
  }
  return out;
}
