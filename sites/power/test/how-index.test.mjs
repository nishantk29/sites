// The How it works landing page links every technology to its own folder, grouped the agreed way, and every page of the
// site carries the same section links. The technology pages land in their own changes, so this test does not need them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(here, '../public');
const read = (p) => fs.readFileSync(path.join(PUBLIC, p), 'utf8');
const html = read('how/index.html');
const css = read('site.css');
const GROUPS = {
  Gas: ['gas-simple-cycle', 'gas-combined-cycle'],
  Renewables: ['solar', 'wind'],
  'Storage and firm power': ['battery', 'nuclear', 'hydro'],
};

test('the landing page links exactly the seven technologies, each to /how/<slug>/', () => {
  const slugs = [...html.matchAll(/<a class="card card--how" href="([^"]+)" data-slug="([^"]+)"/g)];
  assert.deepEqual(slugs.map((m) => m[2]), Object.values(GROUPS).flat());
  for (const [, href, slug] of slugs) assert.equal(href, `/how/${slug}/`);
});

test('each technology sits under its group heading', () => {
  const sections = html.split('<section class="block"').slice(1);
  for (const [name, slugs] of Object.entries(GROUPS)) {
    const s = sections.find((x) => new RegExp(`<h2 id="[^"]+">${name}</h2>`).test(x));
    assert.ok(s, `group ${name}`);
    assert.deepEqual([...s.matchAll(/data-slug="([^"]+)"/g)].map((m) => m[1]), slugs, name);
  }
});

test('every card has a title, a summary and a decorative animated miniature', () => {
  const cards = html.match(/<a class="card card--how"[\s\S]*?<\/a>/g);
  assert.equal(cards.length, 7);
  for (const c of cards) {
    assert.match(c, /<svg class="how-th"[^>]*aria-hidden="true"/);
    assert.match(c, /<h3 class="card__name">[^<]+<\/h3>/);
    assert.match(c, /<span class="card__desc">[^<]{20,}<\/span>/);
    assert.match(c, /class="[^"]*\bspin\b|flow-|puff|level|pulse/, 'something in it moves');
  }
});

test('the miniatures only move when the device allows motion', () => {
  const motion = css.match(/@media \(prefers-reduced-motion:no-preference\)\{\n  \.how-th[\s\S]*?\n\}/);
  assert.ok(motion, 'the loops live in a no-preference block');
  const outside = css.replace(motion[0], '');
  assert.ok(!/\.how-th[^{]*\{[^}]*animation:/.test(outside), 'no .how-th animation outside the motion block');
  assert.ok(!/infinite/.test(motion[0]), 'nothing loops forever (AGENTS.md)');
  assert.match(read('how/index.html'), /<script type="module" src="\/js\/how\.js"><\/script>/);
});

test('the landing page has a key sources note with https links', () => {
  const src = html.match(/<section class="block how-sources"[\s\S]*?<\/section>/);
  assert.ok(src);
  assert.match(src[0], /<h2 id="how-src">Key sources<\/h2>/);
  const links = [...src[0].matchAll(/href="([^"]+)"/g)].map((m) => m[1]).filter((h) => h !== '/cost/');
  assert.ok(links.length >= 3);
  for (const h of links) assert.match(h, /^https:\/\//);
});

const PAGES = { 'index.html': null, 'cost/index.html': '/cost/', 'prices/index.html': '/prices/', 'help/index.html': null, 'how/index.html': '/how/' };
test('every page carries the same section links, marking the current one', () => {
  for (const [file, cur] of Object.entries(PAGES)) {
    const page = read(file);
    const nav = page.match(/<nav class="pw-sections" aria-label="Power sections">([\s\S]*?)<\/nav>/);
    assert.ok(nav, `${file} has the section links`);
    assert.deepEqual([...nav[1].matchAll(/href="([^"]+)"/g)].map((m) => m[1]), ['/cost/', '/how/', '/prices/'], file);
    const current = [...nav[1].matchAll(/href="([^"]+)" aria-current="page"/g)].map((m) => m[1]);
    assert.deepEqual(current, cur ? [cur] : [], `${file} current`);
  }
});

test('the home page points to How it works', () => {
  assert.match(read('index.html'), /<a class="card" href="\/how\/"><h3 class="card__name">How it works<\/h3>/);
});

test('no em dashes in the new or changed pages', () => {
  for (const file of Object.keys(PAGES)) assert.ok(!read(file).includes('—'), file);
  assert.ok(!css.includes('—'));
});
