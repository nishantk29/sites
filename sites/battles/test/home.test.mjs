import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { BATTLES, ERAS, REGIONS, WHERE, PIECES } from '../battles.mjs';
import { MAP, LAND } from '../map-data.mjs';

const home = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const year = (b) => (/BC/.test(b.year) ? -1 : 1) * parseInt(b.year, 10);

test('ten battles, in order of date, each with an age, a place and a spot on the map', () => {
  assert.equal(BATTLES.length, 10);
  BATTLES.reduce((a, b) => (assert.ok(year(b) > year(a), `${b.name} comes after ${a.name}`), b));
  for (const { slug, name } of BATTLES) {
    const where = WHERE[slug];
    assert.ok(where, `${name} has a place`);
    assert.ok(ERAS.some(([id]) => id === where.era), `${name}: age ${where.era}`);
    const region = REGIONS.find(([id]) => id === where.region);
    assert.ok(region, `${name}: place ${where.region}`);
    // Inside its region's box, so its dot is on screen when the map moves there. East of 180 keeps counting up.
    const [west, north, east, south] = region[2], lon = where.lon < west ? where.lon + 360 : where.lon;
    assert.ok(lon > west && lon < east && where.lat < north && where.lat > south, `${name} is inside ${region[1]}`);
  }
  assert.deepEqual(Object.keys(WHERE).sort(), BATTLES.map((b) => b.slug).sort());
});

test('every age and every place has at least one battle, so no filter button is a dead end by itself', () => {
  for (const [id, label] of ERAS) assert.ok(Object.values(WHERE).some((w) => w.era === id), label);
  for (const [id, label] of REGIONS) assert.ok(Object.values(WHERE).some((w) => w.region === id), label);
});

test('the home page lists every battle, links only the ready ones, and a ready battle has its page', () => {
  for (const { slug, name, ready } of BATTLES) {
    assert.ok(home.includes(`data-slug="${slug}"`), `${name} is on the home page`);
    assert.equal(home.includes(`<a href="/${slug}/">${name}</a>`), Boolean(ready), `${name} is linked only when ready`);
    if (ready) assert.ok(existsSync(new URL(`../public/${slug}/index.html`, import.meta.url)), `${name} has a page`);
  }
  for (const { name, ready } of PIECES) assert.equal(home.includes(name), Boolean(ready), `${name} shows only when it can be read`);
});

test('a still on the home page is a file that exists, belongs to a ready battle, and loads only when it is reached', () => {
  const stills = [...home.matchAll(/<img class="line__still" src="\/stills\/([a-z-]+)\.webp" alt="" width="640" height="400" loading="lazy" decoding="async">/g)];
  assert.equal(stills.length, (home.match(/line__still/g) || []).length, 'every still is written the same way');
  for (const [, slug] of stills) {
    assert.ok(existsSync(new URL(`../public/stills/${slug}.webp`, import.meta.url)), `${slug} has its picture`);
    assert.ok(BATTLES.find((b) => b.slug === slug)?.ready, `${slug} is ready`);
  }
  assert.ok(stills.some(([, slug]) => slug === 'cannae'), 'Cannae has a still');
});

test('the map is drawn and is the size the page expects', () => {
  assert.ok(LAND.startsWith('M') && LAND.length > 10000);
  assert.ok(home.includes(`viewBox="0 0 ${MAP.width} ${MAP.height}"`));
});
