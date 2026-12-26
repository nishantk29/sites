// scripts/layout-ci.mjs: what counts as a new fault, which pages are opened, and that the list holds real apps only.
import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { compare, keyOf, pagesFor } from './layout-ci.mjs';

const ROOT = join(import.meta.dirname, '..');

test('a fault keeps its key when only its pixel count differs', () => {
  assert.equal(keyOf('/', 'sideways scroll', 'page is 12px wider than the screen'), keyOf('/', 'sideways scroll', 'page is 9px wider than the screen'));
});

test('a new fault and a fixed one that is still listed are both reported', () => {
  assert.deepEqual(compare(['a', 'b'], ['b', 'c']), { fresh: ['a'], gone: ['c'] });
});

test('a game opens its home and How to play; a site opens its listed pages', () => {
  assert.deepEqual(pagesFor('games/hearts', {}), ['/', '/help']);
  assert.deepEqual(pagesFor('sites/x', { 'sites/x': ['/a'] }), ['/a']);
});

test('the known list names only apps that exist', () => {
  for (const app of Object.keys(JSON.parse(readFileSync(join(ROOT, 'scripts/layout-known.json'), 'utf8')).apps)) assert.ok(existsSync(join(ROOT, app, 'wrangler.jsonc')), app);
});

test('CI runs the layout check and the merge waits for it', () => {
  const ci = readFileSync(join(ROOT, '.github/workflows/ci.yml'), 'utf8');
  assert.match(ci, /node scripts\/layout-ci\.mjs/);
  assert.match(ci, /needs: \[plan, quick, checks, rendered, layout, /);
});
