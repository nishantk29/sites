// The hosted flow: CI runs on pull requests and deploys nothing; deploy-on-merge runs only on pushes to main
// under games/, never touches Mafia Night or sites/, and never runs on a pull request or a schedule.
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
