import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import test from 'node:test';

const read = (p) => readFileSync(p, 'utf8');

test('the 404 sends people home', () => {
  const page = read('public/404.html');
  assert.match(page, /href="https:\/\/gamenight\.hatethespurs\.com\/"/);
  assert.match(page, /Go to Game Night home/);
});

test('follows the system colour scheme with no toggle', () => {
  const css = read('public/styles.css');
  const all = `${read('public/index.html')}\n${read('public/js/app.js')}`; // the CSS may carry the data-theme override the hub also has
  assert.match(css, /prefers-color-scheme:\s*dark/);
  assert.match(read('public/index.html'), /color-scheme" content="light dark"/);
  assert.doesNotMatch(all, /dark mode|theme toggle|data-theme/i);
});

test('uses the family kit and ships Geist', () => {
  assert.match(read('public/index.html'), /href="\/family\.css"/);
  assert.ok(existsSync('public/fonts/geist-var.woff2'));
});

test('works offline: manifest and service worker exist', () => {
  assert.ok(existsSync('public/manifest.webmanifest'));
  assert.match(read('public/sw.js'), /caches/);
  assert.match(read('public/js/app.js'), /serviceWorker/);
});

test('deploy is blocked until the tests pass', () => {
  const src = read('scripts/deploy.mjs');
  assert.ok(src.indexOf('--test') < src.indexOf('CLOUDFLARE_API_TOKEN'));
  assert.match(src, /Deploy blocked: tests failed/);
});

// docs/design-standard.md: every page and screen wears the same top bar (All games, the name, Help), and every screen
// is the kit's two-pane frame, so a laptop gets the width and not a phone strip in the middle.
test('the standard top bar and the two-pane frame are on every page and screen', () => {
  const bar = read('public/js/header.js');
  assert.match(bar, /<header class="f-header f-header--std">/);
  assert.match(bar, /class="f-header-home" href="https:\/\/gamenight\.hatethespurs\.com\/"/);
  assert.match(bar, /class="f-header-help" href="\/help"/);
  for (const page of ['public/help.html', 'public/404.html']) {
    const html = read(page);
    assert.match(html, /<body class="f-std">/, page);
    assert.match(html, /<header class="f-header f-header--std">[\s\S]*f-header-home[\s\S]*f-header-help[\s\S]*<\/header>/, page);
    assert.match(html, /<main id="main"/, page);
  }
  assert.match(read('public/index.html'), /<body class="f-std">\s*<a class="f-skip" href="#main">/);
  assert.match(read('public/js/app.js'), /app\.replaceChildren\(topBar\(openHelp\), /);
  assert.match(read('public/js/dom.js'), /class: `f-wrap\$\{play \? ' f-wrap--play' : ''\}/);
  for (const f of ['app.js', 'game-ui.js', 'editor.js']) assert.doesNotMatch(read(`public/js/${f}`), /class: [`']wrap/, f);
  assert.doesNotMatch(read('public/styles.css'), /\.wrap\{/);
});
