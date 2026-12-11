import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(path, 'utf8');

const SHARED = /<!-- (gk|nk)-(header|theme)[\s\S]*?<!-- \/\1-\2 -->/g; // the shared light/dark button and script (packages/foundation/theme.mjs) are not an app's own toggle

test('the 404 sends people home', () => {
  const page = read('public/404.html');
  assert.match(page, /Page not found/);
  assert.match(page, /href="https:\/\/gamenight\.hatethespurs\.com\/"/);
  assert.match(page, /href="\/"/);
  assert.match(page, /All the games on Game Night/);
});

test('the page follows the system color scheme unless the shared light/dark choice is set (no toggle of its own)', () => {
  const css = read('public/styles.css');
  const html = read('public/index.html');
  const app = read('public/js/app.js');
  assert.match(css, /prefers-color-scheme:\s*dark/);
  assert.match(html, /color-scheme" content="light dark"/);
  assert.doesNotMatch(`${html}\n${app}`.replace(SHARED, '').replace(/<style>[\s\S]*?<\/style>/g, ''), /theme toggle|data-theme/i);
});

test('deploy is blocked until the tests pass', () => {
  const src = read('scripts/deploy.mjs');
  const testAt = src.indexOf('rules.test.js');
  const tokenAt = src.indexOf('CLOUDFLARE_API_TOKEN');
  const wranglerAt = src.indexOf('wrangler');
  assert.ok(testAt !== -1 && testAt < tokenAt && tokenAt < wranglerAt);
  assert.match(src, /Deploy blocked: tests failed/);
});

// docs/design-standard.md: every page wears the kit's top bar and footer (the game's logo to its home, the Game Night
// and Help icons; credits and the maker), and the home screen is the kit's template (js/home.js).
test('the kit top bar, footer and home template are on every page', () => {
  for (const page of ['public/index.html', 'public/help.html', 'public/404.html', 'public/credits.html']) {
    const html = read(page);
    assert.match(html, /<body class="f-std">/, page);
    assert.match(html, /<!-- gk-header \{"name":"Bluff Dice"\} --><header class="f-header f-header--game">[\s\S]*class="f-header-home" href="\/"[\s\S]*class="f-header-gn f-family-link" href="https:\/\/gamenight\.hatethespurs\.com\/"[^>]*>[\s\S]*?class="f-family-link__label">Game Night<[\s\S]*class="f-header-help" href="\/help" aria-label="How to play and FAQ"/, page);
    assert.match(html, /<footer class="f-footer f-footer--game">[\s\S]*href="\/credits"[\s\S]*href="https:\/\/sites\.hatethespurs\.com\/">Made by hatethespurs/, page);
    assert.doesNotMatch(html, /All games/, page);
  }
  assert.match(read('public/index.html'), /<body class="f-std">\s*<a class="f-skip" href="#main">/);
  const app = read('public/js/app.js');
  assert.match(app, /from '\.\/home\.js'/);
  assert.match(app, /homeHtml\(\{/);
  assert.doesNotMatch(app, /All games|f-header--std/);
  assert.doesNotMatch(read('public/js/online.js'), /headerHtml|header\(\)/);
});
