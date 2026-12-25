// The glossary: every word points at a page and a part of it that exist, and the count in the words is right.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(new URL(`../public/${p}`, import.meta.url), 'utf8');
const html = read('words/index.html');
const items = [...html.matchAll(/<div><dt>([^<]+)<\/dt><dd>(.*?) <a href="([^"]+)">/g)].map(([, term, words, href]) => ({ term, words, href }));

test('every word leads to a part of a page that exists', () => {
  assert.ok(items.length >= 50);
  assert.ok(html.includes(`${items.length} of them`));
  for (const { term, href } of items) {
    const [path, id] = href.split('#');
    const page = read(`${path.slice(1)}index.html`);
    if (id) assert.ok(page.includes(`id="${id}"`), `${term}: ${href}`);
  }
});

test('no word is listed twice, and each is explained', () => {
  assert.equal(new Set(items.map((i) => i.term)).size, items.length);
  for (const { term, words } of items) assert.ok(words.length > 20, term);
});

test('the front page and the help page lead to the words', () => {
  for (const p of ['index.html', 'help/index.html']) assert.ok(read(p).includes('href="/words/"'), p);
});
