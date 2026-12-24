import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { parseQuery, findInLibrary, titleFor, libraryStats, brandDocs } from '../src/lib/library.js';
import { libraryResults, readPage } from '../src/library-pages.js';
import { toSql } from '../import/sync.mjs';

// D1's shape over Node's own SQLite.
function d1() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  return {
    db,
    prepare: (sql) => ({ all: async () => ({ results: db.prepare(sql).all() }), bind: (...args) => ({ all: async () => ({ results: db.prepare(sql).all(...args) }), first: async () => db.prepare(sql).get(...args) ?? null }) }),
  };
}
const add = (d, model, key, url) => d.db.prepare('INSERT INTO docs VALUES (?,?,?,?,?,?,?,?,?,?)').run(url, 'Roland', 'roland', model, key, 'Audio and DJ', 'user-manual', `Roland ${model} user manual`, 'internet-archive', url);
const archive = (docs) => async () => ({ ok: true, json: async () => ({ response: { docs } }) });

test('a model number finds its manuals, with or without the brand', async () => {
  const d = d1();
  add(d, 'TR-808', 'tr808', 'https://archive.org/details/a');
  assert.deepEqual(parseQuery('Roland TR 808 manual'), { brand: 'roland', keys: ['tr808', '808'] });
  assert.equal((await findInLibrary(d, 'roland tr-808')).length, 1);
  assert.equal((await findInLibrary(d, 'sony tr-808')).length, 0);
  assert.equal(await titleFor(d, 'https://archive.org/details/a'), 'Roland TR-808 user manual');
});

test('results link to the reading page; an empty library says so and still gives places to look', async () => {
  const d = d1();
  add(d, 'TR-808', 'tr808', 'https://archive.org/details/a');
  assert.match(await (await libraryResults('tr-808', { db: d, theme: null, fetchFn: archive([]) })).text(), /href="\/read\/a"/);
  const none = await (await libraryResults('2019 honda civic', { db: null, theme: null, fetchFn: archive([]) })).text();
  assert.match(none, /No manual for "2019 honda civic" found/);
  assert.match(none, /owners\.honda\.com/);
});

test('the reading page shows page one first, and only shows manuals', async () => {
  const meta = (collection) => async () => ({ json: async () => ({ result: { title: 'A <b> manual', collection } }) });
  const res = await readPage('abc', { db: null, theme: null, fetchFn: meta(['manuals']) });
  const text = await res.text();
  assert.ok(text.indexOf('/page/n0_w800.jpg') < text.indexOf('<iframe'));
  assert.match(text, /A &lt;b&gt; manual/);
  assert.match(res.headers.get('content-security-policy'), /frame-src https:\/\/archive\.org/);
  assert.equal(await readPage('abc', { db: null, theme: null, fetchFn: meta(['movies']) }), null);
  assert.equal(await readPage('../x', { db: null, theme: null, fetchFn: meta(['manuals']) }), null);
});

test('the sync adds only new rows, within the day and the total, and the database takes them', async () => {
  const products = [{ key: 'sony/x1', brand: 'Sony', model: 'X-1', type: 'Cameras', docs: ['user-manual', 'service-manual', 'quick-start'].map((kind) => ({ kind, source: 'internet-archive', title: "Sony's X-1", url: `https://archive.org/details/${kind}` })) }];
  const lines = toSql(products, new Set(['sony/x1|user-manual|internet-archive']), { perRun: 1 });
  assert.equal(lines.length, 1);
  assert.equal(toSql(products, new Set(['a', 'b']), { total: 2 }).length, 0);
  const d = d1();
  d.db.exec(lines.join('\n'));
  assert.equal((await findInLibrary(d, 'sony x1'))[0].title, "Sony's X-1");
});

test('the home page counts come from brand_stats, and a brand lists its manuals by id range', async () => {
  const d = d1();
  assert.equal(await libraryStats(d), null);
  const put = (id, brand, slug, url) => d.db.prepare('INSERT INTO docs VALUES (?,?,?,?,?,?,?,?,?,?)').run(id, brand, slug, 'M', 'm', 'Everything else', 'user-manual', `${brand} ${id}`, 'internet-archive', url);
  for (let i = 0; i < 3; i += 1) put(`sony/m${i}|user-manual|internet-archive`, 'Sony', 'sony', `https://archive.org/details/s${i}`);
  put('sonyx/m|user-manual|internet-archive', 'Sonyx', 'sonyx', 'https://archive.org/details/x');
  d.db.exec(readFileSync(new URL('../db/stats.sql', import.meta.url), 'utf8'));
  const stats = await libraryStats(d);
  assert.equal(stats.total, 4);
  assert.deepEqual(stats.brands.map((b) => [b.slug, b.n]), [['sony', 3], ['sonyx', 1]]);
  const first = await brandDocs(d, 'sony', '', 2);
  assert.equal(first.rows.length, 2);
  assert.ok(first.next);
  const rest = await brandDocs(d, 'sony', first.next, 2);
  assert.equal(rest.rows.length, 1);
  assert.equal(rest.next, '');
});

test('the home page shows the library size and links each brand; a catalog result lists library files', async () => {
  const { home, results } = await import('../src/render.js');
  const lib = { total: 56138, brands: [{ brand: 'Sony', slug: 'sony', n: 8152 }] };
  const h = home({ entries: [], brands: [], library: lib }).hero;
  assert.match(h, /56,138 manuals from 1 brands/);
  assert.match(home({ entries: [], brands: [], library: lib }).body, /href="\/library\/sony"/);
  assert.doesNotMatch(home({ entries: [], brands: [] }).body, /More from the Internet Archive/);
  const r = results({ q: 'x', hits: [{ brand: 'B', brandSlug: 'b', model: 'M', modelSlug: 'm', type: 'TV', docs: [] }], suggestions: [], library: [{ url: 'https://archive.org/details/abc', title: 'B M manual' }] });
  assert.match(r.body, /href="\/read\/abc"/);
});
