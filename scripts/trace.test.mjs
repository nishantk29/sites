// The safety net under Play (packages/game-kit/trace.js) reloads when a tap changes nothing on screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { watchStart } from '../packages/game-kit/trace.js';

// A home screen whose one button does nothing; `then` changes its words some other way after the tap.
function tap(then) {
  let click, reloaded = false;
  const home = { textContent: 'Play with your friends New game', contains: () => true, querySelectorAll: () => [], closest: () => home };
  const button = { textContent: 'New game', dataset: {}, querySelector: () => null, closest: () => button };
  const store = new Map();
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) };
  const win = {
    document: {
      visibilityState: 'visible', activeElement: null, getElementById: () => null,
      querySelector: (s) => (s === '.f-home__actions' ? home : null), querySelectorAll: () => [],
      addEventListener: (type, fn) => { click = fn; },
    },
    location: { href: '/', reload: () => { reloaded = true; } },
    sessionStorage: storage, localStorage: storage, performance, addEventListener: () => {},
    setTimeout, setInterval, clearInterval, requestAnimationFrame: (f) => setTimeout(f, 0),
  };
  watchStart(win, 10);
  click({ target: button, isTrusted: true });
  home.textContent = then(home.textContent);
  return new Promise((done) => setTimeout(() => done(reloaded), 1700));
}

test('a tap that changes nothing loads the page again', async () => {
  assert.equal(await tap((t) => t), true);
});

test('a space turned into a no-break space is not a new screen', async () => {
  assert.equal(await tap((t) => t.replace('your friends', 'your\u00a0friends')), true);
});

test('new words are a new screen', async () => {
  assert.equal(await tap(() => 'Who is playing?'), false);
});
