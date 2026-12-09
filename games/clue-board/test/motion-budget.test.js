// Motion budget: presses are snappy (100-150ms, scale .97) and nothing runs over 400ms; motion is transform and opacity only,
// nothing loops, and reduced motion turns it off. The scans are the shared kit in test/kit/motion-budget.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import * as mb from './kit/motion-budget.mjs';

const pub = fileURLToPath(new URL('../public', import.meta.url));

test('no animation or transition resolves above 400ms', () => {
  assert.deepEqual(mb.overBudget(pub), []);
  const { rows } = mb.timings(mb.cssSources(pub));
  assert.ok(rows.length >= 1, 'the scan found the stylesheets');
  assert.deepEqual(rows.filter((r) => r.ms == null).map((r) => r.where), []);
});
test('press feedback is 100-150ms, not scaled, scale .97', () => assert.deepEqual(mb.pressProblems(mb.cssSources(pub), {}), []));
test('every animation plays once, and motion is transform and opacity only', () => {
  assert.deepEqual(mb.loops(mb.cssSources(pub), pub), []);
  assert.deepEqual(mb.nonCompositor(mb.cssSources(pub)), []);
});
test('reduced motion is respected', () => assert.ok(mb.cssSources(pub).some(({ css }) => /prefers-reduced-motion:\s*reduce/.test(css))));
test('JS never schedules motion longer than 400ms', () => assert.deepEqual(mb.jsOverBudget(pub, 1), []));
test('the scans catch violations (verified red)', () => {
  const src = (css) => [{ file: 'x.css', css }];
  assert.equal(mb.timings(src('.a{transition:transform .5s}')).rows[0].ms, 500);
  assert.equal(mb.loops(src('.a{animation:x 300ms infinite}'), pub).length, 1);
  assert.equal(mb.nonCompositor(src('.a{transition:all 120ms}')).length, 1);
});
