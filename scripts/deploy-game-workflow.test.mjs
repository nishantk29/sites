// The shared deploy workflow must stay manual, must not overlap deploys of one game, and must offer
// exactly the games that have a wrangler.jsonc, minus hub (deploys through build-deploy.mjs) and
// mafia-night (its own workflow runs a live smoke test this one does not).
// Read as text on purpose: no YAML dependency is added for this check.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const wf = fs.readFileSync(path.join(REPO, '.github', 'workflows', 'deploy-game.yml'), 'utf8');

test('deploy-game.yml is triggered by workflow_dispatch only', () => {
  assert.match(wf, /^on:\n\s+workflow_dispatch:/m);
  assert.doesNotMatch(wf, /^\s*push:/m);
  assert.doesNotMatch(wf, /^\s*schedule:/m);
  assert.doesNotMatch(wf, /^\s*pull_request/m);
});

test('deploy-game.yml has a concurrency block that does not cancel running deploys', () => {
  assert.match(wf, /^concurrency:\n\s+group: deploy-game-\$\{\{ inputs\.game \}\}\n\s+cancel-in-progress: false/m);
});

test('the game choice list matches games/* with a wrangler.jsonc, minus hub and mafia-night', () => {
  const gamesDir = path.join(REPO, 'games');
  const excluded = new Set(['hub', 'mafia-night']);
  const expected = fs.readdirSync(gamesDir)
    .filter((name) => !excluded.has(name) && fs.existsSync(path.join(gamesDir, name, 'wrangler.jsonc')))
    .sort();
  const lines = wf.split('\n');
  const start = lines.findIndex((l) => /^\s+options:\s*$/.test(l));
  assert.ok(start >= 0, 'choice input has an options list');
  const options = [];
  for (const line of lines.slice(start + 1)) {
    const m = /^\s+- (\S+)\s*$/.exec(line);
    if (!m) break;
    options.push(m[1]);
  }
  assert.deepEqual([...options].sort(), expected);
});
