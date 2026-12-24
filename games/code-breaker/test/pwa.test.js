import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ROOT, read, walk } from './helpers.js';
import { stamp, precacheList } from '../scripts/stamp-sw.mjs';

const PNG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const dims = (f) => { const b = fs.readFileSync(`${ROOT}/${f}`); assert.ok(b.subarray(0, 8).equals(PNG), `${f} is a png`); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

test('manifest is installable', () => {
  const m = JSON.parse(read('public/manifest.webmanifest'));
  assert.equal(m.name, 'Running Order');
  assert.equal(m.display, 'standalone');
  assert.equal(m.start_url, '/');
  assert.equal(m.theme_color, '#EDEFF5'); // paper; the page's own theme-color meta follows the system
  const sizes = m.icons.map((i) => `${i.sizes}:${i.purpose}`);
  for (const want of ['192x192:any', '512x512:any', '512x512:maskable']) assert.ok(sizes.includes(want), want);
  for (const i of m.icons) assert.ok(fs.existsSync(`${ROOT}/public${i.src}`), i.src);
  assert.match(read('public/index.html'), /<link rel="manifest" href="\/manifest\.webmanifest">/);
});

test('icons exist at the right sizes', () => {
  assert.deepEqual(dims('public/icons/icon-192.png'), [192, 192]);
  assert.deepEqual(dims('public/icons/icon-512.png'), [512, 512]);
  assert.deepEqual(dims('public/icons/icon-maskable-512.png'), [512, 512]);
  assert.deepEqual(dims('public/icons/apple-touch-icon.png'), [180, 180]);
  assert.deepEqual(dims('public/icons/favicon-32.png'), [32, 32]);
  assert.match(read('public/icons/favicon.svg'), /<svg/);
});

test('sw.js is fresh: VERSION and PRECACHE match the files (run `node scripts/stamp-sw.mjs`)', () => {
  const sw = read('public/sw.js');
  assert.equal(stamp(sw), sw);
  assert.ok(!/unstamped/.test(sw));
});

test('every public file is precached except the service worker, _headers and the 404 page', () => {
  const sw = read('public/sw.js');
  const cached = new Set([...sw.matchAll(/^\s+'([^']+)',$/gm)].map((m) => m[1]));
  const files = walk('public').map((f) => '/' + f.slice('public/'.length));
  for (const f of files) {
    if (['/sw.js', '/_headers', '/404.html'].includes(f)) continue;
    assert.ok(cached.has(f === '/index.html' ? '/' : f), `${f} not precached`);
  }
  assert.equal(cached.size, precacheList().length);
});

test('service worker never caches API-like or cross-origin requests and only stores 200s', () => {
  const sw = read('public/sw.js');
  assert.match(sw, /url\.origin !== self\.location\.origin(?: \|\| isLive\(url\))?\) return/);
  assert.match(sw, /storable/);
  assert.match(sw, /req\.mode [!=]== 'navigate'/);
  assert.match(sw, /caches\.delete/);
});

test('index registers the service worker and links icons', () => {
  const app = read('public/js/app.js');
  assert.match(app, /serviceWorker\.register\('\/sw\.js'\)/);
  const html = read('public/index.html');
  assert.match(html, /apple-touch-icon/);
  assert.match(html, /rel="icon" href="\/icons\/favicon\.svg"/);
});
