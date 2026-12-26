import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import test from 'node:test';

const read = (p) => readFileSync(p, 'utf8');

const SHARED = /<!-- (gk|nk)-(header|theme)[\s\S]*?<!-- \/\1-\2 -->/g; // the shared light/dark button and script (packages/foundation/theme.mjs) are not an app's own toggle

test('the 404 sends people home', () => {
  const page = read('public/404.html');
  assert.match(page, /href="https:\/\/gamenight\.hatethespurs\.com\/"/);
  assert.match(page, /Page not found/);
  assert.match(page, /href="\/">Back to Last Letter/);
});

test('follows the system colour scheme unless the shared light/dark choice is set (no toggle of its own)', () => {
  const css = read('public/styles.css');
  const all = `${read('public/index.html')}\n${read('public/js/app.js')}`;
  assert.match(css, /prefers-color-scheme:\s*dark/);
  assert.match(read('public/index.html'), /color-scheme" content="light dark"/);
  assert.doesNotMatch(all.replace(SHARED, '').replace(/<style>[\s\S]*?<\/style>/g, ''), /theme toggle|data-theme/i);
});

// Updated from "ships Rubik": the hub look is Rubik only, and the kit ships rubik-var.woff2 via /family.css.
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

// Nishant, 2026-12-10: Last Letter keeps its own home layout (hero left, setup form and actions right) and gains the kit
// top bar and footer. How to play lives on /help, behind the top bar's help icon; no page links "All games".
test('the kit top bar and footer are on every page, and How to play is off the home screen', () => {
  for (const page of ['index.html', 'help.html', '404.html', 'credits.html']) {
    const html = readFileSync(new URL(`../public/${page}`, import.meta.url), 'utf8');
    assert.match(html, /<!-- gk-header \{"name":"Last Letter","menu":true\} --><header class="f-header f-header--game">/, page);
    assert.match(html, /<!-- gk-footer \{"sites":true\} --><footer class="f-footer f-footer--game">/, page);
    assert.doesNotMatch(html, /All games/, page);
  }
  const app = readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
  assert.doesNotMatch(app, /All games/);
  const home = app.slice(app.indexOf('function homePage()'), app.indexOf('function howPage()'));
  assert.doesNotMatch(home, /'How to play'/);
});
