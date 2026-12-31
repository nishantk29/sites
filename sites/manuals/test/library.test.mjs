import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { parseQuery, findInLibrary, titleFor, brandDocs } from '../src/lib/library.js';
import { libraryDirectory, mergeBrands, typeSummary, groupForLibraryType } from '../src/lib/directory.js';
import { GROUPS, groupOf } from '../src/groups.js';
import { findNear } from '../src/lib/library.js';
import { kindSummary } from '../src/lib/directory.js';
import { kindBySlug, kindOfCategory, KINDS } from '../src/lib/kinds.js';
import { libraryResults, readPage } from '../src/library-pages.js';
import { kindQuery } from '../src/lib/kind-query.js';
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
const add = (d, model, key, url) => d.db.prepare('INSERT INTO docs (id, brand, brand_slug, model, model_key, type, kind, title, source, url) VALUES (?,?,?,?,?,?,?,?,?,?)').run(url, 'Roland', 'roland', model, key, 'Audio and DJ', 'user-manual', `Roland ${model} user manual`, 'internet-archive', url);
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

test('the directory joins catalog and library by brand and type, and a brand lists its manuals by id range', async () => {
  const d = d1();
  assert.equal((await libraryDirectory(d, { fresh: true })).total, 0);
  const put = (id, brand, slug, type, url) => d.db.prepare('INSERT INTO docs (id, brand, brand_slug, model, model_key, type, kind, title, source, url) VALUES (?,?,?,?,?,?,?,?,?,?)').run(id, brand, slug, 'M', 'm', type, 'user-manual', `${brand} ${id}`, 'internet-archive', url);
  for (let i = 0; i < 3; i += 1) put(`sony/m${i}|user-manual|internet-archive`, 'Sony', 'sony', 'TVs and video', `https://archive.org/details/s${i}`);
  put('sonyx/m|user-manual|internet-archive', 'Sonyx', 'sonyx', 'Everything else', 'https://archive.org/details/x');
  d.db.exec(readFileSync(new URL('../db/stats.sql', import.meta.url), 'utf8'));
  const lib = await libraryDirectory(d, { fresh: true });
  assert.equal(lib.total, 4);
  const merged = mergeBrands([{ slug: 'sony', name: 'Sony', count: 2 }, { slug: 'zed', name: 'Zed', count: 1 }], lib);
  assert.deepEqual(merged.map((b) => [b.slug, b.count]), [['sony', 5], ['sonyx', 1], ['zed', 1]]);
  const catalog = [{ brandSlug: 'sony', brand: 'Sony', category: 'OLED TV' }];
  const types = typeSummary(GROUPS, catalog, groupOf, lib);
  assert.equal(types.get('tv').count, 4);
  assert.equal(types.get('other').count, 1);
  assert.equal(groupForLibraryType('Furniture'), 'furniture');
  assert.equal(groupForLibraryType('Something new'), 'other');
  const first = await brandDocs(d, 'sony', '', 2);
  assert.equal(first.rows.length, 2);
  assert.ok(first.next);
  const rest = await brandDocs(d, 'sony', first.next, 2);
  assert.equal(rest.rows.length, 1);
  assert.equal(rest.next, '');
});

test('the home page shows the one directory; a catalog result lists library files', async () => {
  const { home, results, brandPage } = await import('../src/render.js');
  const lib = { total: 56138, brands: [{ name: 'Sony', slug: 'sony', n: 8152 }], byGroup: new Map([['tv', new Map([['sony', 8152]])]]) };
  const types = typeSummary(GROUPS, [], groupOf, lib);
  const page = home({ entries: [], brands: [{ slug: 'sony', name: 'Sony', count: 8152 }], library: lib, types });
  assert.match(page.hero, /56,138 manuals from 1 brands/);
  assert.match(page.body, /8,152 manuals/);
  assert.doesNotMatch(page.body, /More from the Internet Archive/);
  const r = results({ q: 'x', hits: [{ brand: 'B', brandSlug: 'b', model: 'M', modelSlug: 'm', type: 'TV', docs: [] }], suggestions: [], library: [{ url: 'https://archive.org/details/abc', title: 'B M manual' }] });
  assert.match(r.body, /href="\/read\/abc"/);
  const b = brandPage({ name: 'Sony', slug: 'sony', models: [], docs: 3, library: { rows: [{ url: 'https://archive.org/details/s0', title: 'Sony A', kind: 'user-manual' }], next: 'sony/m1', after: '' } });
  assert.match(b.body, /href="\/read\/s0"/);
  assert.match(b.body, /Internet Archive scan/);
  assert.match(b.body, /href="\/b\/sony\?after=sony%2Fm1"/);
});

test('a half-typed or slightly wrong model number finds the nearest ones and says what it matched', async () => {
  const d = d1();
  add(d, 'TR-808', 'tr808', 'https://archive.org/details/a');
  assert.equal((await findNear(d, 'roland tr8088')).tried, 'TR808');
  assert.equal((await findNear(d, 'roland tr8088')).rows.length, 1);
  assert.equal((await findNear(d, 'roland zz9999')).rows.length, 0);
  const none = await (await libraryResults('zz9999', { db: d, fetchFn: archive([]) })).text();
  assert.match(none, /Where is the model number\?/);
  const near = await (await libraryResults('roland tr8088', { db: d, fetchFn: archive([]) })).text();
  assert.match(near, /Close to what you typed/);
  assert.match(near, /start with TR808/);
});

test('kinds: the group lists its kinds by size with the unsorted rest last, and a brand narrows to one kind', async () => {
  const d = d1();
  const put = (id, slug, type, device) => d.db.prepare('INSERT INTO docs (id, brand, brand_slug, model, model_key, type, kind, title, source, url, device) VALUES (?,?,?,?,?,?,?,?,?,?,?)').run(id, 'B', slug, 'M', 'm', type, 'user-manual', id, 'internet-archive', `https://archive.org/details/${id}`, device);
  put('b/1', 'b', 'Kitchen and laundry', 'dishwashers'); put('b/2', 'b', 'Kitchen and laundry', 'dishwashers'); put('b/3', 'b', 'Kitchen and laundry', 'laundry');
  put('b/4', 'b', 'Kitchen and laundry', null); put('c/1', 'c', 'Kitchen and laundry', 'dishwashers');
  d.db.exec(readFileSync(new URL('../db/stats.sql', import.meta.url), 'utf8'));
  const lib = await libraryDirectory(d, { fresh: true });
  const kinds = kindSummary('kitchen', [{ brandSlug: 'x', brand: 'X', category: 'Espresso Machine' }], groupOf, lib, (e) => kindOfCategory(e.category));
  assert.deepEqual(kinds.map((k) => [k.slug, k.count]), [['dishwashers', 3], ['espresso-machine', 1], ['laundry', 1], ['', 1]]);
  assert.equal(kinds[0].brands.size, 2);
  assert.equal((await brandDocs(d, 'b', '', 50, 'dishwashers')).rows.length, 2);
  assert.equal((await brandDocs(d, 'b', '', 50, '')).rows.length, 1);
  assert.equal((await brandDocs(d, 'b', '', 50)).rows.length, 4);
  assert.equal(kindBySlug('dishwashers').group, 'kitchen');
  for (const [slug, , group, tip] of KINDS) assert.ok(GROUPS.some((g) => g.slug === group) && tip.length > 10, slug);
});

test('a brand lists one line per model, with the model\'s other documents under it, and nothing is dropped', async () => {
  const d = d1();
  const put = (id, kind, n) => d.db.prepare('INSERT INTO docs (id, brand, brand_slug, model, model_key, type, kind, title, source, url) VALUES (?,?,?,?,?,?,?,?,?,?)').run(id, 'Aiwa', 'aiwa', 'M', 'm', 'Audio and DJ', kind, `Aiwa ${n} ${kind}`, 'internet-archive', `https://archive.org/details/${n}-${kind}`);
  put('aiwa/a00|service-manual|internet-archive', 'service-manual', 'a00');
  put('aiwa/a00|user-manual|internet-archive', 'user-manual', 'a00');
  put('aiwa/a00|spec-sheet|internet-archive', 'spec-sheet', 'a00');
  for (let i = 2; i <= 60; i += 1) put(`aiwa/a${String(i).padStart(2, '0')}|user-manual|internet-archive`, 'user-manual', `a${i}`);
  const first = await brandDocs(d, 'aiwa', '', 50);
  assert.equal(first.rows.length, 50);
  assert.equal(first.rows[0].kind, 'user-manual');
  assert.deepEqual(first.rows[0].also.map((x) => x.kind).sort(), ['service-manual', 'spec-sheet']);
  const rest = await brandDocs(d, 'aiwa', first.next, 50);
  assert.equal(first.rows.length + rest.rows.length, 60);
  assert.equal(rest.next, '');
});

test('a brand and a kind of device, in either order, is understood; a model number is left to the search', () => {
  const brands = [{ name: 'Samsung', slug: 'samsung' }, { name: 'Pioneer DJ', slug: 'pioneer-dj' }];
  assert.deepEqual(kindQuery(brands, 'samsung tv'), { brand: 'samsung', kind: 'televisions' });
  assert.deepEqual(kindQuery(brands, 'TVs Samsung'), { brand: 'samsung', kind: 'televisions' });
  assert.deepEqual(kindQuery(brands, 'pioneer dj mixer manual'), { brand: 'pioneer-dj', kind: 'pro-audio' });
  assert.deepEqual(kindQuery(brands, 'washing machine'), { brand: null, kind: 'laundry' });
  for (const q of ['samsung', 'samsung l100', 'samsung tv ue40', 'nobody tv', '']) assert.equal(kindQuery(brands, q), null, q);
  for (const word of ['tv', 'camera', 'fridge', 'router', 'vacuum']) assert.ok(kindBySlug(kindQuery([], word).kind), word);
});

test('an archive title that is a file name reads as words', async () => {
  const id = `samsung_le37m86_${'le40m86_'.repeat(20)}`;
  const text = await (await libraryResults('zzq 1', { db: null, theme: null, fetchFn: archive([{ identifier: 'x', title: id }]) })).text();
  const title = /href="\/read\/x">([^<]*)</.exec(text)?.[1];
  assert.match(title, /^samsung le37m86 le40m86/);
  assert.ok(title.length <= 91, title);
});

test('the reading page keeps room for page one and says so when it cannot load', async () => {
  const d = d1();
  add(d, 'TR-808', 'tr808', 'https://archive.org/details/a');
  const text = await (await readPage('a', { db: d, theme: null })).text();
  assert.match(text, /class="first-page__missing" hidden/);
  assert.match(text, /src="\/read\.js"/);
  assert.match(readFileSync(new URL('../public/library.css', import.meta.url), 'utf8'), /aspect-ratio:3\/4/);
});

// The free database allows 5 million row reads a day for the whole account, so how many rows a query may read is a
// rule. A fake that records the SQL and what it was asked for holds these.
function recording() {
  const seen = [];
  const run = (sql, args) => { seen.push({ sql, args }); return { results: [] }; };
  return { seen, prepare: (sql) => ({ all: async () => run(sql, []), bind: (...args) => ({ all: async () => run(sql, args), first: async () => null }) }) };
}

test('a kind list stops reading at the number the stats table gives for it', async () => {
  const d = recording();
  await brandDocs(d, 'rare-brand', '', 50, 'cameras', 3);
  assert.equal(d.seen.at(-1).args.at(-2), 3, 'asks for exactly the known 3, not 80');
  const all = recording();
  await brandDocs(all, 'rare-brand-2', '', 50, null, 0);
  assert.equal(all.seen.at(-1).args[2], 80);
});

test('a model search sorts in index order so it can stop at its first rows', async () => {
  const d = recording();
  await findInLibrary(d, 'wd1234');
  await findNear(d, 'wd1234');
  assert.ok(d.seen.length >= 2);
  for (const q of d.seen) assert.match(q.sql, /ORDER BY model_key, id LIMIT/);
});
