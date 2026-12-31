// One directory over both sources: the catalog (maker's own PDFs, in src/generated/catalog.js) and the imported
// Internet Archive library (db/schema.sql). The library's own device types are sorted into the catalog's types here, and
// brands are joined by slug, so a brand and a type each show up once.
//
// A page must not scan the library, so everything here reads two small tables the loading job rewrites after each batch
// (brand_stats, type_stats; db/stats.sql). The result is kept in the Worker for a few minutes.

const TYPE_TO_GROUP = {
  Vehicle: 'cars',
  'Power Tool': 'tools',
  'Lawn Mower': 'tools',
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

// An hour: the stats tables only change when the nightly job rewrites them, and each cold read costs about 1,300 free daily row reads.
const TTL_MS = 60 * 60 * 1000;
let kept = null;

// The catch-all kind of a group goes after the specific ones.
const GENERAL = 'kitchen-appliances';
export const EMPTY = { total: 0, brands: [], byGroup: new Map(), byKind: new Map(), brandKinds: new Map() };

// The three small stats tables, as plain rows. Kept at the edge for three hours, shared by every worker copy in the
// data centre: a cold copy otherwise reads about 3,000 rows, and many copies start cold under a crawler.
async function statsRows(db, fresh) {
  const cache = fresh ? null : globalThis.caches?.default;
  const at = new Request('https://manuals-cache.invalid/directory');
  const hit = await cache?.match(at).catch(() => null);
  if (hit) return hit.json();
  const [b, t, k] = await Promise.all([
    db.prepare('SELECT brand AS name, brand_slug AS slug, n FROM brand_stats ORDER BY brand COLLATE NOCASE').all(),
    db.prepare('SELECT type, brand_slug AS slug, n FROM type_stats').all(),
    // Not there yet on a database from before the kinds: the group pages then show no kinds.
    db.prepare('SELECT type, device, brand_slug AS slug, n FROM device_stats').all().catch(() => ({ results: [] })),
  ]);
  const rows = { b: b.results, t: t.results, k: k.results };
  try { await cache?.put(at, new Response(JSON.stringify(rows), { headers: { 'cache-control': 'public, max-age=10800' } })); } catch {}
  return rows;
}

// { total, brands: [{ slug, name, n }], byGroup: Map(group slug -> Map(brand slug -> n)) }, or EMPTY when there is no library.
export async function libraryDirectory(db, { now = Date.now(), fresh = false } = {}) {
  if (!db) return EMPTY;
  if (!fresh && kept && now - kept.at < TTL_MS && kept.db === db) return kept.value;
  try {
    const { b, t, k } = await statsRows(db, fresh);
    // group slug -> kind slug ('' = not sorted into a kind) -> brand slug -> n; and brand slug -> [{ group, device, n }]
    const byKind = new Map(), brandKinds = new Map();
    for (const r of k) {
      const g = groupForLibraryType(r.type);
      const kinds = byKind.get(g) ?? new Map();
      const brands = kinds.get(r.device) ?? new Map();
      brands.set(r.slug, (brands.get(r.slug) ?? 0) + r.n);
      kinds.set(r.device, brands);
      byKind.set(g, kinds);
      const mine = brandKinds.get(r.slug) ?? [];
      mine.push({ group: g, device: r.device, n: r.n });
      brandKinds.set(r.slug, mine);
    }
    const byGroup = new Map();
    for (const r of t) {
      const g = groupForLibraryType(r.type);
      if (!byGroup.has(g)) byGroup.set(g, new Map());
      const m = byGroup.get(g);
      m.set(r.slug, (m.get(r.slug) ?? 0) + r.n);
    }
    const value = { total: b.reduce((sum, x) => sum + x.n, 0), brands: b, byGroup, byKind, brandKinds };
    kept = { at: now, db, value };
    return value;
  } catch {
    // The database refused (its free daily reads ran out, say): the last good copy is better than an empty library.
    return kept && kept.db === db ? kept.value : EMPTY;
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

// A group's kinds, biggest first, with the not-yet-sorted rest last. Each: { slug, label, count, brands: Map(slug -> { slug, name, count }) }.
// Catalog models count under the kind of their category, library manuals under the kind stored on the row.
export function kindSummary(group, entries, groupOf, library, kindOf = () => null) {
  const names = new Map(library.brands.map((b) => [b.slug, b.name]));
  const out = new Map();
  const add = (kind, slug, name, n) => {
    const k = out.get(kind) ?? { slug: kind, count: 0, brands: new Map() };
    k.count += n;
    const b = k.brands.get(slug) ?? { slug, name, count: 0 };
    b.count += n;
    k.brands.set(slug, b);
    out.set(kind, k);
  };
  for (const e of entries) if (groupOf(e).slug === group) add(kindOf(e) ?? '', e.brandSlug, e.brand, 1);
  for (const [kind, brands] of library.byKind.get(group) ?? []) for (const [slug, n] of brands) add(kind, slug, names.get(slug) ?? slug, n);
  return [...out.values()].sort((a, b) => (a.slug === '') - (b.slug === '') || (a.slug === GENERAL) - (b.slug === GENERAL) || b.count - a.count);
}
