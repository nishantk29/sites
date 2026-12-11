// Back goes through the kit's backStack (play.js): sheets and the setup's own layers hold one history entry each, and a game in a
// room opens the Host menu instead of dropping the room (e2e: test/e2e/flows.e2e.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
const phones = readFileSync(new URL('../public/js/phones.js', import.meta.url), 'utf8');
test('app.js: one backStack, a layer for the setup pages, backSync is the last step of render, guardLeave on the logo and the Game Night link', () => {
  assert.match(app, /import \{[^}]*backStack[^}]*guardLeave[^}]*\} from '\.\/play\.js'/);
  assert.match(app, /const stack = backStack\(/);
  const render = app.slice(app.indexOf('function render() {'));
  assert.match(render.slice(0, render.indexOf('\n}\n')), /backSync\(\);/);
  assert.match(app, /guardLeave\(\{\s+inProgress/);
  assert.match(phones, /deps\.stack/);
});
test('the old hand-made back and more-pill modules are gone', () => {
  assert.ok(!/back-sheet|more-pill/.test(app + phones));
});
