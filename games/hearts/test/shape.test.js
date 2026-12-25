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
    assert.match(html, /<!-- gk-header \{"name":"[^"]+","menu":true\} -->/, page);
    assert.match(html, /<!-- gk-footer \{"sites":true\} -->/, page);
    assert.doesNotMatch(html, /All games/, page);
  }
  assert.match(read('public/js/app.js'), /homeHtml\(\{/);
  for (const fn of ['savedGame', 'backStack', 'guardLeave', 'mountMenu']) assert.match(read('public/js/app.js'), new RegExp(`\\b${fn}\\(`), fn);
});

test('regression: inputs are 52px tall (WebKit ignores min-height on form controls)', () => {
  assert.match(read('public/styles.css'), /\.ht-input\{[^}]*\bheight:52px/);
});

test('regression: a lifted selected card clears the row above it', () => {
  const css = read('public/styles.css');
  const lift = Number(/\.ht-card\.ct-card--selected\{[^}]*translateY\(-(\d+)px\)/.exec(css)?.[1]);
  const gap = Number(/const ROW_GAP = (\d+)/.exec(read('public/js/app.js'))?.[1]);
  assert.ok(lift > 0 && gap >= lift + 3 + 4, `row gap ${gap} must exceed lift ${lift} plus the 3px outline`);
  // A short phone lays the second row over the foot of the first instead (--ct-gap in felt.css); packages/card-table/test/faces.test.mjs
  // holds that to the same promise: the rank and suit above stay clear of a lifted card.
  assert.match(read('public/js/app.js'), /rowGap: Number\.isNaN\(gap\) \? ROW_GAP : gap/);
});

test('help and RULES.md agree on the choices: no first-trick points, moon adds 26, tie plays on', () => {
  const help = read('public/help.html');
  const rules = read('RULES.md');
  assert.match(help, /No points on the first trick/);
  assert.match(help, /each of the other three players adds 26/);
  assert.match(help, /one more hand is played/);
  assert.match(rules, /pagat\.com\/reverse\/hearts\.html/);
  assert.match(rules, /each of\s+the other three players adds 26/);
});

test('the hub entry is visible (owner approved 2026-12-14)', () => {
  const app = JSON.parse(read('app.json'));
  assert.equal(app.hub[0].visible, true);
});
