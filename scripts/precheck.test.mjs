// Precheck (scripts/precheck.mjs) picks the apps the same way as the plan job in ci.yml, and the audits summary
// (scripts/audits.mjs) finds detector findings whatever the JSON nesting.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { appsOf } from './precheck.mjs';
import { findings } from './audits.mjs';

test('precheck takes games/<x> and sites/<x> folders that have a wrangler.jsonc, once each', () => {
  assert.deepEqual(appsOf(['games/hub/public/a.js', 'games/hub/README.md', 'sites/power/x', 'games/README.md', 'scripts/a.mjs', 'games/not-an-app/x']), ['games/hub', 'sites/power']);
});

test('the quick job runs precheck and every browser job waits for it; audits stay out of the required check', () => {
  const ci = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
  assert.match(ci, /node scripts\/precheck\.mjs/);
  for (const job of ['checks', 'rendered', 'browser-states', 'no-resting-shadow']) assert.match(ci, new RegExp(`\\n  ${job}:\\n    needs: \\[plan, quick\\]`), job);
  const needs = ci.match(/\n  test:\n    needs: \[([^\]]*)\]/)[1];
  assert.match(needs, /quick/);
  assert.doesNotMatch(needs, /audits/);
  // The unit tests moved out of `quick` so they hold nothing back; the required check still waits for them.
  assert.match(needs, /\bunit\b/);
  assert.match(ci, /precheck\.mjs --checks-only/);
  assert.match(ci, /precheck\.mjs --unit-only/);
  const nightly = readFileSync(new URL('../.github/workflows/audits.yml', import.meta.url), 'utf8');
  assert.match(nightly, /schedule:[\s\S]*node scripts\/audits\.mjs/);
});

test('audits finds rule findings at any depth', () => {
  const f = findings({ files: [{ path: 'games/hub/public/a.css', findings: [{ rule: 'heavy-weight', line: 3 }] }], results: [{ ruleId: 'x', file: 'b.js' }] });
  assert.deepEqual(f.map((x) => x.rule).sort(), ['heavy-weight', 'x']);
});
