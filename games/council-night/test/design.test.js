// The Gilded Chamber on the Game Night design standard (2026-12-10, DESIGN.md, docs/design-standard.md): the kit draws
// the shell, header, cards and buttons; the game sets five variables, a gold accent, paper and ink, dark by the system scheme.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { check } from '../scripts/contrast.mjs';

const read = (f) => fs.readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');
const WEB_CSS = ['styles.css', 'transit.css', 'fx.css', 'motion.css', 'redesign.css', 'setup.css'];
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');

test('every text pair is at least 4.5:1 in light and dark', () => {
  const rows = check();
  assert.equal(new Set(rows.map((r) => r.mode)).size, 2);
  assert.deepEqual(rows.filter((r) => !(r.r >= 4.5)).map((r) => `${r.mode}: ${r.pair} ${r.r.toFixed(2)}`), []);
});

test('the kit is linked first, and the page is paper in light and dark', () => {
  for (const f of ['index.html', '404.html']) {
    const h = read(f);
    const sheets = [...h.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(sheets[0], '/family.css', f);
    assert.match(h, /color-scheme:light dark|name="color-scheme" content="light dark"/, f);
  }
  const s = read('styles.css');
  assert.match(s, /@media \(prefers-color-scheme:dark\)\{\s*:root(?::not\(\[data-theme="light"\]\))?\{\s*--f-bg:#08190F; --f-ink:#ECFAF1;/);
});

test('the accent is set once, on :root, and nowhere else in the web CSS', () => {
  const all = WEB_CSS.map((f) => strip(read(f))).join('\n');
  assert.equal((all.match(/#E39A01/gi) || []).length, 1);
  assert.equal((all.match(/--f-accent:/g) || []).length, 1);
});

test('surfaces: the kit\'s 3px ink outline, 4px corners and no shadow at rest; no blur, glow or soft shadow anywhere', () => {
  const kit = read('family.css');
  assert.match(kit, /\.f-box,\.f-hero\{border:var\(--f-border\) solid var\(--f-ink\);border-radius:var\(--f-r-inset\);/);
  assert.doesNotMatch(kit.match(/\.f-box,\.f-hero\{[^}]*\}/)[0], /box-shadow/); // no shadow at rest
  assert.match(read('js/app.js'), /<section class="f-hero home-hero">/);
  assert.doesNotMatch(read('styles.css'), /--lift-[12]:/); // the kit's --f-shadow and --f-shadow-sm only
  for (const f of WEB_CSS) {
    const c = strip(read(f));
    assert.doesNotMatch(c, /drop-shadow\(|blur\(/, f);
    assert.doesNotMatch(c, /box-shadow:[^;}]*rgba\(/, f);
  }
});

test('every page is the kit\'s lead pane and side pane (f-wrap), and a game is a lead and a side pane too', () => {
  const app = read('js/app.js');
  for (const fn of ['home', 'rulesPage']) {
    const body = app.match(new RegExp(`function ${fn}\\([^)]*\\) \\{[\\s\\S]*?\\n\\}`))?.[0] || '';
    assert.match(body, /<main id="main" class="f-wrap/, fn); assert.match(body, /f-pane f-pane--lead/, fn); assert.match(body, /f-pane f-pane--side/, fn);
  }
  assert.match(app, /const entryPage = [^\n]*<main id="main" class="f-wrap rm-entrypage"><div class="field">[^\n]*<div class="rest">[^\n]*data-slot="entry"/); // Host and Join: the chamber leads, the shared form beside or under it
  assert.match(app.match(/function gameMain\([^)]*\) \{[\s\S]*?\n\}/)[0], /field\([\s\S]*rest\(/); // the picture leads, the choice sits under or beside it
  assert.match(read('js/table_ui.js'), /class="f-wrap faq"[\s\S]*f-pane--lead[\s\S]*f-pane--side/);
  assert.match(read('js/error-screen.js'), /class="f-error-page err-page"><section class="f-box f-card">/);
});

test('one header and footer: the kit markers in index.html, outside #app; the app draws neither', () => {
  const idx = read('index.html');
  assert.match(idx, /<!-- gk-header \{"name":"Gilded Chamber","menu":true\} --><header class="f-header f-header--game">/);
  assert.match(idx, /<a class="f-header-help" href="\/help"/);
  assert.match(idx, /<!-- gk-footer \{"sites":true\} --><footer class="f-footer f-footer--game">/);
  assert.doesNotMatch(read('js/error-screen.js'), /topBar|<header/);
  const app = read('js/app.js');
  assert.doesNotMatch(app, /<header|<footer|topBar|siteFooter|gn-top|hub-link|appbar-mark/); // the page chrome is static
  for (const f of WEB_CSS) assert.doesNotMatch(read(f), /\.(hub-link|gn-top|appbar)\b/, f);
});
