// The hub adopts the shared family tokens: family.css is the unmodified shared file, linked first, with the per-site variables set.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { rd, ROOT, rulesFor, stripCss, inlineStyles } from './lib.mjs';

const SHARED = '/workspace/code-team/shared/family/family.css';

test('public/family.css is byte-identical to the shared source of truth', (t) => {
  if (!fs.existsSync(SHARED)) return t.skip('shared copy not on this machine');
  assert.ok(fs.readFileSync(SHARED).equals(fs.readFileSync(ROOT + '/public/family.css')));
});
test('family.css defines the shared tokens and the three button looks', () => {
  const f = rd('public/family.css');
  for (const t of ['--f-accent', '--f-display-font', '--f-bg', '--f-ink', '--f-s4', '--f-fs-md', '--f-btn-h', '--f-tap', '--f-header-h', '--f-press']) assert.ok(f.includes(t + ':'), t);
  for (const c of ['.f-btn--primary', '.f-btn--secondary', '.f-btn--danger', '.f-header', '.f-footer']) assert.ok(f.includes(c), c);
});
for (const page of ['index.html', '404.html', 'error.html']) {
  test(`${page}: family.css is linked first, before any other stylesheet`, () => {
    const html = rd('public/' + page);
    const links = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]*>/g)].map((m) => m[0]);
    assert.match(links[0], /href="\/family\.css"/);
    const rest = html.replace(/<!-- gk-theme[\s\S]*?<!-- \/gk-theme -->/, ''); // the shared light/dark script runs first on purpose (no flash)
    if (rest.includes('<script')) assert.ok(rest.indexOf('/family.css') < rest.indexOf('<script'), 'before scripts');
  });
  test(`${page}: the background colour is inlined in <head> before any stylesheet loads`, () => {
    const html = rd('public/' + page);
    const first = html.search(/<link[^>]+rel="stylesheet"/);
    assert.match(html.slice(0, first), /<style>html\{background:#D6CEFF/);
  });
}
test('per-site variables are set on :root: violet ground, ink, one ink accent, display font', () => {
  for (const file of ['public/styles.css']) {
    const root = rulesFor(rd(file), /^:root$/).map((r) => r.body).join(';');
    assert.match(root, /--f-accent:#17123A/i, file);
    assert.match(root, /--f-on-accent:#EFECFF/i, file);
    assert.match(root, /--f-display-font:"Unbounded","Title stand-in","Rubik"/, file);
    assert.match(root, /--f-bg:#D6CEFF/i, file);
    assert.match(root, /--f-ink:#17123A/i, file);
  }
});
test('the page opens on its question under the kit top bar, which names Game Night', () => {
  const idx = rd('public/index.html');
  assert.match(idx, /<main class="page" id="main">\s*<div class="top">\s*<div class="stage" id="stage"><img class="lead-art"[^>]*><\/div>\s*<h1>What are we playing\?<\/h1>/);
  assert.match(idx, /<!-- gk-header \{"name":"Game Night","family":"sites","menu":true\} -->/);
});
test('hub spacing and type use family tokens (notes, tile text, the pick)', () => {
  const css = stripCss(rd('public/styles.css'));
  for (const sel of ['\\.noscript', '\\.box \\.name', '\\.pick-name', '\\.shelf-title']) {
    const r = rulesFor(css, new RegExp('^' + sel + '$'));
    assert.ok(r.length && r.some((x) => /var\(--f-fs-/.test(x.body)), sel + ' uses a --f-fs-* type token');
  }
  assert.ok(/var\(--f-s\d\)/.test(css));
});
