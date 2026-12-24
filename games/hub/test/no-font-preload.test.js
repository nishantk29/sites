// WebKit (Safari, every iPhone) sometimes never fires `load` when a page that carries <link rel="preload" as="font"> is opened again at
// its own address (the logo link on the home page does exactly that). The page shows and works, but the tab keeps loading and the
// service worker, which registers on `load`, waits. In CI the hub home stalled in 59 of 2100 such loads with the link and in 0 of 2100
// without it. The font is still fetched as soon as family.css asks for it, so the link buys little. Do not put it back.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

for (const page of ['index.html', '404.html', 'error.html']) {
  test(`${page} does not preload a font`, () => {
    const html = fs.readFileSync(new URL(`../public/${page}`, import.meta.url), 'utf8');
    assert.doesNotMatch(html, /<link[^>]+rel=["']preload["'][^>]*as=["']font["']/i);
  });
}
