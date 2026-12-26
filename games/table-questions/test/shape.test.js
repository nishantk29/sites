import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import test from 'node:test';

const read = (p) => readFileSync(p, 'utf8');

const SHARED = /<!-- (gk|nk)-(header|theme)[\s\S]*?<!-- \/\1-\2 -->/g; // the shared light/dark button and script (packages/foundation/theme.mjs) are not an app's own toggle

test('the 404 sends people home', () => {
  const page = read('public/404.html');
  assert.match(page, /href="https:\/\/gamenight\.hatethespurs\.com\/"/);
  assert.match(page, /All the games on Game Night/);
  assert.match(page, /Back to Table Questions/);
});

test('follows the system color scheme unless the shared light/dark choice is set (no toggle of its own)', () => {
  const css = read('public/styles.css');
  const all = `${read('public/index.html')}\n${read('public/js/app.js')}`;
  assert.match(css, /prefers-color-scheme:\s*dark/);
  assert.match(read('public/index.html'), /color-scheme" content="light dark"/);
  assert.doesNotMatch(all.replace(SHARED, '').replace(/<style>[\s\S]*?<\/style>/g, ''), /theme toggle|data-theme/i);
});

// Updated for the hub look: this used to demand Rubik. Rubik (shipped by the kit) is the only face now.
test('uses the family kit and ships the kit Rubik, not Geist', () => {
  assert.match(read('public/index.html'), /href="\/family\.css"/);
  assert.ok(existsSync('public/fonts/rubik-var.woff2'));
  assert.ok(!existsSync('public/fonts/geist-var.woff2'));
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

// Nishant, 2026-12-10: the games template. The kit top bar (logo home, Game Night and help icons) and footer are static
// on every page, so the screens no longer draw a bar; the help icon opens How to play over the current screen.
test('every page wears the kit top bar and footer, and Help has a page of its own', () => {
  for (const page of ['public/index.html', 'public/help.html', 'public/404.html', 'public/credits.html']) {
    const html = read(page);
    assert.match(html, /<body class="f-std">/, page);
    assert.match(html, /<a class="f-skip" href="#main">/, page);
    assert.match(html, /<!-- gk-header \{"name":"Table Questions","menu":true\} --><header class="f-header f-header--game">/, page);
    assert.match(html, /<!-- gk-footer \{"sites":true\} --><footer class="f-footer f-footer--game">/, page);
    assert.doesNotMatch(html, /All games/, page);
  }
  for (const page of ['public/help.html', 'public/404.html']) {
    const html = read(page);
    assert.match(html, /<main id="main"/);
    assert.equal((html.match(/f-btn--primary/g) || []).length, 1, page);
  }
  assert.ok(!existsSync('public/js/header.js'), 'the old top bar is gone');
  const app = read('public/js/app.js');
  assert.match(app, /querySelector\('\.f-header-help'\)\?\.addEventListener\('click', openHelp\)/);
  assert.match(app, /homeHtml\(\{/);
  const start = app.slice(app.indexOf('function startScreen()'), app.indexOf('function onStart('));
  assert.doesNotMatch(start, /'How to play'/);
});
