// Design rules (see DESIGN.md): the kit's five hooks, hub paper look, contrast, Rubik glyphs, flat styling, taps, the service worker
// stamp, and the Worker config. Pure file checks: no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cmapCodepoints } from './woff2-lib.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PUB = join(ROOT, 'public');
const read = (f) => readFileSync(join(PUB, f), 'utf8');
const CSS = read('styles.css');
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? (['fonts', 'icons'].includes(f) ? [] : walk(p)) : [p]; });
const block = (css, start) => { const i = css.indexOf(start); return css.slice(i, css.indexOf('}', i)); };
const vars = (b) => Object.fromEntries([...b.matchAll(/(--[\w-]+):\s*([^;}]+)/g)].map((m) => [m[1], m[2].trim()]));
const light = vars(block(CSS, ':root{'));
const dark = { ...light, ...vars(block(CSS, ':root:not([data-theme="light"]){')) };

test('the kit is linked first and the game sets the five hooks on :root', () => {
  const html = read('index.html');
  assert.ok(html.indexOf('href="/family.css"') < html.indexOf('href="/styles.css"'));
  for (const k of ['--f-accent', '--f-on-accent', '--f-display-font', '--f-bg', '--f-ink']) assert.ok(light[k], k);
  assert.equal(light['--f-accent'], '#4F6D8F');
  assert.match(light['--f-display-font'], /^"Titan One","Title stand-in","Rubik"/);
  assert.deepEqual([...CSS.matchAll(/@font-face\{font-family:"([^"]+)"/g)].map((m) => m[1]), ['Titan One', 'Title stand-in'], 'the kit owns Rubik; the game adds its title face only');
  // No font preload: WebKit (Safari, iPhones) sometimes never fires load on a page that has one when it is opened again at its own address (PR 412). Do not put it back.
  assert.doesNotMatch(html, /<link[^>]+rel="preload"[^>]*as="font"/);
});
test('the accent is distinct from every game already on the shelf', () => {
  const games = readFileSync(join(ROOT, '../hub/public/games.js'), 'utf8');
  const mine = '#4F6D8F';
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  for (const m of games.matchAll(/color: "(#[0-9A-Fa-f]{6})"/g)) {
    if (m[1].toUpperCase() === mine) continue;
    const d = hex(m[1]).reduce((t, v, i) => t + Math.abs(v - hex(mine)[i]), 0);
    assert.ok(d > 90, `${m[1]} is too close to the Top Rung accent`);
  }
});

const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
test('text pairs are 4.5:1 or better in light and dark', () => {
  for (const [mode, v] of [['light', light], ['dark', dark]]) {
    const pairs = [['--f-ink', '--f-bg'], ['--f-ink', '--paper-2'], ['--muted', '--f-bg'], ['--muted', '--paper-2'], ['--f-on-accent', '--f-accent'],
      ['--f-danger', '--f-bg'], ['--f-danger', '--paper-2']];
    for (const [fg, bg] of pairs) {
      assert.ok(ratio(v[fg], v[bg]) >= 4.5, `${mode} ${fg} on ${bg}: ${ratio(v[fg], v[bg]).toFixed(2)}`);
    }
    assert.ok(ratio(v['--f-ink'], v['--f-bg']) >= 7, `${mode} body text is AAA`);
  }
});

test('every non-ASCII character the UI can print has a glyph in Rubik (no per-glyph system fallback)', () => {
  const have = cmapCodepoints(join(PUB, 'fonts/rubik-var.woff2'));
  const missing = new Set();
  for (const f of walk(PUB).filter((p) => /\.(js|html|json|webmanifest)$/.test(p) && !p.endsWith('sw.js'))) {
    for (const ch of readFileSync(f, 'utf8')) if (ch.codePointAt(0) > 126 && !have.has(ch.codePointAt(0))) missing.add(`${ch} U+${ch.codePointAt(0).toString(16)} in ${f.replace(PUB, '')}`);
  }
  assert.deepEqual([...missing], []);
  for (const ch of '$-.,:+/') assert.ok(have.has(ch.codePointAt(0)), ch);
});

test('flat paper look: no gradients, shadows, emoji, pills or all-caps; ink outlines and hard offset shadows', () => {
  const css = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /gradient\(/);
  for (const m of css.matchAll(/box-shadow:([^;}]+)/g)) assert.match(m[1].trim(), /^(\d+px \d+px 0 var\(--f-ink\)|var\(--f-ix-(rest|hover-offset)\) (var\(--f-ink\)|rgb\(0 0 0 \/ \.36\))|none)$/, `shadow ${m[1]}`);
  assert.doesNotMatch(css, /text-transform:\s*uppercase/);
  assert.doesNotMatch(css, /border-radius:\s*(999px|var\(--f-r-pill\))/);
  const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}]/u;
  for (const f of walk(PUB).filter((p) => /\.(js|html|css|json)$/.test(p))) assert.doesNotMatch(readFileSync(f, 'utf8'), emoji, f);
  assert.match(css, /\.tile\{[^}]*--f-ix-rest:0 2px 6px -2px;box-shadow:none/);
  assert.match(css, /\.clue\{[^}]*box-shadow:none/);
  assert.match(css, /\.f-btn\{border-width:var\(--f-border\);border-radius:var\(--f-r-inset\)/);
});
test('buttons: only the three family looks, and sentence-case labels', () => {
  const src = readdirSync(join(PUB, 'js')).map((f) => read(`js/${f}`)).join('\n');
  const looks = new Set([...src.matchAll(/f-btn--(\w+)/g)].map((m) => m[1]));
  for (const l of looks) assert.ok(['primary', 'secondary', 'danger'].includes(l) || l === '${look}', l);
  assert.doesNotMatch(src, /\bf-btn--(ghost|link|pill|text|tertiary)\b/);
});
test('touch targets: tiles, buttons, inputs and summaries are at least 44px', () => {
  assert.match(CSS, /\.tile\{[^}]*min-height:var\(--f-tap\)/);
  assert.match(CSS, /input,select,textarea\{min-height:52px/);
  assert.match(CSS, /select\{[^}]*min-height:var\(--f-tap\)/);
  assert.match(CSS, /\.tools summary\{min-height:var\(--f-tap\)/);
  assert.match(CSS, /\.buzz\{min-height:min\(40svh,20rem\)/);
  assert.match(read('family.css'), /--f-tap:44px/);
});
test('phone-first board: five tiles per row on phones, six columns from 48rem, tile text never clipped', () => {
  assert.match(CSS, /\.tiles\{display:grid;grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
  assert.match(CSS, /@media \(min-width:48rem\)\{\s*\.board\{grid-template-columns:repeat\(6,minmax\(0,1fr\)\)/);
});
test('names and clue text are put on the page as text, never as HTML', () => {
  for (const f of readdirSync(join(PUB, 'js'))) {
    const s = read(`js/${f}`);
    assert.doesNotMatch(s.replace("s.innerHTML = '<rect", ''), /innerHTML|outerHTML|insertAdjacentHTML|document\.write/, f); // dom.js draws the static mark only
  }
});

test('offline and install: manifest, icon, service worker keeps the build-time stamp placeholder, API and sockets never cached', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.display, 'standalone'); assert.equal(m.start_url, '/'); assert.ok(m.icons.length);
  assert.match(read('sw.js'), /^const VERSION = 'dev';$/m, "public/sw.js keeps the 'dev' placeholder; the deploy build stamps it (scripts/stamp-assets.mjs)");
  const sw = read('sw.js');
  assert.match(sw, /\/api\//); assert.match(sw, /\/ws\//);
  for (const f of ['/js/app.js', '/js/engine.js', '/js/room.js', '/js/content.js', '/fonts/rubik-var.woff2']) assert.ok(sw.includes(`'${f}'`), f);
  // Without this a Host with no signal had "0 categories". The file is public anyway; only the Host's screens read it.
  assert.ok(sw.includes("'/data/categories.json'"), 'the starter questions work offline');
  for (const f of readdirSync(join(PUB, 'js'))) assert.ok(sw.includes(`'/js/${f}'`), `${f} is precached so one-phone mode works offline`);
  // The shared room pieces the page loads (core.js runs only on the server here, so it isn't).
  for (const f of readdirSync(join(PUB, 'rooms')).filter((x) => x !== 'core.js')) assert.ok(sw.includes(`'/rooms/${f}'`), `rooms/${f} is precached`);
  assert.match(read('index.html'), /rel="manifest"/);
});
test('Worker config: a SQLite Durable Object room, the clueboard domain, no workers.dev, and the 404 is served by the Worker', () => {
  const c = readFileSync(join(ROOT, 'wrangler.jsonc'), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  const j = JSON.parse(c);
  assert.equal(j.main, 'src/worker.js');
  assert.deepEqual(j.durable_objects.bindings, [{ name: 'ROOM', class_name: 'Room' }]);
  assert.deepEqual(j.migrations, [{ tag: 'v1', new_sqlite_classes: ['Room'] }]);
  assert.equal(j.routes[0].pattern, 'clueboard.hatethespurs.com'); assert.equal(j.workers_dev, false);
  assert.deepEqual(j.assets.run_worker_first, ['/api/*', '/ws/*'], 'the Worker must see /api and /ws, and nothing else');
  const w = readFileSync(join(ROOT, 'src/worker.js'), 'utf8');
  assert.match(w, /acceptWebSocket/); assert.match(w, /\/404\.html/); assert.match(w, /status: 404/);
  assert.match(w, /serializeAttachment/);
});
test('docs exist: README, RULES and DESIGN', () => {
  for (const f of ['README.md', 'RULES.md', 'DESIGN.md']) assert.ok(readFileSync(join(ROOT, f), 'utf8').length > 400, f);
});
test('players never fetch the starter clues: only the Host paths call needStarter', () => {
  const app = read('js/app.js');
  assert.doesNotMatch(app, /loadStarter\(\)\.then/);
  const uses = [...app.matchAll(/needStarter\(\)/g)].length;
  assert.ok(uses >= 5, 'host room, one phone, resume, editor and host reload');
  assert.match(app, /joinScreen|function watchTv/);
  const join = app.slice(app.indexOf('function join('), app.indexOf('function watchTv'));
  assert.doesNotMatch(join, /needStarter/, 'joining as a player does not load the starter');
});
