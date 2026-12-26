// The static import graph of /js/app.js is in the offline copy. Head metadata: link previews and the status-bar style.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const pub = new URL('../public/', import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, pub), 'utf8');

// Every module app.js reaches through static `import ... from './x.js'` / `export ... from` / bare `import './x.js'`.
export function importGraph(entry = 'js/app.js') {
  const seen = new Set();
  const walk = (f) => {
    if (seen.has(f)) return; seen.add(f);
    for (const m of read(f).matchAll(/^\s*(?:import|export)\b[^;'"]*?(?:from\s*)?['"](\.{1,2}\/[^'"]+)['"]/gm)) walk(path.posix.join(path.posix.dirname(f), m[1]));
  };
  walk(entry);
  return [...seen].map((f) => '/' + f);
}

// Safari answers <link rel=modulepreload> from its memory, past the service worker, so the visit after a release ran old scripts
// with new styles (scripts/cache-stale.e2e.mjs, 2026-12-26).
test('index.html has no modulepreload', () => {
  assert.doesNotMatch(read('index.html'), /<link rel="modulepreload"/);
  assert.ok(importGraph().length > 20, 'the graph walk still finds the modules');
});

test('every module is in the service worker PRECACHE', () => {
  const sw = read('sw.js');
  for (const u of importGraph()) assert.ok(sw.includes(`'${u}'`), `${u} missing from sw.js PRECACHE`);
});

test('head: og tags with the 512 icon, and the default status bar over the light paper page', () => {
  const idx = read('index.html'); const head = idx.slice(0, idx.indexOf('</head>'));
  const og = (p) => head.match(new RegExp(`<meta property="og:${p}" content="([^"]+)">`))?.[1];
  assert.equal(og('title'), 'The Gilded Chamber');
  assert.ok(og('description')?.length > 20);
  assert.equal(og('type'), 'website');
  assert.match(og('image') || '', /^https:\/\/gildedchamber\.hatethespurs\.com\/icons\/icon-512\.png$/);
  assert.ok(fs.existsSync(new URL('icons/icon-512.png', pub)), 'icon-512.png is missing');
  // paper look (2026-12-09): the page is light, so the status bar keeps its default dark text (as Last Letter)
  assert.match(head, /<meta name="apple-mobile-web-app-status-bar-style" content="default">/);
});
