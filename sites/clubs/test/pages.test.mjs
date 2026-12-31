import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PAGES, tidy } from '../build.mjs';
import { headersFor } from '../../../scripts/static-rules.mjs';

const read = (file) => readFileSync(new URL(`../public/${file}`, import.meta.url), 'utf8');
const csp = headersFor(fileURLToPath(new URL('../public/', import.meta.url)))['content-security-policy'];

test('public/ holds what pages/ says: run node build.mjs after editing a page', () => {
  for (const p of PAGES) assert.ok(read(p.file).includes(p.main), p.file);
});

test('the only inline script is the one the security policy allows, with no inline styles', () => {
  for (const p of PAGES) {
    const html = read(p.file);
    for (const [, body] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) assert.ok(csp.includes(createHash('sha256').update(body).digest('base64')), p.file);
    assert.doesNotMatch(html, /\sstyle="|\son[a-z]+="/, p.file);
  }
});

test('links within the site lead to a page, and to an anchor that exists', () => {
  for (const p of PAGES) {
    for (const [, path, hash] of read(p.file).matchAll(/href="(\/(?:[a-z-]+\/)*)(#[a-z-]+)?"/g)) {
      const file = `${path.slice(1)}index.html`;
      assert.ok(existsSync(new URL(`../public/${file}`, import.meta.url)), `${p.file} links to ${path}`);
      if (hash) assert.ok(read(file).includes(`id="${hash.slice(1)}"`), `${p.file} links to ${path}${hash}`);
    }
  }
});

test('each history page ends with its sources', () => {
  for (const file of ['arsenal/index.html', 'arsenal/spurs/index.html', 'chelsea/index.html', 'liverpool/index.html', 'manchester-city/index.html', 'manchester-united/index.html', 'tottenham/index.html']) assert.match(read(file), /<h2>Sources<\/h2><ul><li><a href="https:/);
});

test('words use curly quotes, and a score or a season never breaks across two lines', () => {
  assert.equal(tidy('<p class="a-1-0">Arsenal\'s "WM" won 2-1.</p>'), '<p class="a-1-0">Arsenal’s “WM” won <span class="nb">2-1</span>.</p>');
  for (const p of PAGES) {
    const words = read(p.file).split(/<main[^>]*>/)[1].split('</main>')[0].replace(/<span class="nb">[^<]*<\/span>/g, '').replace(/<[^>]*>/g, ' ');
    assert.doesNotMatch(words, /['"]|\d-\d/, p.file);
  }
});

test('the site is named for football history, not for six clubs', () => {
  for (const p of PAGES) assert.doesNotMatch(read(p.file), /big six/i, p.file);
});

test('the rivalry map labels every place one way, and its river runs off both sides', () => {
  const svg = /<svg class="map"[\s\S]*?<\/svg>/.exec(read('arsenal/spurs/index.html'))[0];
  const places = [...svg.matchAll(/<circle cx="(\d+)" cy="(\d+)" r="(\d+)"[^>]*\/>\s*<text x="(\d+)" y="(\d+)" class="m-name"/g)].map((m) => m.slice(1).map(Number));
  assert.equal(places.length, 3);
  for (const [cx, cy, r, x, y] of places) assert.deepEqual([x - cx - r, y - cy], [16, 8]);
  assert.doesNotMatch(svg, /text-anchor/);
  // The arrowhead stops well short of the labels to its right.
  const [, x, one, two] = /<path d="m(\d+) \d+ (\d+)-\d+ (\d+) \d+" class="m-head"/.exec(svg).map(Number);
  assert.ok(places[1][3] - (x + one + two) >= 16);
  assert.match(svg, /<path d="M-\d+[^"]*900[^"]*" class="m-river"/);
});

// Highbury is south of White Hart Lane, so from Tottenham it is down the road.
test('no page says Arsenal moved up the road', () => assert.doesNotMatch(read('arsenal/spurs/index.html'), /up the road/));
