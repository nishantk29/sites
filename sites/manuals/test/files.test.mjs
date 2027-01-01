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

import { findByWords, findTypo, withinOne } from '../src/lib/files.js';

test('one edit away', () => {
  assert.ok(withinOne('wm3400', 'wm3400'));
  assert.ok(withinOne('wm3400', 'wm3040'), 'swap');
  assert.ok(withinOne('wm3400', 'wm3410'), 'one letter');
  assert.ok(withinOne('wm3400', 'wm340'), 'one fewer');
  assert.ok(withinOne('wm340', 'wm3400'), 'one more');
  assert.ok(!withinOne('wm3400', 'wm3999'));
});

test('a model number with one wrong letter still finds it', async () => {
  assert.equal((await findInFiles(load, 'wm3x00cw')).length, 0);
  const { rows } = await findTypo(load, 'wm3x00cw');
  assert.ok(rows.some((r) => r.model === 'WM3400CW'));
  const swapped = await findTypo(load, 'mw3400cw');
  assert.ok(swapped.rows.some((r) => r.model === 'WM3400CW'), 'first two letters swapped');
});

test('plain words: a brand and a kind of device', async () => {
  const byKind = new Map([['lg/laundry', [R[0], R[1]].map((c) => [c[4], c[2], c[1], c[3], 'user-manual', c[8], c[9]])]]);
  const loadBK = async (b, k) => byKind.get(`${b}/${k}`) ?? [];
  const rows = await findByWords(loadBK, 'lg washer 2018');
  assert.deepEqual(rows.map((r) => r.model), ['WM3400CW', 'WM3500CW']);
  assert.deepEqual(await findByWords(loadBK, 'washer'), [], 'no brand, no plain-word search');
  assert.deepEqual(await findByWords(loadBK, 'sony washer'), []);
});

import { readdirSync, mkdtempSync, writeFileSync as wf, readFileSync as rf, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

test('the repo copy builds the same files as the full list', () => {
  const dir = mkdtempSync(join(tmpdir(), 'lib-'));
  const list = join(dir, 'list.tsv');
  wf(list, R.map((c) => c.join('\t')).join('\n') + '\n');
  execFileSync('node', ['import/compact-list.mjs', list, join(dir, 'data')]);
  execFileSync('node', ['import/build-files.mjs', list, join(dir, 'a')]);
  execFileSync('node', ['import/build-files.mjs', join(dir, 'data'), join(dir, 'b')]);
  for (const f of readdirSync(join(dir, 'a', 's')).map((x) => 's/' + x)) assert.equal(rf(join(dir, 'a', f), 'utf8'), rf(join(dir, 'b', f), 'utf8'), f);
  assert.match(rf(join(dir, 'data', 'lg.tsv'), 'utf8'), /^#\tLG\n/);
  assert.match(rf(join(dir, 'data', 'lg.tsv'), 'utf8'), /~/, 'an Internet Archive address is kept as its name');
  rmSync(dir, { recursive: true, force: true });
});
