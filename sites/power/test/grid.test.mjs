// The grid pages: every section names its sources, every link between pages lands, and the voltage sums are right.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PUBLIC = path.join(path.dirname(fileURLToPath(import.meta.url)), '../public');
const PAGES = ['tech/index.html', 'words/index.html', 'grid/index.html', 'grid/wires/index.html', 'grid/connect/index.html', 'keep/index.html', 'keep/dispatch/index.html', 'cost/invest/index.html', 'run/index.html', 'run/together/index.html'];
const read = (p) => fs.readFileSync(path.join(PUBLIC, p), 'utf8');
const all = fs.readdirSync(PUBLIC, { recursive: true }).filter((f) => f.endsWith('.html'));

test('every section has its sources at the foot of the page, under its own name, as https links', () => {
  for (const file of PAGES) {
    const page = read(file), sections = page.match(/<section class="stop"[\s\S]*?<\/section>/g);
    assert.ok(sections.length >= 4, file);
    const list = page.match(/<details class="fold" id="sources">([\s\S]*?)<\/details>/)[1];
    const groups = Object.fromEntries([...list.matchAll(/<h3>(.*?)<\/h3><ul>(.*?)<\/ul>/g)].map((m) => [m[1], m[2]]));
    assert.equal(Object.keys(groups).length, sections.length, file);
    for (const s of sections) {
      const name = s.match(/<h2[^>]*>(.*?)<\/h2>/)[1];
      assert.match(groups[name] ?? '', /<li><a href="https:\/\//, `${file}: no source for ${name}`);
    }
  }
});

test('links to pages and sections of this site land somewhere', () => {
  for (const file of PAGES) for (const [, href] of read(file).matchAll(/<a[^>]* href="((?:\/|#)[^"]*)"/g)) {
    const [route, id] = href.split('#');
    const target = route ? `${route.slice(1)}index.html` : file;
    if (route && !route.endsWith('/')) continue; // a file such as the icon, not a page
    assert.ok(all.includes(target), `${file} links ${href}`);
    if (id) assert.ok(read(target).includes(`id="${id}"`), `${file} links ${href}`);
  }
});

test('the grid pages reach all seven machines, the calculator and each other', () => {
  const grid = read('grid/index.html');
  for (const m of ['gas-simple-cycle', 'gas-combined-cycle', 'nuclear', 'wind', 'solar', 'hydro', 'battery']) assert.ok(grid.includes(`href="/how/${m}/"`), m);
  assert.ok(grid.includes('href="/cost/"') && grid.includes('href="/grid/wires/"'));
  assert.ok(read('grid/wires/index.html').includes('href="/grid/"'));
  assert.ok(grid.includes('href="/grid/connect/"') && read('grid/connect/index.html').includes('href="/grid/"'));
});

test('the slider works out current as 1 over voltage and heat as current squared', async () => {
  const els = {};
  const el = (id) => (els[id] ??= { value: '0', hidden: true, attrs: {}, style: {}, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener(t, f) { this.on = f; } });
  globalThis.document = { getElementById: el };
  await import('../public/js/wires.js');
  assert.equal(els.slide.hidden, false);
  els.kv.value = '2'; // 230 kV, twice 115
  els.kv.on();
  assert.equal(els['i-out'].textContent, '50%');
  assert.equal(els['h-out'].textContent, '25%');
  assert.equal(els['bar-h'].style.width, '25%');
  delete globalThis.document;
});

test('the path goes one stop at a time, each with its own picture, words and section', () => {
  const page = read('grid/index.html'), js = read('js/volts.js');
  const said = [...js.matchAll(/^  \['([a-z]+)', '[^']+\.'\],$/gm)].map((m) => m[1]);
  assert.deepEqual(said, ['make', 'up', 'carry', 'down', 'deliver', 'use']);
  for (const id of said) { assert.match(page, new RegExp(`<section class="stop" id="${id}"`)); assert.match(page, new RegExp(`/img/town/stop-${id}\\.webp`)); }
  assert.match(js, /prefers-reduced-motion: reduce/);
});

test('the balance story starts and ends matched, and the dial leans the way the grid would', () => {
  const steps = [...read('js/keep.js').matchAll(/^  \[(\d+), (\d+), (-?[\d.]+), /gm)].map((m) => m.slice(1).map(Number));
  assert.ok(steps.length >= 5);
  for (const [made, used, lean] of steps) assert.equal(Math.sign(lean), Math.sign(made - used));
  for (const s of [steps[0], steps.at(-1)]) assert.equal(s[2], 0);
});

test('no em dash and no company names', () => {
  for (const file of PAGES) assert.ok(!/—|NRG|LS Power|Entergy|Dominion|NV Energy/.test(read(file)), file);
});

test('who works with whom: every step names two parties that are in the picture', () => {
  const page = read('run/together/index.html');
  const known = new Set([...page.matchAll(/id="n-([a-z]+)"/g)].map((m) => m[1]));
  const scenes = [...page.matchAll(/data-scene="([a-z]+)"([\s\S]*?)<\/ol>/g)];
  assert.deepEqual(scenes.map((m) => m[1]), [...page.matchAll(/name="t-scene" value="([a-z]+)"/g)].map((m) => m[1]));
  for (const [, id, list] of scenes) {
    const calls = [...list.matchAll(/data-from="([a-z]+)" data-to="([a-z]+)"/g)];
    assert.ok(calls.length >= 5, id);
    for (const [, from, to] of calls) assert.ok(known.has(from) && known.has(to) && from !== to, `${id}: ${from} to ${to}`);
  }
});
