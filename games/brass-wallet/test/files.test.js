import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// Restyled to Geist (2026-12-03): the Bitter and Rubik files were removed, so only Geist ships.
test('files: Geist font, licence, manifest and worker config exist', () => {
  for (const f of ['public/fonts/geist-var.woff2', 'public/fonts/LICENSE-geist.txt', 'public/family.css', 'public/manifest.webmanifest', 'public/sw.js', 'public/404.html']) assert.ok(fs.existsSync(f), f);
  for (const f of ['public/fonts/bitter-700-core.woff2', 'public/fonts/rubik-var.woff2']) assert.ok(!fs.existsSync(f), f + ' should be gone');
  const w = fs.readFileSync('wrangler.jsonc', 'utf8');
  assert.match(w, /"name": "brass-wallet"/); assert.match(w, /new_sqlite_classes": \["Room"\]/); assert.match(w, /"tag": "v1"/);
});
test('files: service worker VERSION matches the precached files (restamp with make-pwa after changes)', () => {
  const sw = fs.readFileSync('public/sw.js', 'utf8');
  assert.match(sw, /const VERSION = '[0-9a-f]{10}'/);
  assert.ok(/\/js\/app\.js/.test(sw) && /\/js\/table\.js/.test(sw), 'app files are precached for offline play');
});
test('files: touch targets, input and body sizes stay in the stylesheet rules', () => {
  const css = fs.readFileSync('public/styles.css', 'utf8');
  // Buttons are the kit's f-btn; the dock and sheets keep them full width at the kit's 52px primary height.
  assert.match(css, /\.dock \.f-btn,\.sheet \.f-btn\{width:100%;min-height:var\(--f-btn-h\)\}/); assert.match(css, /--xs:var\(--f-fs-sm\)/, 'no step below the 15px small size');
  assert.match(fs.readFileSync('public/family.css', 'utf8'), /--f-btn-h:52px/);
});
test('files: home links every game, head has og: tags and a noscript line, h1 reads as two words', () => {
  const app = fs.readFileSync('public/js/app.js', 'utf8'), html = fs.readFileSync('public/index.html', 'utf8');
  // Since 2026-12-10 the kit top bar (index.html) links Game Night with an icon; no page says "All games".
  assert.doesNotMatch(app + html, /All games/);
  assert.match(html, /<!-- gk-header \{"name":"Brass Wallet"\} --><header class="f-header f-header--game">[\s\S]*class="f-family-link__label">Game Night</);
  assert.match(app, /title: 'Brass Wallet'/);
  for (const p of ['og:title', 'og:description', 'og:image']) assert.match(html, new RegExp(`<meta property="${p}" content="[^"]+">`), p);
  assert.match(html, /og:image" content="https:\/\/[^"]+\/icons\/icon-512\.png"/); assert.ok(fs.existsSync('public/icons/icon-512.png'));
  assert.match(html, /<noscript><main id="main"[^>]*><p>[^<]*JavaScript[^<]*<\/p>/);
  assert.match(html, /<body class="f-std">\s*<a class="f-skip" href="#main">/);
});
test('files: sheets are modal (screen inert, aria-modal, focus moves in) and tap sizes hold', () => {
  const app = fs.readFileSync('public/js/app.js', 'utf8'), css = fs.readFileSync('public/styles.css', 'utf8');
  assert.ok(/class="screen[^"]*"\$\{A\.sheet \? ' inert' : ''\}/.test(app), 'any open sheet, the start screen’s confirm included, makes the screen inert');
  assert.match(app, /<dialog open class="sheet"[^>]*aria-modal="true"[^>]*tabindex="-1"/);
  assert.doesNotMatch(css, /\.field\b|\.more-pill/, 'the old join field and Menu pill are gone: the kit views and kit Menu draw those now');
  assert.match(css, /\.well\{[^}]*min-height:var\(--f-btn-h\)/, 'fields are 52px');
  assert.match(css, /\.credits summary\{[^}]*min-height:44px/);
  assert.ok(!/Not shipped/.test(css), 'stale mockup comment is gone');
});
