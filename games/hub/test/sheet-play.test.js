// Play in a game's details sheet stays on a small phone's screen: it was below the fold at 375x548 (found 2026-12-25).
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

test('the details sheet pins Play to its foot, on the sheet\'s own ground', () => {
  const css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
  const rule = /#sheet \.sheet-actions\{([^}]*)\}/.exec(css)?.[1] ?? '';
  assert.match(rule, /position:sticky/);
  assert.match(rule, /background:var\(--f-bg\)/);
});
