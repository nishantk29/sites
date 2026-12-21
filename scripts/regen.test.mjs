// scripts/regen.mjs: the one command for generated files. Its --check must agree with the per-generator checks, and its
// --resolve must settle the conflicts generated files cause without losing either side's real content.
import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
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
