// The sites' top bar slides away going down and returns going up (owner, 2026-12-26). This is when it does.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { away } from '../packages/nk-design-system/js/top.js';

const MAX = 2000, H = 48;

test('the bar is there at the top, goes away going down and returns going up', () => {
  assert.equal(away(false, 0, 30, MAX, H), false);
  assert.equal(away(false, 100, 200, MAX, H), true);
  assert.equal(away(true, 500, 450, MAX, H), false);
});

test('a wobble or the bounce past the end of the page leaves it as it is', () => {
  assert.equal(away(true, 500, 496, MAX, H), true);
  assert.equal(away(false, 500, 504, MAX, H), false);
  assert.equal(away(true, 2030, 2000, MAX, H), true);
});

// Safari hands focus back to the menu button when a tapped menu closes, which must not pin the bar; a keyboard's focus still does.
test('only keyboard focus keeps the bar from sliding away', () => {
  const css = readFileSync(new URL('../packages/nk-design-system/css/chrome.css', import.meta.url), 'utf8');
  assert.match(css, /\.nk-top--away:not\(:has\(:focus-visible\)\)/);
});

// Found on the live site: the script ran before the stylesheet had made the bar stick, gave up, and the bar never slid.
test('a bar that only starts to stick after the script has run still slides', async (t) => {
  const classes = new Set();
  const bar = { offsetHeight: H, querySelector: () => null, classList: { toggle: (n, on) => (on ? classes.add(n) : classes.delete(n)) } };
  let position = 'static';
  let scroll;
  const fake = { document: { querySelector: () => bar, documentElement: { scrollHeight: MAX } }, scrollY: 0, innerHeight: 600,
    getComputedStyle: () => ({ position }), matchMedia: () => ({ matches: false }), addEventListener: (_, f) => { scroll = f; } };
  Object.assign(globalThis, fake);
  t.after(() => { for (const k of Object.keys(fake)) delete globalThis[k]; });
  await import('../packages/nk-design-system/js/top.js?late-styles');
  position = 'sticky';
  globalThis.scrollY = 300;
  scroll();
  assert.ok(classes.has('nk-top--away'));
});
