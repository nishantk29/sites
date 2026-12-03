// The hub logos (the header mark, the three-card mark, the box marks) never loop, and nothing on the hub loops.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd, stripCss } from './lib.mjs';
const js = rd('public/app.js'), css = stripCss(rd('public/styles.css')), fam = stripCss(rd('public/family.css'));
const rules = (c) => [...c.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].trim(), body: m[2] }));
const LOGO = /\.mark\b|\.err-mark\b|\.box\b/;

test('no infinite or looping animation on any logo or box mark', () => {
  for (const r of [...rules(css), ...rules(fam)]) if (LOGO.test(r.sel)) assert.doesNotMatch(r.body, /infinite|animation(-name)?\s*:\s*(?!none)/, r.sel);
  assert.doesNotMatch(js, /iterations:\s*Infinity/);
});

const html = rd('public/index.html'), games = rd('public/games.js'), shelf = rd('public/shelf.js');
const rest = ['error.css', 'error.html', '404.html', 'footer.js', 'pwa-install.js'].map((f) => [f, rd(`public/${f}`)]);
test('no infinite or looping animation anywhere on the hub (CSS, inline styles, JS)', () => {
  for (const [f, src] of [['styles.css', css], ['family.css', fam], ['index.html', html], ['app.js', js], ['games.js', games], ['shelf.js', shelf], ...rest]) {
    assert.doesNotMatch(src, /\binfinite\b|iteration-count\s*:\s*(?!1\b)|iterations:\s*(Infinity|[2-9]|\d{2,})/, f);
  }
  assert.doesNotMatch(css, /@keyframes flutter/);
});
