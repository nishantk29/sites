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

test('regression: native selects get a real 52px height (WebKit ignores min-height on them)', () => {
  assert.match(read('public/styles.css'), /\.pd-input,\.pd-select\{[^}]*\bheight:52px/);
});

test('regression: the in-game Menu bar is attached to the table, not left detached', () => {
  const src = read('public/js/app.js');
  assert.match(src, /screen\.prepend\(bar\)/);
  assert.ok(src.indexOf('screen.prepend(bar)') < src.indexOf('mountMenu({ mount: bar'));
});

test('regression: the hand never overlaps cards, so no card text is clipped', () => {
  const css = read('public/styles.css');
  assert.match(css, /\.pd-fan\{display:grid;/);
  assert.doesNotMatch(css, /margin:0 0 0 calc\(var\(--f-s5\) \* -1/);
});

test('the town picture has one house for each plot, coral roofs only on finished quarters, and marks only new houses', async () => {
  const { streetArt } = await import('../public/js/street.js');
  const count = (svg, re) => (svg.match(re) || []).length;
  const svg = streetArt([{ colour: 'sky', plots: 3, size: 3, built: 1, fresh: 1 }, { colour: 'moss', plots: 2, size: 3, built: 0, fresh: 0 }]);
  assert.equal(count(svg, /class="pd-house/g), 5);
  assert.equal(count(svg, /is-new/g), 1);
  assert.equal(count(svg, /fill="#FF6B4A"/g), 3 + 1, 'three roofs and one flag');
  assert.equal(count(streetArt([]), /class="pd-house/g), 0);
  const big = streetArt(['sky', 'moss', 'rose', 'teal', 'ember', 'plum'].map((colour) => ({ colour, plots: 3, size: 3, built: 0, fresh: 0 })));
  assert.equal(count(big, /class="pd-house/g), 18, 'a town in two rows keeps every house');
});
