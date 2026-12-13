// The shared deploy workflow must stay manual, must not overlap deploys of one game, and must offer
// only the games that have a wrangler.jsonc (validated, not a hand-kept list), minus hub (deploys through build-deploy.mjs) and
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

test('the game is a free-form input, checked against the deployable games before anything else runs', () => {
  assert.match(wf, /game:\n\s+description: [^\n]+\n\s+type: string\n\s+required: true/);
  assert.doesNotMatch(wf, /^\s+options:\s*$/m, 'no hand-kept choice list');
  const steps = wf.slice(wf.indexOf('steps:'));
  const check = steps.indexOf('node scripts/registry.mjs --deployable "$GAME"');
  assert.ok(check > 0, 'a step validates the game name');
  assert.ok(check < steps.indexOf('setup-node'), 'validation runs before setup, install, test and deploy');
});

test('deployableGames() is exactly games/* with a wrangler.jsonc, minus hub and mafia-night', async () => {
  const { deployableGames } = await import('./registry.mjs');
  const gamesDir = path.join(REPO, 'games');
  const excluded = new Set(['hub', 'mafia-night']);
  const expected = fs.readdirSync(gamesDir)
    .filter((name) => !excluded.has(name) && fs.existsSync(path.join(gamesDir, name, 'wrangler.jsonc')))
    .sort();
  assert.deepEqual(deployableGames(), expected);
  assert.ok(expected.includes('odd-card') && !expected.includes('hub') && !expected.includes('mafia-night'));
});
