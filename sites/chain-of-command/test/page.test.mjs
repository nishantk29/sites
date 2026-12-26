import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { help, missing, page } from '../src/page.mjs';
import { GROUPS, MINISTRIES, PER_DOT, SOURCES } from '../src/france.mjs';
import { arrange, dotsFor, WIDTH } from '../src/muster.mjs';

const html = page();

test('the committed page matches its source', () => {
  for (const [file, want] of [['index.html', html], ['help/index.html', help()], ['404.html', missing()]]) {
    assert.equal(readFileSync(new URL(`../public/${file}`, import.meta.url), 'utf8'), want, file);
  }
});

test('every source is cited and every citation has a source', () => {
  const cited = new Set([...html.matchAll(/href="#source-(\d+)"/g)].map((m) => Number(m[1])));
  const all = Object.keys(SOURCES).map((_, i) => i + 1);
  assert.deepEqual([...cited].sort((a, b) => a - b), all);
  for (const [name, url] of Object.values(SOURCES)) {
    assert.ok(name && /^https?:\/\//.test(url), name);
  }
});

test('every dot stays inside the picture in every arrangement', () => {
  const groups = GROUPS.map((g) => ({ ...g, dots: dotsFor(g.people, PER_DOT) }));
  const { dots, views, height } = arrange(groups, MINISTRIES, 'all', 'fire');
  for (const [name, view] of Object.entries(views)) {
    assert.equal(view.at.length, dots.length, name);
    assert.equal(new Set(view.at.map(String)).size, dots.length, `${name}: two dots in one place`);
    for (const [x, y] of view.at) assert.ok(x > 0 && x < WIDTH && y > 0 && y < height, name);
  }
});

test('ministry totals are the sum of their services', () => {
  const round = (n) => (Math.round(n / 100) * 100).toLocaleString('en-US');
  for (const m of MINISTRIES) {
    const people = GROUPS.filter((g) => m.ids.includes(g.id)).reduce((s, g) => s + g.people, 0);
    assert.equal(m.shown, round(people), m.name);
  }
  for (const g of GROUPS) assert.equal(g.shown, round(g.people), g.name);
});
