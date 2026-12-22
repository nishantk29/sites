// scripts/regen.mjs: the one command for generated files. Its --check must agree with the per-generator checks, and its
// --resolve must settle the conflicts generated files cause without losing either side's real content.
import assert from 'node:assert/strict';
import test from 'node:test';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { STEPS, mergeRequirements } from './regen.mjs';

const ROOT = join(import.meta.dirname, '..');

test('every generator regen runs exists, and regen --check passes on a clean tree', () => {
  for (const [, script] of STEPS) assert.ok(existsSync(join(ROOT, script)), script);
  const r = spawnSync(process.execPath, ['scripts/regen.mjs', '--check'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('requirements entries appended on both sides are all kept; the branch side is renumbered past main', () => {
  const e = (id, rule) => ({ id, rule, source: 's', scope: 'all', check: null, status: 'gap', note: '' });
  const base = JSON.stringify({ entries: [e('R-001', 'a')] });
  const ours = JSON.stringify({ entries: [e('R-001', 'a'), e('R-002', 'branch rule')] });
  const theirs = JSON.stringify({ entries: [e('R-001', 'a'), e('R-002', 'main rule'), e('R-003', 'main rule 2')] });
  const { text, renumbered } = mergeRequirements(base, ours, theirs);
  const got = JSON.parse(text).entries.map((x) => `${x.id} ${x.rule}`);
  assert.deepEqual(got, ['R-001 a', 'R-002 main rule', 'R-003 main rule 2', 'R-004 branch rule']);
  assert.deepEqual(renumbered, ['R-002 -> R-004']);
});

test('an entry both sides added is kept once', () => {
  const e = (id, rule) => ({ id, rule, source: 's', scope: 'all', check: null, status: 'gap', note: '' });
  const both = JSON.stringify({ entries: [e('R-001', 'same')] });
  assert.equal(JSON.parse(mergeRequirements('{"entries":[]}', both, both).text).entries.length, 1);
});

test('an edit to an old entry survives from either side; the same field changed on both sides is left to a person', () => {
  const e = (id, rule, status = 'gap') => ({ id, rule, status });
  const j = (...entries) => JSON.stringify({ entries });
  const base = j(e('R-001', 'a'), e('R-002', 'b'), e('R-003', 'c'));
  const { text, renumbered, clashes } = mergeRequirements(base,
    j(e('R-001', 'a', 'enforced'), e('R-002', 'b'), e('R-004', 'branch rule')), // edits 1, removes 3, adds 4
    j(e('R-001', 'a reworded'), e('R-002', 'b', 'manual'), e('R-003', 'c'), e('R-004', 'main rule'))); // edits 1 and 2, adds 4
  assert.deepEqual(JSON.parse(text).entries, [e('R-001', 'a reworded', 'enforced'), e('R-002', 'b', 'manual'), e('R-004', 'main rule'), e('R-005', 'branch rule')]);
  assert.deepEqual([renumbered, clashes], [['R-004 -> R-005'], []]);

  const both = mergeRequirements(base, j(e('R-001', 'x'), e('R-002', 'b'), e('R-003', 'c')), j(e('R-001', 'y'), e('R-002', 'b'), e('R-003', 'c')));
  assert.deepEqual([both.text, both.clashes], [null, ['R-001 rule']]);
});

// A repo of its own holding this one's tracked files, as they are in the working tree, on a branch called start.
function repoCopy(dir) {
  const files = spawnSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }).stdout.split('\0').filter((f) => f && existsSync(join(ROOT, f)));
  for (const f of files) cpSync(join(ROOT, f), join(dir, f));
  const git = (...a) => { const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...a], { cwd: dir, encoding: 'utf8', maxBuffer: 1 << 26 }); return { ...r, ok: r.status === 0 }; };
  const node = (...a) => spawnSync(process.execPath, a, { cwd: dir, encoding: 'utf8' });
  const ledger = () => JSON.parse(readFileSync(join(dir, 'docs/requirements.json'), 'utf8')).entries;
  git('init', '-q', '-b', 'start'); git('add', '-A', '-f'); git('commit', '-qm', 'start');
  return { git, node, ledger };
}

test('regen --resolve settles a real merge: both branches added the same rule number and changed the same stamp', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'regen-merge-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const { git, node, ledger } = repoCopy(dir);
  const change = (branch, rule) => {
    git('checkout', '-q', '-b', branch, 'start');
    assert.equal(node('scripts/requirements.mjs', '--add', rule, '--source', 'test').status, 0);
    const css = join(dir, 'games/odd-card/public/styles.css');
    writeFileSync(css, branch === 'theirs' ? `/* theirs */\n${readFileSync(css, 'utf8')}` : `${readFileSync(css, 'utf8')}/* ours */\n`);
    const r = node('scripts/regen.mjs');
    assert.equal(r.status, 0, r.stdout + r.stderr);
    git('commit', '-qam', rule);
  };
  const before = ledger().length;
  change('theirs', 'rule from main'); change('ours', 'rule from the branch');
  assert.ok(!git('merge', 'theirs').ok, 'the merge conflicts');
  assert.match(git('diff', '--name-only', '--diff-filter=U').stdout, /docs\/requirements\.json[\s\S]*games\/odd-card\/public\/sw\.js/);

  const r = node('scripts/regen.mjs', '--resolve');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(git('diff', '--name-only', '--diff-filter=U').stdout, '');
  assert.ok(git('commit', '-q', '--no-edit').ok);
  const added = ledger().slice(before);
  assert.deepEqual(added.map((e) => e.rule), ['rule from main', 'rule from the branch']);
  assert.equal(new Set(ledger().map((e) => e.id)).size, before + 2, 'every number is used once');
  const check = node('scripts/regen.mjs', '--check');
  assert.equal(check.status, 0, check.stdout + check.stderr);
});

test('regen --resolve also renumbers when git merged the ledger without a conflict and left one number twice', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'regen-quiet-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const { git, node, ledger } = repoCopy(dir);
  const file = join(dir, 'docs/requirements.json');
  const before = ledger();
  const add = (branch, rule, at) => {
    git('checkout', '-q', '-b', branch, 'start');
    const doc = JSON.parse(readFileSync(file, 'utf8'));
    doc.entries.splice(at, 0, { ...before[0], id: 'R-900', rule });
    writeFileSync(file, JSON.stringify(doc, null, 2) + '\n');
    git('commit', '-qam', rule); // the .md view is left alone, so nothing conflicts
  };
  add('theirs', 'rule from main', before.length); add('ours', 'rule from the branch', 40);
  assert.ok(git('merge', '-q', '--no-edit', 'theirs').ok, 'git sees no conflict');
  assert.equal(ledger().filter((e) => e.id === 'R-900').length, 2, 'and leaves the number twice');
  const r = node('scripts/regen.mjs', '--resolve');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(ledger().slice(before.length).map((e) => `${e.id} ${e.rule}`), ['R-900 rule from main', 'R-901 rule from the branch']);
});
