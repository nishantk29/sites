// The starter clues and the dealer: shape, originality guards, and the trademark word.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validCategory, validFinal, clean, deal, LIMITS } from '../public/js/content.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const starter = JSON.parse(readFileSync(join(ROOT, 'public/data/categories.json'), 'utf8'));

test('at least 12 starter categories, each with 5 clues, and at least 3 final clues', () => {
  assert.ok(starter.categories.length >= 12);
  assert.ok(starter.finals.length >= 3);
  for (const c of starter.categories) assert.ok(validCategory(c), c.name);
  for (const f of starter.finals) assert.ok(validFinal(f), f.category);
  assert.equal(new Set(starter.categories.map((c) => c.name)).size, starter.categories.length, 'names are unique');
});
test('no clue gives away its own answer, and no two clues share text', () => {
  const seen = new Set();
  for (const c of starter.categories) for (const x of c.clues) {
    assert.ok(!seen.has(x.q), x.q); seen.add(x.q);
    if (x.a.length > 4 && !/^\d+$/.test(x.a)) assert.ok(!x.q.toLowerCase().includes(x.a.toLowerCase()), `${c.name}: ${x.q}`);
    assert.ok(x.q.length <= LIMITS.q && x.a.length <= LIMITS.a);
  }
});
test('the trademarked show name appears nowhere in the game, its docs or its tests data', () => {
  const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return f === 'node_modules' || f === '.wrangler' ? [] : statSync(p).isDirectory() ? walk(p) : /\.(js|mjs|json|html|css|md|jsonc|webmanifest|svg)$/.test(f) ? [p] : []; });
  const banned = new RegExp(['jeo', 'pardy'].join(''), 'i'); // spelled in two halves so this file stays clean
  for (const f of walk(ROOT)) assert.doesNotMatch(readFileSync(f, 'utf8'), banned, f.replace(ROOT, ''));
});
test('deal: 6 distinct categories per round, one final, repeatable by seed, and a clear error when the pool is short', () => {
  const d = deal(starter.categories, starter.finals, { rounds: 2, seed: 3 });
  const names = d.boards.flat().map((c) => c.name);
  assert.equal(names.length, 12); assert.equal(new Set(names).size, 12);
  assert.deepEqual(deal(starter.categories, starter.finals, { rounds: 2, seed: 3 }), d);
  assert.match(deal(starter.categories.slice(0, 11), starter.finals, { rounds: 2 }).error, /at least 12/);
  assert.equal(deal(starter.categories.slice(0, 6), starter.finals, { rounds: 1 }).boards.length, 1);
  assert.match(deal(starter.categories, [], {}).error, /final/);
});
test('clean: trims, drops extra fields, and discards anything that is not a full category', () => {
  const got = clean({ categories: [{ name: '  A  b ', clues: Array.from({ length: 5 }, () => ({ q: ' q ', a: ' a ', x: 1 })), z: 1 }, { name: 'short', clues: [{ q: 'a', a: 'b' }] }, null], finals: [{ category: 'F', q: 'q', a: 'a' }, { category: '', q: 'q', a: 'a' }] });
  assert.equal(got.categories.length, 1); assert.equal(got.categories[0].name, 'A b'); assert.deepEqual(Object.keys(got.categories[0]), ['name', 'clues']);
  assert.equal(got.finals.length, 1);
  assert.deepEqual(clean(null), { categories: [], finals: [] });
});
