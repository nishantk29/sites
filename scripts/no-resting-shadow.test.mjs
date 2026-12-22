// Source scan: no app has a resting box-shadow (see scripts/no-resting-shadow.mjs). Covers CSS files, <style> blocks, inline styles and
// styles written by scripts, for every game, site and shared package. Generated copies of the kits are skipped (their source is scanned).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scan, allowedAtRest, computedAllowed } from './no-resting-shadow.mjs';
import { sameness } from './design-scope.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const files = execFileSync('git', ['ls-files', 'games', 'sites', 'packages'], { cwd: ROOT, encoding: 'utf8' }).split('\n')
  .filter((f) => /\.(css|js|mjs|html|ts|svg)$/.test(f))
  .filter((f) => !/\/(test|tests|e2e|node_modules|dist|\.wrangler)\/|\.test\.|\.spec\.|\.e2e\./.test(f))
  .filter((f) => !/\/public\/(ds|rooms)\/|\/public\/family\.css$/.test(f))
  // public/vendor/ is third-party code shipped as it is (MapLibre), not ours to restyle.
  .filter((f) => !/\/public\/vendor\//.test(f))
  // A Game Night style rule (scripts/design-scope.json, 2026-12-21): sites and their design system are exempt.
  .filter((f) => sameness(f) || (f.startsWith('packages/') && !f.startsWith('packages/nk-design-system/')));

test('allowed-at-rest helper', () => {
  for (const ok of ['none', 'inset 0 -3px 0 var(--accent)', '0 0 0 3px var(--acc)', 'inset 0 0 0 2px red', '0 0 0 transparent']) assert.ok(allowedAtRest(ok), ok);
  for (const bad of ['5px 5px 0 #000', 'var(--shadow)', 'var(--f-shadow)', '0 2px 8px rgba(0,0,0,.2)', '3px 3px 0 var(--ink)', '0 4px 0 var(--ink)']) assert.ok(!allowedAtRest(bad), bad);
  assert.ok(computedAllowed('none') && computedAllowed('rgb(0, 0, 0) 0px 0px 0px 3px') && computedAllowed('rgb(0, 0, 0) 0px -3px 0px 0px inset'));
  assert.ok(!computedAllowed('rgb(27, 26, 23) 5px 5px 0px 0px') && !computedAllowed('rgba(0, 0, 0, 0.2) 0px 4px 12px 0px'));
});

test('no app has a resting box-shadow', () => {
  const found = [];
  for (const f of files) for (const b of scan(readFileSync(join(ROOT, f), 'utf8'))) found.push(`${f}:${b.line}  ${b.why}`);
  assert.deepEqual(found, [], `resting shadows (only :hover / :active / :focus, inset underlines and spread-only rings are allowed):\n${found.join('\n')}`);
});
