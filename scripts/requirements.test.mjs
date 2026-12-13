// The requirements ledger (scripts/requirements.mjs): the real ledger is valid and its view is current, and the checks catch
// a missing status, a missing check path, a bad id and a stale view.
import assert from 'node:assert/strict';
import test from 'node:test';
import { add, check, counts, load, render, validate } from './requirements.mjs';

const good = { entries: [{ id: 'R-001', rule: 'r', source: 's', scope: 'all', check: 'scripts/requirements.mjs', status: 'enforced', note: '' }] };

test('the real ledger is valid and docs/requirements.md is current (npm run build-requirements if not)', () => {
  assert.deepEqual(check().problems, []);
});

test('the ledger covers the standing rules: at least 40 entries, and every status is used', () => {
  const data = load();
  assert.ok(data.entries.length >= 40);
  const c = counts(data);
  assert.ok(c.enforced > 0 && c.manual > 0 && c.gap > 0);
});

test('a valid entry passes', () => assert.deepEqual(validate(good), []));

test('an entry with no status fails', () => {
  const e = { ...good.entries[0] }; delete e.status;
  assert.match(validate({ entries: [e] }).join(), /status is required/);
});

test('an enforced entry whose check path does not exist fails', () => {
  assert.match(validate({ entries: [{ ...good.entries[0], check: 'scripts/nope.mjs' }] }).join(), /does not exist/);
  assert.match(validate({ entries: [{ ...good.entries[0], check: null }] }).join(), /needs a check path/);
});

test('bad id, duplicate id and unknown status fail', () => {
  assert.match(validate({ entries: [{ ...good.entries[0], id: 'X1' }] }).join(), /id must look like/);
  assert.match(validate({ entries: [good.entries[0], good.entries[0]] }).join(), /duplicate/);
  assert.match(validate({ entries: [{ ...good.entries[0], status: 'done' }] }).join(), /status must be one of/);
});

test('a gap is listed in the generated view and counted', () => {
  const data = { entries: [{ ...good.entries[0], status: 'gap', check: null, rule: 'Unchecked thing' }] };
  assert.deepEqual(validate(data), []);
  assert.match(render(data), /1 gap/);
  assert.match(render(data), /## Gaps\n\n- \*\*R-001\*\* \(all\) Unchecked thing/);
});

test('add gives the next id, and defaults to gap without a check and enforced with one', () => {
  const a = add(good, { rule: 'x', source: 'y' });
  assert.equal(a.entries[1].id, 'R-002');
  assert.equal(a.entries[1].status, 'gap');
  assert.equal(add(good, { rule: 'x', source: 'y', check: 'scripts/requirements.mjs' }).entries[1].status, 'enforced');
});
