// public/sw.js is regenerated whenever public/ changes, and precaches the new files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd } from './lib.mjs';
import { computeVersion, swVersion, FIX_HINT } from '../scripts/sw-version.mjs';

test('sw.js VERSION matches the current content of public/ (run make-pwa after any change)', () => {
  assert.equal(swVersion(), computeVersion(), FIX_HINT);
});
test('sw.js precaches the family and own stylesheets, the scripts, both error pages and the help page', () => {
  const sw = rd('public/sw.js');
  for (const f of ['/family.css', '/signature.css', '/404.html', '/error.html', '/help.html', '/styles.css', '/app.js']) assert.ok(sw.includes(`'${f}'`), f);
});
