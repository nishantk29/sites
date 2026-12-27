import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runner } from './check-runs.mjs';
import { root } from './requirements.mjs';

const runs = runner(root);

test('checks a workflow runs are told apart from ones none runs', () => {
  for (const yes of ['scripts/check-checklist.mjs', 'scripts/layout-check.mjs', 'games/hub/test/shelf.test.js', 'sites/nyc-trains/test/unit/wall.test.js', 'games/property-deal/test/e2e/moved.e2e.mjs', '.github/workflows/ios-safari.yml']) assert.ok(runs(yes), yes);
  for (const no of ['scripts/e2e-lobby.mjs', 'sites/reelmap/e2e/app.spec.ts', 'sites/nyc-trains/test/e2e/bikes.spec.js', 'games/right-of-way/app.json']) assert.ok(!runs(no), no);
});
