// scripts/regen.mjs: the one command for generated files. Its --check must agree with the per-generator checks, and its
// --resolve must settle the conflicts generated files cause without losing either side's real content.
import assert from 'node:assert/strict';
import test from 'node:test';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { STEPS } from './regen.mjs';
import { carryOver, load, write } from './requirements.mjs';

const ROOT = join(import.meta.dirname, '..');

test('every generator regen runs exists, and regen --check passes on a clean tree', () => {
  for (const [, script] of STEPS) assert.ok(existsSync(join(ROOT, script)), script);
  const r = spawnSync(process.execPath, ['scripts/regen.mjs', '--check'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

const entry = (id, rule, status = 'gap') => ({ id, rule, source: 'owner ask 2026-12-26', scope: 'all', check: null, status, note: '' });
const json = (...entries) => JSON.stringify({ entries }, null, 2) + '\n';
// A scratch ledger in the new one-file-per-rule shape.
function ledgerDir(t, ...entries) {
  const dir = mkdtempSync(join(tmpdir(), 'ledger-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const e of entries) write({ ...e, file: `2026-12-01-${e.rule.replace(/ /g, '-')}.json` }, dir);
  return dir;
}
const rules = (dir) => load(dir).entries.map((e) => `${e.id} ${e.rule} ${e.status}`);

test('an old branch\'s new rules, edits and removals are carried into the entry files; main\'s are kept', (t) => {
  const base = json(entry('R-001', 'a'), entry('R-002', 'b'), entry('R-003', 'c'));
  const dir = ledgerDir(t, entry('R-001', 'a'), entry('R-002', 'b', 'manual'), entry('R-003', 'c'), entry('R-004', 'main rule'));
  const branch = json(entry('R-001', 'a', 'enforced'), entry('R-002', 'b'), entry('R-004', 'branch rule')); // edits 1, removes 3, adds 4
  const { added, clashes } = carryOver(base, branch, dir);
  assert.deepEqual(clashes, []);
  assert.deepEqual(added, ['R-004 -> 2026-12-26-branch-rule.json']);
  assert.deepEqual(rules(dir), ['R-001 a enforced', 'R-002 b manual', 'R-004 main rule gap', '2026-12-26-branch-rule branch rule gap']);
});

test('a rule main already has is not added twice; the same field changed on both sides is left to a person', (t) => {
  const dir = ledgerDir(t, entry('R-001', 'from main'), entry('R-002', 'b'));
  const before = rules(dir);
  assert.deepEqual(carryOver(json(entry('R-002', 'b')), json(entry('R-002', 'b'), entry('R-009', 'from main')), dir).added, []);
  const m = carryOver(json(entry('R-001', 'a')), json(entry('R-001', 'reworded here'), entry('R-009', 'another')), dir);
  assert.deepEqual(m.clashes, ['R-001 rule']);
  assert.deepEqual(rules(dir), before, 'nothing is written when anything clashes');
});

// A repo of its own holding this one's tracked files, as they are in the working tree, on a branch called start.
function repoCopy(dir) {
  const files = spawnSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }).stdout.split('\0').filter((f) => f && existsSync(join(ROOT, f)));
  for (const f of files) cpSync(join(ROOT, f), join(dir, f));
  const git = (...a) => { const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...a], { cwd: dir, encoding: 'utf8', maxBuffer: 1 << 26 }); return { ...r, ok: r.status === 0 }; };
  const node = (...a) => spawnSync(process.execPath, a, { cwd: dir, encoding: 'utf8' });
  const ledger = () => load(dir).entries;
  git('init', '-q', '-b', 'start'); git('add', '-A', '-f'); git('commit', '-qm', 'start');
  return { git, node, ledger };
}

const addRule = (node, rule) => assert.equal(node('scripts/requirements.mjs', '--add', rule, '--source', 'test').status, 0);

test('regen --resolve settles a real merge: each branch added a rule and both changed the same stamp', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'regen-merge-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const { git, node, ledger } = repoCopy(dir);
  const change = (branch, rule) => {
    git('checkout', '-q', '-b', branch, 'start');
    addRule(node, rule);
    const css = join(dir, 'games/odd-card/public/styles.css');
    writeFileSync(css, branch === 'theirs' ? `/* theirs */\n${readFileSync(css, 'utf8')}` : `${readFileSync(css, 'utf8')}/* ours */\n`);
    const r = node('scripts/regen.mjs');
    assert.equal(r.status, 0, r.stdout + r.stderr);
    git('add', '-A'); git('commit', '-qm', rule);
  };
  const before = new Set(ledger().map((e) => e.file));
  change('theirs', 'rule from main'); change('ours', 'rule from the branch');
  assert.ok(!git('merge', 'theirs').ok, 'the stamp conflicts');
  assert.doesNotMatch(git('diff', '--name-only', '--diff-filter=U').stdout, /requirements/, 'the ledger does not');

  const r = node('scripts/regen.mjs', '--resolve');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(git('commit', '-q', '--no-edit').ok);
  // Picked by file, not by place: rules with no number sort by file name, so a new one is not always last.
  assert.deepEqual(ledger().filter((e) => !before.has(e.file)).map((e) => e.rule).sort(), ['rule from main', 'rule from the branch']);
  const check = node('scripts/regen.mjs', '--check');
  assert.equal(check.status, 0, check.stdout + check.stderr);
});

test('regen --resolve carries a branch that still edits docs/requirements.json over to one file per rule', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'regen-old-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const { git, node, ledger } = repoCopy(dir);
  const now = ledger();
  const old = now.map(({ file, ...e }) => e);
  const oldFiles = (entries) => {
    writeFileSync(join(dir, 'docs/requirements.json'), JSON.stringify({ entries }, null, 2) + '\n');
    writeFileSync(join(dir, 'docs/requirements.md'), entries.map((e) => e.rule).join('\n'));
    git('add', '-f', 'docs/requirements.json', 'docs/requirements.md');
  };
  // The shared start: the one-file ledger.
  git('checkout', '-q', '-b', 'before', 'start');
  rmSync(join(dir, 'docs/requirements'), { recursive: true }); oldFiles(old); git('add', '-A', 'docs'); git('add', '-f', 'docs/requirements.json', 'docs/requirements.md'); git('commit', '-qm', 'one file');
  git('checkout', '-q', '-b', 'branch', 'before');
  oldFiles([...old.slice(0, -1), { ...old.at(-1), note: 'edited on the branch' }, { ...old[0], id: 'R-900', rule: 'rule from the branch' }]);
  git('commit', '-qm', 'branch rule');
  // Main moves to one file per rule.
  git('checkout', '-q', '-b', 'main', 'before');
  git('rm', '-q', 'docs/requirements.json', 'docs/requirements.md'); git('checkout', '-q', 'start', '--', 'docs/requirements'); git('commit', '-qm', 'files');
  git('checkout', '-q', 'branch');
  assert.ok(!git('merge', 'main').ok, 'the merge conflicts');

  const r = node('scripts/regen.mjs', '--resolve');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(git('commit', '-q', '--no-edit').ok);
  assert.ok(!existsSync(join(dir, 'docs/requirements.json')));
  assert.equal(ledger().length, now.length + 1);
  assert.equal(ledger().find((e) => e.id === old.at(-1).id).note, 'edited on the branch');
  assert.deepEqual(ledger().filter((e) => !now.some((n) => n.file === e.file)).map((e) => e.rule), ['rule from the branch']);
  assert.equal(git('status', '--porcelain').stdout, '', 'the merge commit carries everything');
});
