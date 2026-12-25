import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import test from 'node:test';

const read = (p) => readFileSync(p, 'utf8');

const SHARED = /<!-- (gk|nk)-(header|theme)[\s\S]*?<!-- \/\1-\2 -->/g; // the shared light/dark button and script (packages/foundation/theme.mjs) are not an app's own toggle

test('the 404 sends people home', () => {
  const page = read('public/404.html');
  assert.match(page, /Page not found/);
  assert.match(page, /href="\/">Back to Imposter Night/);
  assert.match(page, /href="https:\/\/gamenight\.hatethespurs\.com\/"/);
});

test('follows the system colour scheme unless the shared light/dark choice is set (no toggle of its own)', () => {
  const css = read('public/styles.css');
  const all = `${read("public/index.html")}\n${read("public/js/app.js")}`; // the CSS carries the data-theme test override, as the hub does
  assert.match(css, /prefers-color-scheme:\s*dark/);
  assert.match(read('public/index.html'), /color-scheme" content="light dark"/);
  assert.doesNotMatch(all.replace(SHARED, '').replace(/<style>[\s\S]*?<\/style>/g, ''), /theme toggle|data-theme/i);
});

test('uses the family kit and ships Rubik', () => {
  assert.match(read('public/index.html'), /href="\/family\.css"/);
  assert.ok(existsSync('public/fonts/rubik-var.woff2'));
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
test('the kit top bar and footer are on every page, home is the kit template, and screens use the two-pane frame', () => {
  for (const page of ['public/index.html', 'public/help.html', 'public/404.html', 'public/credits.html']) {
    const html = read(page);
    assert.match(html, /<body class="f-std">/, page);
    assert.match(html, /<!-- gk-header \{"name":"Imposter Night","menu":true\} --><header class="f-header f-header--game">[\s\S]*class="f-header-home" href="\/"[\s\S]*class="f-nav-btn"[\s\S]*href="\/help"/, page);
    assert.match(html, /<!-- gk-footer \{"sites":true\} --><footer class="f-footer f-footer--game">[\s\S]*href="\/credits"[\s\S]*Made by hatethespurs/, page);
    assert.doesNotMatch(html, /All games/, page);
  }
  assert.match(read('public/index.html'), /<body class="f-std">\s*<a class="f-skip" href="#main">/);
  const app = read('public/js/app.js');
  assert.match(app, /homeHtml\(\{/);
  assert.match(app, /document\.querySelector\('\.f-header-help'\)\?\.addEventListener\('click'/);
  assert.match(app, /class: `f-wrap\$\{play \? ' f-wrap--play' : ''\}`/);
  assert.doesNotMatch(app, /class: 'wrap/);
  assert.doesNotMatch(read('public/styles.css'), /\.wrap\{/);
});
