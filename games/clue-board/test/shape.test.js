import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import test from 'node:test';

const read = (p) => readFileSync(p, 'utf8');

const SHARED = /<!-- (gk|nk)-(header|theme)[\s\S]*?<!-- \/\1-\2 -->/g; // the shared light/dark button and script (packages/foundation/theme.mjs) are not an app's own toggle

test('the 404 sends people home', () => {
  const page = read('public/404.html');
  assert.match(page, /href="https:\/\/gamenight\.hatethespurs\.com\/"/);
  assert.match(page, /Go to Game Night home/);
});

test('follows the system colour scheme unless the shared light/dark choice is set (no toggle of its own)', () => {
  const css = read('public/styles.css');
  const all = `${read('public/index.html')}\n${read('public/js/app.js')}`; // the CSS may carry the data-theme override the hub also has
  assert.match(css, /prefers-color-scheme:\s*dark/);
  assert.match(read('public/index.html'), /color-scheme" content="light dark"/);
  assert.doesNotMatch(all.replace(SHARED, '').replace(/<style>[\s\S]*?<\/style>/g, ''), /theme toggle|data-theme/i);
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

// docs/design-standard.md: every page wears the kit's top bar and footer (logo to this game's home, Game Night and Help
// icons; credits and the maker), the home screen is the kit's template, and every other screen is the kit's two-pane frame.
test('the kit top bar, footer and home template are on every page, and screens use the two-pane frame', () => {
  for (const page of ['public/index.html', 'public/help.html', 'public/404.html', 'public/credits.html']) {
    const html = read(page);
    assert.match(html, /<body class="f-std">/, page);
    assert.match(html, /<!-- gk-header \{"name":"Clue Board"\} --><header class="f-header f-header--game">[\s\S]*class="f-header-home" href="\/"[\s\S]*class="f-header-gn f-family-link" href="https:\/\/gamenight\.hatethespurs\.com\/"[^>]*>[\s\S]*?class="f-family-link__label">Game Night<[\s\S]*class="f-header-help" href="\/help" aria-label="How to play and FAQ"/, page);
    assert.match(html, /<footer class="f-footer f-footer--game">[\s\S]*href="\/credits"[\s\S]*href="https:\/\/sites\.hatethespurs\.com\/">Made by hatethespurs/, page);
    assert.doesNotMatch(html, /All games/, page);
  }
  assert.match(read('public/index.html'), /<body class="f-std">\s*<a class="f-skip" href="#main">/);
  const app = read('public/js/app.js');
  assert.match(app, /from '\.\/home\.js'/);
  assert.match(app, /homeHtml\(\{/);
  assert.doesNotMatch(app, /All games|f-header--std/);
  assert.match(read('public/js/dom.js'), /class: `f-wrap\$\{play \? ' f-wrap--play' : ''\}/);
  for (const f of ['app.js', 'game-ui.js', 'editor.js']) assert.doesNotMatch(read(`public/js/${f}`), /class: [`']wrap/, f);
  assert.doesNotMatch(read('public/styles.css'), /\.wrap\{/);
});
