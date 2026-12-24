import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync, readdirSync } from 'node:fs';
import { BATTLES, CRAFT } from '../battles.mjs';
import { PLATES, fit } from '../public/js/plates.js';
import { triangles, rim } from '../public/js/plates/pieces.js';
import { grass, BASKETS, RINGS } from '../public/js/plates/basket-drawing.js';
import { cells } from '../public/js/plates/enamel.js';
import { facets, ridge } from '../public/js/plates/glass.js';
import { patches, wall } from '../public/js/plates/quilt.js';

const file = (path) => new URL(`../public/${path}`, import.meta.url), home = readFileSync(file('index.html'), 'utf8');
const WIDTHS = [85, 100, 133, 140, 250, 267, 305, 330];

test('every battle has its own picture, in a material no other has, with its three stills', async () => {
  assert.deepEqual(Object.keys(PLATES).sort(), BATTLES.map((b) => b.slug).sort());
  assert.equal(new Set(Object.values(PLATES).map(([name]) => name)).size, 10); assert.equal(new Set(Object.values(CRAFT)).size, 10);
  for (const [slug, [name, end]] of Object.entries(PLATES)) {
    assert.equal(typeof (await import(file(`js/plates/${name}.js`)))[name], 'function', name); assert.ok(end > 5 && end <= 16, `${slug} lasts ${end} s`);
    assert.ok(home.includes(`data-plate="${slug}"`) && home.includes(`Picture: ${CRAFT[slug]}`), slug);
    for (const [still, most] of [[`${slug}-wide`, 360], [slug, 260], [`${slug}-strip`, 90]]) { assert.ok(existsSync(file(`plates/${still}.webp`)), still); assert.ok(statSync(file(`plates/${still}.webp`)).size < most * 1024, `${still} is under ${most} KB`); }
  }
});

test('no picture is left behind that nothing loads', () => {
  const all = readdirSync(file('js/plates/')).filter((f) => f.endsWith('.js')), text = all.map((f) => readFileSync(file(`js/plates/${f}`), 'utf8')).join('\n'), used = new Set(Object.values(PLATES).map(([name]) => `${name}.js`));
  for (const f of all) assert.ok(used.has(f) || text.includes(`'./${f}'`), f);
});

test('a picture is never drawn so wide or so tall that it comes apart', () => {
  assert.deepEqual(fit(1280, 500), { width: 1280, height: 500 });
  for (const [w, h] of [[1280, 300], [2560, 500], [844, 156], [390, 900], [320, 640], [1024, 505], [800, 500]]) { const s = fit(w, h); assert.ok(s.width >= w && s.height >= h, 'it still fills the band'); assert.ok(s.width / s.height <= 3.31 && s.width / s.height >= 0.84, `${w}x${h}`); assert.ok(s.width / s.height < 1.41 || s.width / s.height > 2.49, `${w}x${h} is one shape or the other`); }
});

test('cutting a shape into triangles keeps its area, bends and all', () => {
  const area = (p) => Math.abs(p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0)) / 2;
  for (const shape of [[[0, 0], [10, 0], [10, 10], [0, 10]], [[0, 0], [10, 0], [10, 10], [5, 3], [0, 10]], [[0, 10], [5, 3], [10, 10], [10, 0], [0, 0]]]) { assert.ok(Math.abs(triangles(shape).reduce((s, t) => s + area(t), 0) - area(shape)) < 1e-6); assert.equal(rim(shape, 0.5).length, shape.length); }
});

test('the cut pictures hold together at every width, and nothing in them is a broken number', () => {
  for (const cut of [cells, facets, patches]) for (const W of WIDTHS) {
    const pieces = cut(W); assert.ok(pieces.length > 100, `${cut.name} at ${W}`);
    for (const p of pieces) { assert.ok(Number.isInteger(p.kind)); assert.ok(p.outline.flat().every(Number.isFinite)); for (const key of ['when', 'long', 'seed']) if (p[key] !== undefined) assert.ok(Number.isFinite(p[key]), key); }
  }
});

test('each picture tells the move that won: the hill left open is taken, and few of the charge reach the wall', () => {
  assert.ok(ridge(305, 152.5) < ridge(305, 20) - 15, 'the hill stands in the middle');
  const W = 305, geese = patches(W).filter((p) => p.long > 1.3 && p.outline.length === 3), front = (p) => p.outline[0][0], to = wall(W, 62);
  const first = geese.filter((p) => front(p) < to / 3).length, last = geese.filter((p) => front(p) > (to * 2) / 3).length;
  assert.ok(first > last * 2.5, `${first} set out, ${last} came near`); assert.ok(geese.some((p) => to - front(p) < 14), 'some reach it');
});

test('each basket has a pale column in the middle, a ring of fighters round it, and dyes for every stitch', () => {
  BASKETS.forEach((_, b) => { for (let r = 0; r < RINGS; r++) for (let i = 0; i < 90; i++) assert.ok(grass(b, r, i / 90) >= 0, `ring ${r}`); });
  const at = (r) => new Set(Array.from({ length: 200 }, (_, i) => grass(0, r, i / 200))); assert.ok(at(3).has(1) && at(3).size === 2); assert.ok(at(20).size >= 4);
});

test('the still stands in for people who asked for less motion, and the end is not shown before the beginning', () => {
  const js = readFileSync(file('js/plates.js'), 'utf8'), css = readFileSync(file('css/home.css'), 'utf8');
  assert.match(js, /prefers-reduced-motion: reduce/); assert.match(js, /swiftshader/); assert.match(css, /\.plays \.scene__plate img \{ opacity: 0; \}/);
});

test('one night in 1989 is there to be found, and hidden until then', () => {
  assert.match(home, /id="night" hidden>/); assert.match(readFileSync(file('js/home.js'), 'utf8'), /chosen\.region === 'europe' && chosen\.era === 'c20'/);
  assert.doesNotMatch(home, /crest/i);
});
