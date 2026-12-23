import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../public/js/player.js', import.meta.url), 'utf8');

test('the now line depends on the phase only, never on the role', () => {
  const body = src.match(/const NOW = \{[\s\S]*?\nfunction nowLine\(v\) \{[\s\S]*?\n\}/)[0];
  assert.doesNotMatch(body, /\.role|callName|team|knows|target|\.me\b/);
});
