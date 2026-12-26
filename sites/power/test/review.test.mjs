// Faults a design review found, so they don't come back.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = (f) => fs.readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');
const css = read('site.css');

test('the page is laid out at its final width before the site\'s letters arrive', () => {
  assert.match(css, /--font:"IBM Plex Sans","Stand-in"/);
  assert.match(css, /--font-display:"Archivo","Stand-in Wide"/);
  for (const face of ['Stand-in', 'Stand-in Wide']) assert.match(css, new RegExp(`font-family:"${face}"[^}]*size-adjust`), face);
});

test('main buttons use the site\'s green, and its yellow in the dark, never blue', () => {
  assert.match(css, /--accent:var\(--brand\);--accent-ink:#fff/);
  assert.equal(css.match(/--accent:#f8cd74;--accent-ink:#1d120a;--link/g).length, 2);
});

test('the market list has no browser box, and its links stay inside their sentence', () => {
  assert.match(css, /\.inputs \.nk-field select\{appearance:none/);
  assert.match(css, /\.inputs__note a\{display:inline/);
});

test('help answers each question once', () => {
  const asked = [...read('help/index.html').matchAll(/<h2>(.*?)<\/h2>/g)].map((m) => m[1]);
  assert.equal(asked.filter((q) => /\bdark\b/.test(q)).length, 1);
  assert.equal(new Set(asked).size, asked.length);
});

test('on a laptop the battery page keeps the solar panels out from behind its opening words', () => {
  assert.match(fs.readFileSync(new URL('../tools/web/src/bt-shots.js', import.meta.url), 'utf8'), /intro: \{[^\n]*away: 'solar'/);
});
