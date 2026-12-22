// Sameness rules bind the Game Night family only; quality floors bind every app (scripts/design-scope.json,
// Nishant 2026-12-21: "We dont need every site to have the same design language cause it looks weird").
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { SCOPE, sameness } from './design-scope.mjs';
import { problems } from './header-align.e2e.mjs';

test('games share the family look; sites are exempt from it', () => {
  assert.deepEqual(SCOPE.sameness, ['games/']);
  assert.equal(SCOPE.decision.date, '2026-12-21');
  assert.ok(sameness('games/hub') && sameness('games/whodunit-grid/public/x.css'));
  assert.ok(!sameness('sites/power') && !sameness('sites/nyc-trains/public/a.css'));
});

test('within-app alignment is a floor for every app; the 32px family logo tile is not', () => {
  const m = { hin: { l: 16, r: 374 }, logo: { l: 16, w: 40, h: 40 }, content: { l: 32, r: 374 } };
  const site = problems(m, 1, { family: false });
  assert.ok(site.some((p) => /content left 32 is not 16/.test(p)), 'misaligned content still fails a site');
  assert.ok(!site.some((p) => /32x32/.test(p)), 'a site may use its own logo size');
  assert.ok(problems(m, 1, { family: true }).some((p) => /not 32x32/.test(p)));
});

test('a site may put its own link before Credits in the footer, but the row still starts on the edge; a game starts with Credits', () => {
  const page = (first, cred) => ({ hin: { l: 16, r: 374 }, logo: { l: 16, w: 32, h: 32 }, cred: { l: cred }, footFirst: { l: first } });
  assert.deepEqual(problems(page(16, 101), 1, { family: false }), [], 'Settings on the edge, then Credits');
  assert.deepEqual(problems(page(24, 101), 1, { family: false }), ['footer row left 24 is not 16']);
  assert.deepEqual(problems(page(101, 101), 1, { family: false }), ['"Credits" left 101 is not 16'], 'nothing before Credits: it must be on the edge');
  assert.deepEqual(problems(page(16, 101), 1, { family: true }), ['"Credits" left 101 is not 16']);
});

test('docs/design-standard.md records the decision and the split', () => {
  const doc = readFileSync(new URL('../docs/design-standard.md', import.meta.url), 'utf8');
  assert.match(doc, /## Where the rules apply/);
  assert.match(doc, /2026-12-21/);
  assert.match(doc, /scripts\/design-scope\.json/);
});
