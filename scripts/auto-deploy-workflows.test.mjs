// The hosted flow: CI runs on pull requests and deploys nothing; deploy-on-merge runs only on pushes to main
// under games/, never touches Mafia Night or sites/, and never runs on a pull request or a schedule.
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), '.github', 'workflows');
const ci = fs.readFileSync(path.join(dir, 'ci.yml'), 'utf8');
const dom = fs.readFileSync(path.join(dir, 'deploy-on-merge.yml'), 'utf8');

test('ci.yml runs on pull requests and has no deploy step or secrets', () => {
  assert.match(ci, /^on:\n\s+pull_request:/m);
  assert.doesNotMatch(ci, /wrangler deploy|CLOUDFLARE|secrets\./);
});

test('deploy-on-merge.yml triggers only on a push to main under games/, excluding mafia-night', () => {
  assert.match(dom, /^on:\n\s+push:\n\s+branches: \[main\]\n\s+paths:\n\s+- 'games\/\*\*'\n\s+- '!games\/mafia-night\/\*\*'/m);
  assert.doesNotMatch(dom, /^\s*(pull_request|schedule)/m);
  assert.match(dom, /^  workflow_dispatch:\n\s+inputs:\n\s+before:/m, 'started by Automerge, with the pre-merge commit');
});

test('deploy-on-merge.yml serialises deploys per app and tests before it deploys', () => {
  assert.match(dom, /concurrency:\n\s+group: deploy-\$\{\{ matrix\.app \}\}\n\s+cancel-in-progress: false/);
  assert.ok(dom.indexOf('name: Test') < dom.indexOf('name: Deploy (wrangler deploy)'));
});

const am = fs.readFileSync(path.join(dir, 'automerge.yml'), 'utf8');
test('automerge.yml waits for CI, needs the automerge label, skips drafts, and starts the deploy itself', () => {
  assert.match(am, /^on:\n\s+workflow_run:\n\s+workflows: \[CI\]\n\s+types: \[completed\]/m);
  assert.match(am, /select\(\. == "automerge"\)/);
  assert.match(am, /isDraft/);
  assert.match(am, /gh workflow run deploy-on-merge\.yml/);
  assert.doesNotMatch(am, /CLOUDFLARE|wrangler/);
});

test('automerge.yml also merges when the label is added to a PR whose CI is already green, without checking out PR code', () => {
  // Not pull_request_target: GitHub blocks it by default on public repos, and every labelled run failed at startup.
  assert.match(am, /\n\s+pull_request:\n\s+types: \[labeled\]/);
  assert.doesNotMatch(am, /^\s+pull_request_target:/m);
  assert.match(am, /head\.repo\.full_name == github\.repository/);
  assert.match(am, /github\.event\.label\.name == 'automerge'/);
  // The label path re-uses the latest CI run for the PR's current head commit and requires it to be completed and green.
  assert.match(am, /actions\/workflows\/ci\.yml\/runs\?head_sha=\$HEAD_SHA/);
  assert.match(am, /"completed success"/);
  assert.match(am, /--match-head-commit "\$HEAD_SHA"/);
  // This job runs with write access: it must never check out or run the PR's code.
  assert.doesNotMatch(am, /actions\/checkout/);
});

// Runs the merge step's own script against a stand-in `gh`, so the choice to deploy Mafia Night is tried, not just read.
function merge({ files, changed = files.length, listing = 0 }) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'automerge-'));
  const script = am.slice(am.indexOf('        run: |\n') + '        run: |\n'.length).replace(/^ {10}/gm, '');
  const info = JSON.stringify({ state: 'OPEN', baseRefName: 'main', labels: [{ name: 'automerge' }], isDraft: false, headRefOid: 'abc', changedFiles: changed });
  fs.writeFileSync(path.join(tmp, 'files'), files.join('\n'));
  fs.writeFileSync(path.join(tmp, 'gh'), `#!/bin/sh
echo "$@" >> "${tmp}/calls"
case "$*" in
  "pr view"*) echo '${info}' ;;
  *"/pulls/1/files"*) [ ${listing} -eq 0 ] || exit ${listing}; cat "${tmp}/files" ;;
  *commits/main*) echo before ;;
esac
`, { mode: 0o755 });
  const run = spawnSync('bash', ['-e', '-c', script], { encoding: 'utf8', env: { ...process.env, PATH: `${tmp}:${process.env.PATH}`, REPO: 'o/r', PR: '1', HEAD_SHA: 'abc', VIA_LABEL: 'false' } });
  return { status: run.status, calls: fs.readFileSync(path.join(tmp, 'calls'), 'utf8') };
}
const many = Array.from({ length: 432 }, (_, i) => `games/hub/public/${i}.js`);

test('a release of more than 300 files still deploys Mafia Night when it is among them', () => {
  const { status, calls } = merge({ files: [...many, 'games/mafia-night/public/a.js'] });
  assert.equal(status, 0);
  assert.match(calls, /workflow run deploy-mafia-night\.yml/);
  assert.doesNotMatch(merge({ files: many }).calls, /deploy-mafia-night/);
});

test('a file list that cannot be read stops the merge and shows as a failure; a short one deploys Mafia Night', () => {
  const failed = merge({ files: many, listing: 1 });
  assert.notEqual(failed.status, 0);
  assert.doesNotMatch(failed.calls, /pr merge/);
  assert.match(merge({ files: many, changed: 4000 }).calls, /workflow run deploy-mafia-night\.yml/);
});

test('deploy-on-merge.yml live check retries an address that does not resolve yet instead of failing at once', () => {
  // GitHub runs steps with bash -e, so a bare curl that exits non-zero (6: host not found) would end the step on
  // the first try, before a newly attached address has had time to resolve.
  const curls = dom.match(/code=\$\(curl [^\n]*\)/g) || [];
  assert.ok(curls.length > 0, 'live check curl not found');
  for (const c of curls) assert.match(c, /\|\| true\)$/, c);
});
