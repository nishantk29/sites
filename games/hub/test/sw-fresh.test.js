// public/sw.js is regenerated whenever public/ changes, and precaches the new files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd } from './lib.mjs';
import { computeVersion, swVersion, FIX_HINT } from '../scripts/sw-version.mjs';

test('sw.js VERSION matches the current content of public/ (run make-pwa after any change)', () => {
  assert.equal(swVersion(), computeVersion(), FIX_HINT);
});
test('sw.js precaches the family stylesheet, the shared footer script and both error pages', () => {
  const sw = rd('public/sw.js');
  for (const f of ['/family.css', '/footer.js', '/error.css', '/404.html', '/error.html', '/styles.css', '/app.js']) assert.ok(sw.includes(`'${f}'`), f);
});
