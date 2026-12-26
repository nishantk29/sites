// The requirements ledger (scripts/requirements.mjs): the real ledger is valid and its view is current, and the checks catch
// a missing status, a missing check path, a bad id and a badly named file.
import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { LAST_NUMBERED, add, check, counts, load, render, root, validate } from './requirements.mjs';

const good = { entries: [{ id: 'R-001', rule: 'r', source: 's', scope: 'all', check: 'scripts/requirements.mjs', status: 'enforced', note: '' }] };
good.entries[0].file = '2026-12-01-a-rule.json';

test('the real ledger is valid', () => {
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
  assert.match(validate({ entries: [{ ...good.entries[0], id: 'X1' }] }).join(), /file name is its id/);
  assert.match(validate({ entries: [good.entries[0], good.entries[0]] }).join(), /duplicate/);
  assert.match(validate({ entries: [{ ...good.entries[0], status: 'done' }] }).join(), /status must be one of/);
});

test('a gap is listed in the generated view and counted', () => {
  const data = { entries: [{ ...good.entries[0], status: 'gap', check: null, rule: 'Unchecked thing' }] };
  assert.deepEqual(validate(data), []);
  assert.match(render(data), /1 gap/);
  assert.match(render(data), /## Gaps\n\n- \*\*R-001\*\* \(all\) Unchecked thing/);
});

test('a new rule is named by date and a few words, never the next number', () => {
  const a = add(good, { rule: "Don't leave English on a translated page, ever", source: 'y', date: '2026-12-26' });
  const e = a.entries[1];
  assert.equal(e.file, '2026-12-26-dont-leave-english-on-a-translated.json');
  assert.equal(e.id, e.file.slice(0, -5));
  assert.equal(e.status, 'gap');
  assert.equal(add(good, { rule: 'x', source: 'y', check: 'scripts/requirements.mjs' }).entries[1].status, 'enforced');
  // Two rules that start alike still get their own files.
  const two = add(a, { rule: "Don't leave English on a translated map", source: 'y', date: '2026-12-26' });
  assert.equal(two.entries[2].file, '2026-12-26-dont-leave-english-on-a-translated-map.json');
  assert.deepEqual(validate(two), []);
});

test('a numbered id on a new rule fails, and so does a badly named file', () => {
  const late = `R-${LAST_NUMBERED + 1}`;
  assert.match(validate({ entries: [{ ...good.entries[0], id: late }] }).join(), /file name is its id/);
  assert.match(validate({ entries: [{ ...good.entries[0], file: 'rule.json' }] }).join(), /date and a few words/);
});

test('docs/requirements.md is built, not committed', () => {
  const tracked = execFileSync('git', ['ls-files', 'docs/requirements.md', 'docs/requirements.json'], { cwd: root, encoding: 'utf8' });
  assert.equal(tracked, '');
});
