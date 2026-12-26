// Design rules for the game shelf: no gradients, no pill corners, no emoji as UI, one accent, hidden games never shipped to the page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd, stripCss } from './lib.mjs';

const OWN = ['public/styles.css'];
const SHIPPED = ['public/index.html', 'public/404.html', 'public/error.html', 'public/games.js', 'public/shelf.js', 'public/app.js'];

test('no gradients on the page: no linear, radial or conic gradient in the hub CSS, the error pages or the scripts', () => {
  for (const f of [...OWN, ...SHIPPED]) assert.doesNotMatch(rd(f), /(linear|radial|conic)-gradient\(/, f);
});
test('no pill corners in the hub styles: every corner is the 4px inset token or a card or field token, never 999px', () => {
  for (const f of OWN) {
    const css = stripCss(rd(f));
    assert.doesNotMatch(css, /--f-r-pill|999px/, f);
    assert.doesNotMatch(css, /border-radius:\s*50%/, f);
  }
});
test('no emoji in anything the page prints or ships (the shelf is flat marks, not emoji)', () => {
  for (const f of [...SHIPPED, 'public/404.html', 'public/error.html']) {
    const emoji = rd(f).match(/\p{Extended_Pictographic}/gu) || [];
    assert.deepEqual(emoji, [], f);
  }
});
test('one accent: the per-site accent token is defined once per stylesheet, as the ink colour', () => {
  // The light :root sets the accent once; dark-mode overrides (prefers-color-scheme and data-theme) set it again on purpose.
  for (const f of OWN) assert.equal((stripCss(rd(f)).match(/:root\{[^}]*--f-accent:/g) || []).length, 1, f);
  assert.match(rd('public/styles.css'), /--f-accent:#17123A/);
});
test('hidden games never reach the page: the runtime filters on visible and the prerender skips hidden games', () => {
  assert.match(rd('public/app.js'), /\(window\.GAMES \|\| \[\]\)\.filter\(\(g\) => g\.visible\)/);
  assert.match(rd('scripts/prerender-games.mjs'), /win\.GAMES\.filter\(\(g\) => g\.visible\)/);
});
test('the top stays on the table and the pick takes its colour from its section, not a box of its own (owner, 2026-12-26)', () => {
  const css = stripCss(rd('public/styles.css'));
  for (const sel of ['.top', '.pick']) for (const [, body] of css.matchAll(new RegExp(`(?:^|[}\\n])\\s*\\${sel}(?:::before)?\\{([^}]*)\\}`, 'g'))) assert.doesNotMatch(body, /background/, sel);
});
test('the table and its ink are the hub colours', () => {
  const css = stripCss(rd('public/styles.css'));
  assert.match(css, /--f-bg:#D6CEFF/);
  assert.match(css, /--f-ink:#17123A/);
});
