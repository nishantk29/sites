// Guards .github/workflows/deploy-hub.yml. It reads the YAML as text (no YAML dependency), so these checks
// are line-level: they pin the trigger, the concurrency lock, the pinned Wrangler deploy and the test gate.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const yaml = fs.readFileSync(path.join(root, '.github/workflows/deploy-hub.yml'), 'utf8');

// The lines under a top-level key such as `on:`, up to the next key at column 0.
function block(key) {
  const lines = yaml.split('\n');
  const start = lines.findIndex((l) => l.startsWith(`${key}:`));
  assert.ok(start >= 0, `missing top-level key ${key}:`);
  const body = [];
  for (const line of lines.slice(start + 1)) {
    if (/^\S/.test(line)) break;
    body.push(line);
  }
  return body.join('\n');
}

test('the workflow runs only by hand (workflow_dispatch)', () => {
  const on = block('on');
  assert.match(on, /^\s+workflow_dispatch:\s*$/m);
  for (const trigger of ['push', 'schedule', 'pull_request', 'pull_request_target', 'workflow_run']) {
    assert.doesNotMatch(on, new RegExp(`^\\s+${trigger}:`, 'm'), `${trigger} trigger must not exist`);
  }
});

test('concurrency is the deploy-hub group and never cancels a running deploy', () => {
  const conc = block('concurrency');
  assert.match(conc, /^\s+group: deploy-hub\s*$/m);
  assert.match(conc, /^\s+cancel-in-progress: false\s*$/m);
});

test('the deploy step runs wrangler deploy at the pinned version', () => {
  assert.match(yaml, /run: npx --yes wrangler@4\.151\.2 deploy\s*$/m);
  assert.doesNotMatch(yaml, /wrangler@(?!4\.151\.2\b)/, 'no other wrangler version may be used');
});

test('the job runs the build-deploy check before deploying', () => {
  const buildAt = yaml.indexOf('run: node scripts/build-deploy.mjs');
  const deployAt = yaml.indexOf('run: npx --yes wrangler@4.151.2 deploy');
  assert.ok(buildAt > 0, 'job must run node scripts/build-deploy.mjs');
  assert.ok(buildAt < deployAt, 'the build check must come before the deploy');
});

test('the job runs the test gate before the build check', () => {
  const testAt = yaml.indexOf('run: npm test');
  const buildAt = yaml.indexOf('run: node scripts/build-deploy.mjs');
  assert.ok(testAt > 0 && testAt < buildAt, 'npm test must run before the build check');
});

test('the job works in games/hub and gets Cloudflare secrets only at deploy', () => {
  assert.match(yaml, /working-directory: games\/hub\s*$/m);
  assert.match(yaml, /CLOUDFLARE_API_TOKEN: \$\{\{ secrets\.CLOUDFLARE_API_TOKEN \}\}/);
  assert.match(yaml, /CLOUDFLARE_ACCOUNT_ID: \$\{\{ secrets\.CLOUDFLARE_ACCOUNT_ID \}\}/);
});
