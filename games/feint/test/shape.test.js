import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import test from 'node:test';

const read = (p) => readFileSync(p, 'utf8');

test('the 404 sends people home', () => {
  const page = read('public/404.html');
  assert.match(page, /href="https:\/\/gamenight\.hatethespurs\.com\/"/);
  assert.match(page, /<!-- gk-notfound \{"name":"[^"]+"\} -->/);
  assert.match(page, /All the games on Game Night/);
});

test('follows the system colour scheme with no toggle', () => {
  const css = read('public/styles.css');
  // The kit's top bar carries the theme toggle (the spec asks for it); the game's own code has none.
  const all = `${read('public/js/app.js')}\n${read('public/js/engine.js')}`;
  assert.match(css, /prefers-color-scheme:\s*dark/);
  // The kit's toggle sets data-theme on <html>; the game's CSS must follow it, not only the system setting.
  assert.match(css, /:root\[data-theme="dark"\]/);
  assert.match(css, /:root:not\(\[data-theme="light"\]\)/);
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

test('wears the kit top bar and footer, and builds home from the kit template', () => {
  for (const page of ['public/index.html', 'public/help.html', 'public/404.html']) {
    const html = read(page);
    assert.match(html, /<!-- gk-header \{"name":"[^"]+"\} -->/, page);
    assert.match(html, /<!-- gk-footer \{\} -->/, page);
    assert.doesNotMatch(html, /All games/, page);
  }
  assert.match(read('public/js/app.js'), /homeHtml\(\{/);
  for (const fn of ['savedGame', 'backStack', 'guardLeave', 'mountMenu']) assert.match(read('public/js/app.js'), new RegExp(`\\b${fn}\\(`), fn);
});

test('regression: inputs are 52px tall (WebKit ignores min-height on form controls)', () => {
  assert.match(read('public/styles.css'), /\.fn-input\{[^}]*\bheight:52px/);
});

test('the setup step holds the computer level; home holds no settings', () => {
  const app = read('public/js/app.js');
  assert.match(app, /loadLevel\('feint'\)/);
  assert.match(app, /saveLevel\('feint'/);
  const home = /home: \(\) => \{[\s\S]*?\n  \},\n\n  setup/.exec(app)[0];
  assert.doesNotMatch(home, /Level|level/);
});

test('the service worker lists every script the page loads', () => {
  const sw = read('public/sw.js');
  for (const f of ['/js/app.js', '/js/engine.js', '/js/ai.js', '/js/card-table/ai/ismcts.js', '/js/card-table/ai/levels.js']) assert.ok(sw.includes(`'${f}'`), f);
});
