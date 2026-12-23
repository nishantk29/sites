import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../public/setup.css', import.meta.url), 'utf8');

test('the night progress bar keeps its fill inside its own 3px line', () => {
  // the fill is position:absolute, so a static bar lets it cover the whole host screen
  assert.match(css, /html\[data-shell="host"\] \.night-progress\{position:relative/);
});
