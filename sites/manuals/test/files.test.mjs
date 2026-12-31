import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findInFiles, findNearInFiles } from '../src/lib/files.js';
import { findInLibrary, findNear } from '../src/lib/library.js';
import { shardsFrom } from '../import/build-files.mjs';

const R = [
  ['lg/wm3400cw|manual|ia', 'LG', 'lg', 'WM3400CW', 'wm3400cw', 'Kitchen and laundry', 'user-manual', 'x', 'ia', 'https://archive.org/details/lg-wm3400cw'],
  ['lg/wm3500cw|manual|ia', 'LG', 'lg', 'WM3500CW', 'wm3500cw', 'Kitchen and laundry', 'user-manual', 'x', 'ia', 'https://archive.org/details/lg-wm3500cw'],
  ['roland/tr808|service|ia', 'Roland', 'roland', 'TR-808', 'tr808', 'Audio and DJ', 'service-manual', 'x', 'ia', 'https://archive.org/details/roland-tr808'],
  ['sony/tr808|manual|ia', 'Sony', 'sony', 'TR808', 'tr808', 'Audio and DJ', 'user-manual', 'x', 'ia', 'https://archive.org/details/sony-tr808'],
  ['sony/wh1000xm5|manual|ia', 'Sony', 'sony', 'WH-1000XM5', 'wh1000xm5', 'Audio and DJ', 'user-manual', 'x', 'ia', 'https://archive.org/details/sony-wh1000xm5'],
].map((c) => [c[0], c[1], c[2], c[3], c[4], c[5], c[6], c[7], c[8], c[9]]);
const shards = shardsFrom(R.map((c) => c.join('\t')));
const load = async (s) => shards.get(s) ?? [];
// The same data as the database would hold it, to ask the old search the same questions.
const db = { prepare: () => ({ bind: (key, hi, brand) => ({ all: async () => ({ results: R.filter((c) => c[4] >= key && c[4] < hi && (!brand || c[2] === brand)).sort((a, b) => (a[4] < b[4] ? -1 : a[4] > b[4] ? 1 : a[0] < b[0] ? -1 : 1)).map((c) => ({ brand: c[1], model: c[3], kind: c[6], title: `${c[1]} ${c[3]} ${c[6] === 'user-manual' ? 'user manual' : 'service and repair'}`, source: c[8], url: c[9] })) }) }) }) };

const same = (a, b) => assert.deepEqual(a.map((r) => [r.brand, r.model, r.kind, r.url]), b.map((r) => [r.brand, r.model, r.kind, r.url]));

for (const q of ['wm3400cw', 'lg wm3', 'tr 808', 'roland tr-808', 'sony tr808', 'wh-1000xm5', 'nothing99']) {
  test(`files give the database's answer for "${q}"`, async () => {
    same(await findInFiles(load, q), await findInLibrary(db, q));
  });
}

test('half-typed numbers fall back the same way', async () => {
  const a = await findNearInFiles(load, 'wm3400cx');
  const b = await findNear(db, 'wm3400cx');
  assert.equal(a.tried, b.tried);
  same(a.rows, b.rows);
  assert.ok(a.rows.length);
});

test('a title is rebuilt from brand, model and kind', async () => {
  const [r] = await findInFiles(load, 'wm3400cw');
  assert.match(r.title, /^LG WM3400CW /);
});
