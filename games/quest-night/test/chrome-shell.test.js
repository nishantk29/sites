// The page shell: the top bar and footer are static kit markup outside #app (never written by JS), the Help icon goes to
// /help, and the help page carries the rules that the home screen no longer does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rd = (f) => fs.readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');
const idx = rd('index.html');
const help = rd('help.html');

test('the kit top bar and footer are marker blocks in index.html, outside the app container', () => {
  assert.match(idx, /<!-- gk-header \{"name":"Quest Night","menu":true\} --><header class="f-header f-header--game">/);
  assert.match(idx, /<!-- gk-footer \{"sites":true\} --><footer class="f-footer f-footer--game">/);
  const app = idx.indexOf('<div id="app"></div>');
  assert.ok(idx.indexOf('<!-- gk-header') < app && app < idx.indexOf('<!-- gk-footer'), 'header, then app, then footer');
});

test('JS never writes a header or footer (the foundation rule: chrome is static HTML)', () => {
  for (const f of fs.readdirSync(new URL('../public/js/', import.meta.url))) {
    if (!f.endsWith('.js')) continue;
    assert.doesNotMatch(rd('js/' + f), /<(header|footer)\b/i, f);
  }
});

test('the Help icon goes to /help, and help.html exists as a text page with the rules', () => {
  assert.match(idx, /class="f-header-help" href="\/help"/);
  assert.match(help, /<!-- gk-header \{"name":"Quest Night","menu":true\} --><header class="f-header f-header--game">/);
  assert.match(help, /<main id="main" class="f-textpage">/);
  assert.match(help, /<h1>How to play<\/h1>/);
  for (const h of ['Setup', 'A round', 'How it ends', 'Table sizes', 'Roles', 'Real cards and house rules']) assert.match(help, new RegExp(`<h2>${h}</h2>`));
  assert.match(help, /<tr><td class="f-num">5<\/td><td class="f-num">3 \/ 2<\/td><td>2, 3, 2, 3, 3<\/td><\/tr>/);
  assert.match(help, /<b>The Watcher<\/b>: Sees Evil \(not the Shade\)/);
});

test('the home screen carries no rules: the How to play section is gone, the link to the page stays', () => {
  const app = fs.readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
  const home = app.slice(app.indexOf('function home('), app.indexOf('function rulesPage('));
  assert.doesNotMatch(home, /how-sec|class="f-rules how"|Pick\.|Quest\.<\/b>/);
  assert.match(home, /<a class="f-btn f-btn--secondary" href="#\/rules">How to play<\/a>/);
});
