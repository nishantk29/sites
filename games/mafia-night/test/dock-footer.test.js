import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// On 2026-12-31 Credits and Feedback could not be reached on a phone: the fixed bottom bar sat over the end of the page.
test('a page with the bottom bar ends with room for the footer to scroll above it', () => {
  const css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(css, /body:has\(\.action-dock:not\(:empty\)\) > footer::after\{content:"";display:block;height:calc\(170px/);
});
