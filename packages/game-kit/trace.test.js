import assert from 'node:assert/strict';
import test from 'node:test';
import { startLine } from './trace.js';

test('the credits page says how the last start went, in plain words', () => {
  assert.equal(startLine(null), '');
  assert.equal(startLine({ button: 'Start', screen: 80, frame: 120, errors: [] }), '“Start” pressed, next screen after 0.1 s, drawn after 0.1 s.');
  assert.equal(startLine({ button: 'Start', screen: null, frame: null, reloaded: true, errors: [] }), '“Start” pressed, the next screen did not show, nothing was drawn, page loaded again.');
  assert.equal(startLine({ button: 'Start', screen: 90, frame: null, again: true, errors: ['boom'] }), '“Start” pressed again after a reload, next screen after 0.1 s, nothing was drawn, error: boom.');
});
