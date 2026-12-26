import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SOURCES } from '../scripts/sources.mjs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('the refresh downloads every file the build reads', () => {
  const have = Object.entries(SOURCES).flatMap(([k, v]) => v.files.map((f) => `${k}/${f}`));
  for (const s of ['build-data', 'fixtures', 'due']) for (const [, f] of read(`../scripts/${s}.mjs`).matchAll(/'((?:results|nightly)\/[^']+\.csv)'/g)) assert.ok(have.includes(f), f);
});

test('the refresh merges only after the tests and the required check, and never touches main directly', () => {
  const w = read('../../../.github/workflows/over-the-line-refresh.yml'), at = (s) => { const i = w.indexOf(s); assert.ok(i > 0, s); return i; };
  assert.ok(at('npm test') < at('gh pr create') && at('gh pr create') < at('check_name=test') && at('check_name=test') < at('gh pr merge'));
  assert.match(w, /schedule:/);
  assert.doesNotMatch(w, /push[^\n]*\bmain\b|--force|--admin/);
});
