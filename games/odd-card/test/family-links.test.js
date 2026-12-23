// Home screen family links, the menu sheet's name, the focus ring and the menu pill (cross-site review, 2026-11-21).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');
const app = read('js/app.js');
const css = read('styles.css');

test('the chrome is static: the kit header and footer sit in index.html, the help icon goes to /help', () => {
  const html = read('index.html');
  assert.match(html, /<!-- gk-header \{"name":"Odd Card","menu":true\} --><header class="f-header f-header--game">/);
  assert.match(html, /<a class="f-header-help" href="\/help"/);
  assert.match(html, /<!-- gk-footer \{"sites":true\} --><footer class="f-footer f-footer--game">/);
  assert.ok(!existsSync(new URL('../public/js/games.js', import.meta.url)), 'the old JS header and footer helpers are gone');
  assert.doesNotMatch(app, /allGamesLink|creditsFooter|<header|<footer/, 'no header or footer is rendered from JS');
});

test('the 404 page is the shared kit page, and the Worker serves it for any other address', () => {
  const nf = read('404.html');
  assert.match(nf, /<!-- gk-notfound \{"name":"The Odd Card"\} --><main id="main" class="f-textpage f-notfound">/);
  const worker = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
  assert.match(worker, /\/404\.html/);
});

test("menu and sheets are the kit's own dialogs (play.js), which name themselves from their title", () => {
  assert.match(app, /mountMenu\(/);
  assert.match(app, /settingsSheet\(/);
  assert.doesNotMatch(app, /function sheetsHTML[\s\S]*role="dialog" aria-modal="true" aria-label="\$\{title\}"/);
});

test('focus ring: :focus-visible on every focusable, 3px, offset 3px (inset where .qa clips)', () => {
  // the ring is the page ink, so it reads in light and dark (ivory on black, near-black on paper)
  assert.match(css, /(^|\n):focus-visible\{outline:3px solid var\(--f-ink\);outline-offset:3px\}/);
  assert.doesNotMatch(css, /outline:4px/);
  assert.doesNotMatch(css, /button:focus-visible,input:focus-visible/);
  assert.match(css, /\.qa\{[^}]*overflow:hidden/);
  assert.match(css, /\.qa summary:focus-visible\{outline-offset:-3px\}/);
});

test('menu button: the kit .f-menu-btn sits at the right of the game bar', () => {
  assert.match(css, /\.bar \.f-menu-btn\{[^}]*margin-left:auto/);
});
