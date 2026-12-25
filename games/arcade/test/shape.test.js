import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import test from 'node:test';

const read = (p) => readFileSync(p, 'utf8');
const registry = read('public/js/registry.js');
const ids = [...registry.matchAll(/\bid: '([a-z0-9-]+)'/g)].map((m) => m[1]);

test('the 404 sends people home', () => {
  const page = read('public/404.html');
  assert.match(page, /href="https:\/\/gamenight\.hatethespurs\.com\/"/);
  assert.match(page, /<!-- gk-notfound \{"name":"[^"]+"\} -->/);
});

test('kit, fonts, manifest, icons and the kit toggle are present', () => {
  const css = read('public/styles.css');
  assert.match(css, /:root\[data-theme="dark"\]/);
  assert.match(read('public/index.html'), /href="\/family\.css"/);
  assert.ok(existsSync('public/fonts/geist-var.woff2'));
  const m = JSON.parse(read('public/manifest.webmanifest'));
  for (const i of m.icons) assert.ok(existsSync('public' + i.src), i.src);
  assert.ok(existsSync('public/icons/apple-touch-icon.png'));
});

test('uses the shared play helpers and loads no outside host', () => {
  const app = read('public/js/app.js');
  for (const fn of ['savedGame', 'backStack', 'guardLeave', 'mountMenu']) assert.match(app, new RegExp(`\\b${fn}\\(`), fn);
  for (const f of ['public/js/app.js', 'public/js/engine.js', 'public/js/registry.js', 'public/sw.js', ...ids.map((i) => `public/js/games/${i}.js`)]) {
    assert.doesNotMatch(read(f).replace(/https?:\/\/(www\.)?w3\.org\S*/g, ''), /https?:\/\/|XMLHttpRequest|sendBeacon/, f);
  }
  assert.doesNotMatch(read('public/index.html'), /<script[^>]+src="https?:/);
});

test('deploy is blocked until the tests pass', () => {
  const src = read('scripts/deploy.mjs');
  assert.ok(src.indexOf('--test') < src.indexOf('CLOUDFLARE_API_TOKEN'));
});

test('every registered game has a module with meta and create, and the service worker will precache it', () => {
  assert.equal(ids.length, 9);
  const sw = read('public/sw.js');
  for (const id of ids) assert.ok(sw.includes(`'/js/games/${id}.js'`), `${id} is not in the service worker's precache list`);
  for (const id of ids) { assert.ok(existsSync(`public/js/games/${id}.js`), id); assert.match(read(`public/js/games/${id}.js`), /export function create/); }
  for (const f of readdirSync('public/js/games')) assert.ok(ids.includes(f.replace('.js', '')), `${f} is not in the registry`);
});

test('every game has a ground colour, the same in the list and the game, and a home picture taken from its board', async () => {
  const { GAMES } = await import('../public/js/registry.js');
  for (const g of GAMES) {
    const { meta } = await g.load();
    assert.match(meta.field, /^#[0-9A-F]{6}$/i, g.id); assert.equal(g.field, meta.field, g.id); assert.ok(meta.peek, g.id);
    assert.ok(statSync(`public/art/${g.id}.webp`).size < 20 * 1024, g.id);
  }
});

test('size budgets: each game under 25 KB gzipped, home page weight under 60 KB', () => {
  for (const id of ids) assert.ok(gzipSync(read(`public/js/games/${id}.js`)).length < 25 * 1024, id);
  const home = ['public/index.html', 'public/family.css', 'public/styles.css', 'public/signature.css', 'public/js/app.js', 'public/js/engine.js', 'public/js/registry.js', 'public/js/look.js', 'public/js/home.js', 'public/js/play.js', 'public/js/prefetch.js', 'public/js/egg.js', 'public/sw.js'];
  const code = home.reduce((n, f) => n + gzipSync(read(f)).length, 0);
  assert.ok(code < 60 * 1024, `home code gzip ${code}`);
});
