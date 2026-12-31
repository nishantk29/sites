// On a phone the keyboard covers the lower half: what the term search finds has to come straight under the box.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('searching for a term puts the group links and the picture out of the way', () => {
  const app = readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
  assert.match(app, /'\.hc-jump'\)\.hidden = !!q/);
  assert.match(app, /'\.hc-top > \.hc-art'\)\.style\.display = q \? 'none' : ''/);
});
