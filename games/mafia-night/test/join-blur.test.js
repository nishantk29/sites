// Submitting from a field must blur it, or S.render() keeps deferring and the screen never advances.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');

test('leaveField blurs focused inputs inside #app', () => {
  assert.match(src, /const leaveField = \(\) => \{[^}]*\.blur\(\)/);
});

test('the host and join steps leave the focused field first', () => {
  assert.match(src, /S\.hostSubmit = async \(name\) => \{\s*leaveField\(\);/);
  assert.match(src, /S\.joinSubmit = async \(code, name\) => \{\s*leaveField\(\);/);
});

test('Enter in the shared host and join forms is the form submit (views.js), so no key handler is needed', () => {
  const views = readFileSync(new URL('../public/rooms/views.js', import.meta.url), 'utf8');
  assert.match(views, /h\('form', \{ class: 'rm-card', onsubmit/);
  assert.doesNotMatch(src, /'joinName'\) \{ ev\.preventDefault\(\); A\.join\(\)/);
});
