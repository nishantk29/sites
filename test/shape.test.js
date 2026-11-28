import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(path, 'utf8');

test('the noir 404 sends people home', () => {
  const page = read('public/404.html');
  assert.match(page, /This page slipped into the shadows/);
  assert.match(page, /href="https:\/\/gamenight\.hatethespurs\.com\/"/);
  assert.match(page, /href="\/"/);
  assert.match(page, /Go to Game Night home/);
});

test('the page follows the system color scheme and has no theme toggle', () => {
  const css = read('public/styles.css');
  const html = read('public/index.html');
  const app = read('public/js/app.js');
  assert.match(css, /prefers-color-scheme:\s*dark/);
  assert.match(html, /color-scheme" content="light dark"/);
  assert.doesNotMatch(`${html}\n${app}\n${css}`, /dark mode|theme toggle|data-theme/i);
});

test('deploy is blocked until the tests pass', () => {
  const src = read('scripts/deploy.mjs');
  const testAt = src.indexOf('rules.test.js');
  const tokenAt = src.indexOf('CLOUDFLARE_API_TOKEN');
  const wranglerAt = src.indexOf('wrangler');
  assert.ok(testAt !== -1 && testAt < tokenAt && tokenAt < wranglerAt);
  assert.match(src, /Deploy blocked: tests failed/);
});
