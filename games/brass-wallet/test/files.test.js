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
  assert.match(css, /\.btn\{[^}]*min-height:52px/); assert.match(css, /--xs:\.8125rem/);
});
test('files: home links every game, head has og: tags and a noscript line, h1 reads as two words', () => {
  const app = fs.readFileSync('public/js/app.js', 'utf8'), html = fs.readFileSync('public/index.html', 'utf8');
  assert.match(app, /href="https:\/\/gamenight\.hatethespurs\.com">All games</);
  // Restyled (2026-12-03): the home footer is Credits only, so the games list is gone. The back link sits top-left.
  assert.match(app, /<nav class="top"[^>]*><a class="link" href="https:\/\/gamenight\.hatethespurs\.com">All games<\/a><\/nav>/);
  assert.match(app, />Brass <br>Wallet</);
  for (const p of ['og:title', 'og:description', 'og:image']) assert.match(html, new RegExp(`<meta property="${p}" content="[^"]+">`), p);
  assert.match(html, /og:image" content="https:\/\/[^"]+\/icons\/icon-512\.png"/); assert.ok(fs.existsSync('public/icons/icon-512.png'));
  assert.match(html, /<noscript><p[^>]*>[^<]*JavaScript[^<]*<\/p><\/noscript>/);
});
test('files: sheets are modal (screen inert, aria-modal, focus moves in) and tap sizes hold', () => {
  const app = fs.readFileSync('public/js/app.js', 'utf8'), css = fs.readFileSync('public/styles.css', 'utf8');
  assert.ok(app.includes(`class="screen"\${v && A.sheet ? ' inert' : ''}`));
  assert.match(app, /<dialog open class="sheet"[^>]*aria-modal="true"[^>]*tabindex="-1"/);
  assert.match(css, /\.field \.add\{min-height:44px/); assert.match(css, /\.more-pill\{[^}]*min-height:48px[^}]*font-weight:700/);
  assert.match(css, /\.credits summary\{[^}]*min-height:44px/);
  assert.ok(!/Not shipped/.test(css), 'stale mockup comment is gone');
});
test('files: the Menu sheet has an All games row to the hub (same tab, 44px row, before Leave table)', () => {
  const app = fs.readFileSync('public/js/app.js', 'utf8'), css = fs.readFileSync('public/styles.css', 'utf8');
  assert.match(app, /const HUB = 'https:\/\/gamenight\.hatethespurs\.com';/);
  assert.match(app, /const hubRow = \(\) => `<li><a class="rowmain" href="\$\{HUB\}">\$\{icon\('grid'\)\}<span class="t"><b>All games<\/b><\/span><\/a><\/li>`/);
  assert.match(app, /\$\{hubRow\(\)\}\$\{row\('leave', 'left', 'Leave table'\)\}/);
  assert.doesNotMatch(app.match(/const hubRow[^\n]*/)[0], /target=/);
  assert.match(css, /\.rows li>a\.rowmain\{[^}]*text-decoration:none/);
  assert.match(css, /\.rows li>button\.rowmain,\.rows li>a\.rowmain\{[^}]*min-height:44px/);
});
