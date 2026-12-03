// Checks the manual site deploy workflow against the repo, without a YAML parser.
// The choice list must match the sites that have a wrangler.jsonc, and the workflow must
// stay manual-only so no deploy starts on a push, a pull request or a schedule.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const workflow = readFileSync(join(root, '.github/workflows/deploy-site.yml'), 'utf8');

function listedSites() {
  const block = workflow.match(/options:\n((?:\s+- [\w-]+\n?)+)/);
  assert.ok(block, 'the workflow lists its site options');
  return [...block[1].matchAll(/- ([\w-]+)/g)].map((m) => m[1]).sort();
}

function sitesWithWrangler() {
  const dir = join(root, 'sites');
  return readdirSync(dir)
    // front-page is preview only (workers_dev: false), so it is left out on purpose.
    .filter((name) => name !== 'front-page' && existsSync(join(dir, name, 'wrangler.jsonc')))
    .sort();
}

test('deploy-site.yml is manual only', () => {
  assert.match(workflow, /^on:\n {2}workflow_dispatch:/m);
  assert.doesNotMatch(workflow, /^\s+(push|pull_request|schedule):/m);
});

test('the site choice list matches the sites that have a wrangler.jsonc, minus front-page', () => {
  assert.deepEqual(listedSites(), sitesWithWrangler());
});

test('the deploy uses the two repo secrets and a pinned wrangler', () => {
  assert.match(workflow, /CLOUDFLARE_API_TOKEN: \$\{\{ secrets\.CLOUDFLARE_API_TOKEN \}\}/);
  assert.match(workflow, /CLOUDFLARE_ACCOUNT_ID: \$\{\{ secrets\.CLOUDFLARE_ACCOUNT_ID \}\}/);
  assert.match(workflow, /wrangler@\d+\.\d+\.\d+ deploy/);
});
