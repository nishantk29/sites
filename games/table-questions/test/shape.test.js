import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import test from 'node:test';

const read = (p) => readFileSync(p, 'utf8');

test('the 404 sends people home', () => {
  const page = read('public/404.html');
  assert.match(page, /href="https:\/\/gamenight\.hatethespurs\.com\/"/);
  assert.match(page, /Go to Game Night home/);
});

test('follows the system color scheme with no toggle', () => {
  const css = read('public/styles.css');
  const all = `${read('public/index.html')}\n${read('public/js/app.js')}\n${css}`;
  assert.match(css, /prefers-color-scheme:\s*dark/);
  assert.match(read('public/index.html'), /color-scheme" content="light dark"/);
  assert.doesNotMatch(all, /dark mode|theme toggle|data-theme/i);
});

// Updated for the hub look: this used to demand Rubik. Geist (shipped by the kit) is the only face now.
test('uses the family kit and ships Geist only', () => {
  assert.match(read('public/index.html'), /href="\/family\.css"/);
  assert.ok(existsSync('public/fonts/geist-var.woff2'));
  assert.ok(!existsSync('public/fonts/rubik-var.woff2'));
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

test('every screen and page wears the standard top bar, and Help has a page of its own', () => {
  const bar = read('public/js/header.js');
  assert.match(bar, /f-header f-header--std/);
  assert.match(bar, /https:\/\/gamenight\.hatethespurs\.com\//);
  assert.match(bar, /class="f-header-help" href="\/help"/);
  for (const page of ['public/help.html', 'public/404.html']) {
    const html = read(page);
    assert.match(html, /<body class="f-std">/);
    assert.match(html, /<a class="f-skip" href="#main">/);
    assert.match(html, /<header class="f-header f-header--std">/);
    assert.match(html, /<main id="main"/);
    assert.equal((html.match(/f-btn--primary/g) || []).length, 1, page);
  }
  assert.match(read('public/index.html'), /<body class="f-std">/);
  // The app draws the bar on every screen, including the room pages.
  assert.equal((read('public/js/app.js').match(/\bbar\(\),/g) || []).length, 5);
  assert.match(read('public/js/online.js'), /topBar\(/);
});
