// Conformance: every game and site follows docs/design-standard.md. No browser, no network.
// Current violations are listed in design-standard-known.json; a NEW one fails, and a listed one that is fixed (or changed)
// fails until the list is updated (`node scripts/design-standard-check.mjs --write-known`).
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkAll, applyExceptions, compareKnown, ROOT } from './design-standard-check.mjs';

const load = (f) => JSON.parse(readFileSync(join(ROOT, 'scripts', f), 'utf8'));

test('no app adds a design-standard violation beyond the known list, and no fixed one stays listed', () => {
  const exceptions = load('design-standard-exceptions.json').exceptions;
  const current = applyExceptions(checkAll(ROOT), exceptions);
  assert.deepEqual(compareKnown(current, load('design-standard-known.json')), []);
});
