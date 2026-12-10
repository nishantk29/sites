import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prepare, search, suggest } from '../src/lib/search.js';
import { buildCatalog } from '../scripts/build-catalog.mjs';

const raw = [
  { brand: 'Pioneer DJ', model: 'DDJ-FLX4', aliases: ['DDJ FLX4'], category: 'DJ controller', docs: [{ type: 'user-manual', lang: 'en', url: 'https://example.com/a.pdf' }] },
  { brand: 'Pioneer DJ', model: 'DDJ-FLX6', category: 'DJ controller', docs: [{ type: 'user-manual', lang: 'en', url: 'https://example.com/b.pdf' }] },
  { brand: 'Sony', model: 'WH-1000XM5', category: 'Headphones', docs: [{ type: 'user-manual', lang: 'en', url: 'https://example.com/c.pdf' }] },
  { brand: 'Sony', model: 'WH-1000XM4', category: 'Headphones', docs: [{ type: 'user-manual', lang: 'en', url: 'https://example.com/d.pdf' }] },
];
const { entries } = buildCatalog(raw);
const p = prepare(entries);
const names = (q) => search(p, q).map((e) => e.model);

test('model numbers match however they are typed', () => {
  for (const q of ['DDJ-FLX4', 'ddj flx4', 'ddjflx4', 'DDJ_FLX4', 'pioneer dj ddj flx4', 'flx4']) assert.equal(names(q)[0], 'DDJ-FLX4', q);
});

test('an exact model beats a partial one', () => {
  assert.equal(names('WH-1000XM5')[0], 'WH-1000XM5');
  assert.deepEqual(names('wh-1000xm5'), ['WH-1000XM5']);
});

test('a brand lists its models; a category finds its models', () => {
  assert.equal(names('sony').length, 2);
  assert.equal(names('headphones').length, 2);
});

test('all words must match, so a wrong model never slips in', () => {
  assert.deepEqual(names('sony flx4'), []);
  assert.deepEqual(names(''), []);
  assert.deepEqual(names('   '), []);
});

test('suggest offers close names for a typo, and nothing for noise', () => {
  assert.equal(suggest(p, 'DDJ-FXL4')[0]?.model, 'DDJ-FLX4');
  assert.deepEqual(suggest(p, 'zzzzzz'), []);
});

test('the catalog build rejects bad data', () => {
  const bad = buildCatalog([
    { brand: 'A', model: 'B', docs: [{ type: 'user-manual', url: 'http://insecure.example/a.pdf' }] },
    { brand: 'A', model: 'C', docs: [{ type: 'nonsense', url: 'https://example.com/a.pdf' }] },
    { brand: 'D', model: 'E', docs: [] },
    { brand: 'F', model: 'G', docs: [{ type: 'user-manual', url: 'https://example.com/a.pdf' }] },
    { brand: 'F', model: 'G', docs: [{ type: 'user-manual', url: 'https://example.com/a.pdf' }] },
  ]);
  assert.equal(bad.entries.length, 1);
  // A and C each report the bad doc and then "no usable documents"; D reports the empty list; the second F/G is a duplicate.
  assert.equal(bad.errors.length, 6);
  assert.ok(bad.errors.some((e) => /must be https/.test(e)));
  assert.ok(bad.errors.some((e) => /unknown doc type/.test(e)));
  assert.ok(bad.errors.some((e) => /duplicate/.test(e)));
});

test('two docs of the same type and language get different slugs', () => {
  const { entries: e } = buildCatalog([
    { brand: 'A', model: 'B', docs: [
      { type: 'user-manual', lang: 'en', url: 'https://example.com/1.pdf' },
      { type: 'user-manual', lang: 'en', url: 'https://example.com/2.pdf' },
    ] },
  ]);
  assert.deepEqual(e[0].docs.map((d) => d.slug), ['user-manual-en', 'user-manual-en-2']);
});
