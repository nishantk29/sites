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

test('every screen keeps controls inside the 16px inset: the screen pads its sides and no pane or button sets a negative margin', () => {
  const css = read('public/styles.css');
  assert.match(css, /\.screen\{[^}]*padding:var\(--f-s5\) var\(--f-s4\) var\(--f-s7\)/);
  assert.doesNotMatch(css, /margin(-left|-right|-inline)?:\s*-/);
  assert.match(css, /\.gr-actions\{[^}]*grid-template-columns/);
});

test('type stays on the scale and controls are 52px', () => {
  const css = read('public/styles.css');
  const sizes = [...css.matchAll(/font-size:(\d+)px/g)].map((m) => Number(m[1]));
  for (const n of sizes) assert.ok([15, 17, 20, 22, 28, 40, 64].includes(n), `font-size ${n}px is off the scale`);
  assert.match(css, /\.gr-btn\{min-height:52px/);
  assert.match(css, /\.gr-input\{min-height:52px;height:52px/);
});

test('a lifted selected card clears the row above it', () => {
  const css = read('public/styles.css');
  const lift = Number(/\.gr-card\.ct-card--selected\{[^}]*translateY\(-(\d+)px\)/.exec(css)?.[1]);
  const gap = Number(/const ROW_GAP = (\d+)/.exec(read('public/js/app.js'))?.[1]);
  assert.ok(lift > 0 && gap >= lift + 3 + 4);
});

test('rules name the source and label the variation and house choices', () => {
  const rules = read('RULES.md');
  assert.match(rules, /pagat\.com\/rummy\/ginrummy\.html/);
  assert.match(rules, /House choices/i);
  assert.match(rules, /gin bonus of 25 and an undercut bonus of 25/);
  assert.match(read('public/help.html'), /25 for gin and 25 for an undercut/);
  assert.match(read('public/js/engine.js'), /GIN_BONUS = 25/);
  assert.match(read('public/js/engine.js'), /UNDERCUT_BONUS = 25/);
});
