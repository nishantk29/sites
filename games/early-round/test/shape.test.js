import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import test from 'node:test';
import { TRACKS } from '../public/js/tracks/index.js';
import { CARTS } from '../public/js/core/carts.js';

const read = (p) => readFileSync(p, 'utf8');

test('the 404 sends people home', () => {
  const page = read('public/404.html');
  assert.match(page, /href="https:\/\/gamenight\.hatethespurs\.com\/"/);
  assert.match(page, /<!-- gk-notfound \{"name":"[^"]+"\} -->/);
  assert.match(page, /All the games on Game Night/);
});

test('follows the device, and the menu switch can override it', () => {
  const css = read('public/styles.css');
  assert.match(css, /prefers-color-scheme:\s*dark/);
  assert.match(css, /:root\[data-theme="dark"\]/);
  for (const page of ['index', 'help', '404', 'credits']) assert.match(read(`public/${page}.html`), /<!-- gk-theme \{\} -->/, page);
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
    assert.match(html, /<!-- gk-header \{"name":"Early Round","menu":true\} -->/, page);
    assert.match(html, /<!-- gk-footer \{"sites":true\} -->/, page);
    assert.doesNotMatch(html, /All games/, page);
  }
  assert.match(read('public/js/app.js'), /homeHtml\(\{/);
  assert.match(read('public/js/progress.js'), /\bsavedGame\(/);
  for (const fn of ['backStack', 'guardLeave', 'mountMenu']) assert.match(read('public/js/app.js'), new RegExp(`\\b${fn}\\(`), fn);
});

test('nothing in the page is fetched from anywhere else, and every track and cart has its picture', () => {
  for (const f of readdirSync('public/js', { recursive: true }).filter((n) => n.endsWith('.js'))) assert.doesNotMatch(read(`public/js/${f}`), /https?:\/\/(?!sites\.|gamenight\.)|XMLHttpRequest|sendBeacon/, f);
  for (const f of [...TRACKS.map((q) => q.id), ...CARTS.map((c) => `cart-${c.id}`)]) assert.ok(statSync(`public/art/${f}.webp`).size < 60 * 1024, f);
  assert.ok(statSync('public/art/table.webp').size < 90 * 1024);
});
