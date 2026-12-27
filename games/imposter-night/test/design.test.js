// Design rules (see DESIGN.md): the kit's five hooks, hub paper look, contrast, Rubik glyphs, flat styling, taps, the service worker
// stamp, accessibility hooks and the Worker config. Pure file checks: no browser.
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
const MINE = '#D81E78';

test('the kit is linked first and the game sets the five hooks on :root', () => {
  const html = read('index.html');
  assert.ok(html.indexOf('href="/family.css"') < html.indexOf('href="/styles.css"'));
  for (const k of ['--f-accent', '--f-on-accent', '--f-display-font', '--f-bg', '--f-ink']) assert.ok(light[k], k);
  assert.equal(light['--f-accent'], MINE);
  assert.match(light['--f-display-font'], /^"Metamorphous","Title stand-in","Rubik"/);
  assert.deepEqual([...CSS.matchAll(/@font-face\{font-family:"([^"]+)"/g)].map((m) => m[1]), ['Metamorphous', 'Title stand-in'], 'the kit owns Rubik; the game adds its title face only');
  assert.match(html, /<link rel="preload" href="\/fonts\/rubik-var\.woff2" as="font"/);
});

test('the accent is distinct from every game already on the shelf', () => {
  const games = readFileSync(join(ROOT, '../hub/public/games.js'), 'utf8');
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  let compared = 0;
  for (const m of games.matchAll(/color: "(#[0-9A-Fa-f]{6})"/g)) {
    if (m[1].toUpperCase() === MINE) continue;
    compared++;
    const d = hex(m[1]).reduce((t, v, i) => t + Math.abs(v - hex(MINE)[i]), 0);
    assert.ok(d > 90, `${m[1]} is too close to the Imposter Night accent`);
  }
  assert.ok(compared >= 5);
});

const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
test('text pairs are 4.5:1 or better in light and dark', () => {
  for (const [mode, v] of [['light', light], ['dark', dark]]) {
    const pairs = [['--f-ink', '--f-bg'], ['--f-ink', '--paper-2'], ['--muted', '--f-bg'], ['--muted', '--paper-2'], ['--f-on-accent', '--f-accent'],
      ['--f-danger', '--f-bg'], ['--f-danger', '--paper-2']];
    for (const [fg, bg] of pairs) assert.ok(ratio(v[fg], v[bg]) >= 4.5, `${mode} ${fg} on ${bg}: ${ratio(v[fg], v[bg]).toFixed(2)}`);
    assert.ok(ratio(v['--f-ink'], v['--f-bg']) >= 7, `${mode} body text is AAA`);
  }
});

test('every player colour is readable under its white number badge, and the colours are all different', async () => {
  const src = read('js/board.js');
  const pal = [...src.match(/PALETTE = \[([^\]]+)\]/)[1].matchAll(/#[0-9A-Fa-f]{6}/g)].map((m) => m[0]);
  assert.equal(pal.length, 10, 'one colour per possible player');
  assert.equal(new Set(pal).size, 10);
  for (const c of pal) { assert.ok(ratio('#FFFFFF', c) >= 4.5, `white on ${c}: ${ratio('#FFFFFF', c).toFixed(2)}`); assert.ok(ratio('#FFFDF7', c) >= 4.5, `${c} on the paper`); }
});

test('every non-ASCII character the UI can print has a glyph in Rubik (no per-glyph system fallback)', () => {
  const have = cmapCodepoints(join(PUB, 'fonts/rubik-var.woff2'));
  const missing = new Set();
  for (const f of walk(PUB).filter((p) => /\.(js|html|json|webmanifest)$/.test(p) && !p.endsWith('sw.js'))) {
    for (const ch of readFileSync(f, 'utf8')) if (ch.codePointAt(0) > 126 && !have.has(ch.codePointAt(0))) missing.add(`${ch} U+${ch.codePointAt(0).toString(16)} in ${f.replace(PUB, '')}`);
  }
  assert.deepEqual([...missing], []);
});

test('flat paper look: no gradients, shadows, emoji, pills or all-caps; ink outlines and hard offset shadows', () => {
  const css = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /gradient\(/);
  for (const m of css.matchAll(/box-shadow:([^;}]+)/g)) assert.match(m[1].trim(), /^(\d+px \d+px 0 var\(--f-ink\)|none)$/, `shadow ${m[1]}`);
  assert.doesNotMatch(css, /text-transform:\s*uppercase/);
  assert.doesNotMatch(css, /border-radius:\s*(999px|var\(--f-r-pill\))/);
  const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}]/u;
  for (const f of walk(PUB).filter((p) => /\.(js|html|css|json)$/.test(p))) assert.doesNotMatch(readFileSync(f, 'utf8'), emoji, f);
  assert.match(css, /\.canvas\{[^}]*border:0[^}]*box-shadow:none/);
  assert.match(css, /\.card\{[^}]*box-shadow:none/);
  assert.match(css, /\.f-btn\{border-width:3px;border-radius:var\(--f-r-inset\)/);
});

test('buttons: only the three family looks', () => {
  const src = readdirSync(join(PUB, 'js')).map((f) => read(`js/${f}`)).join('\n');
  const looks = new Set([...src.matchAll(/f-btn--(\w+)/g)].map((m) => m[1]));
  for (const l of looks) assert.ok(['primary', 'secondary', 'danger'].includes(l) || l === '${look}', l);
  assert.doesNotMatch(src, /\bf-btn--(ghost|link|pill|text|tertiary)\b/);
});

test('touch targets: buttons, inputs, selects, summaries and vote rows are at least 44px', () => {
  assert.match(CSS, /input,select,textarea\{min-height:52px/);
  assert.match(CSS, /select\{min-height:52px/);
  assert.match(CSS, /\.tools summary\{min-height:var\(--f-tap\)/);
  assert.match(CSS, /\.vote\{[^}]*min-height:3\.5rem/);
  assert.match(CSS, /\.shape\{[^}]*min-height:var\(--f-btn-h\)/);
  assert.match(read('family.css'), /--f-tap:44px/);
  assert.match(read('family.css'), /--f-btn-h-sm:44px/);
});

test('drawing is touch first and every sticker can be placed from the keyboard', () => {
  assert.match(CSS, /\.canvas\.live\{[^}]*touch-action:none/);
  const board = read('js/board.js');
  for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter']) assert.ok(board.includes(`${k}`), k);
  assert.match(board, /tabindex/); assert.match(board, /pointercancel/);
  assert.match(CSS, /\.canvas:focus-visible/);
});

test('voting and reading never need the drawing: text summaries, a text list and labels are wired in', () => {
  const app = read('js/app.js');
  assert.match(app, /Read the drawing as text/);
  assert.match(app, /E\.describeMark/);
  assert.match(app, /aria-pressed/); assert.match(app, /role: 'status'/); assert.match(app, /role: 'alert'/);
  assert.match(app, /'aria-label'/);
  assert.match(read('js/board.js'), /role: 'img'/);
});

test('settings show their help text under the field, and no page links to "All games" (the top bar\'s Game Night icon does)', () => {
  const app = read('js/app.js');
  assert.match(app, /function labelled\(text, control, note\)/);
  const settings = [...app.matchAll(/labelled\('([^']+)'/g)].length;
  const withNote = [...app.matchAll(/labelled\('[^']+',\s*[\s\S]*?,\s*'([^']+)'\)/g)].length;
  assert.ok(settings >= 8 && withNote >= settings, `${withNote} of ${settings} settings have help text`);
  assert.doesNotMatch(app, /All games/);
});

test('names are put on the page as text, never as HTML', () => {
  for (const f of readdirSync(join(PUB, 'js'))) assert.doesNotMatch(read(`js/${f}`), /innerHTML|outerHTML|insertAdjacentHTML|document\.write/, f);
});

test('offline and install: manifest, icons, service worker keeps the build-time stamp placeholder, API and sockets never cached', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.display, 'standalone'); assert.equal(m.start_url, '/'); assert.ok(m.icons.length >= 3);
  for (const i of m.icons) assert.ok(statSync(join(PUB, i.src)).size > 0, i.src);
  assert.match(read('sw.js'), /^const VERSION = 'dev';$/m, "public/sw.js keeps the 'dev' placeholder; the deploy build stamps it (scripts/stamp-assets.mjs)");
  const sw = read('sw.js');
  assert.match(sw, /\/api\//); assert.match(sw, /\/ws\//);
  for (const f of readdirSync(join(PUB, 'js'))) assert.ok(sw.includes(`'/js/${f}'`), `${f} is precached so pass the phone works offline`);
  for (const f of readdirSync(join(PUB, 'rooms'))) assert.ok(sw.includes(`'/rooms/${f}'`), `rooms/${f} is precached, since the page loads it`);
  for (const f of ['/styles.css', '/family.css', '/fonts/rubik-var.woff2', '/manifest.webmanifest']) assert.ok(sw.includes(`'${f}'`), f);
  assert.match(read('index.html'), /rel="manifest"/);
});

test('Worker config: a SQLite Durable Object room, the imposternight domain (imposter kept as the old one), no workers.dev, and the 404 is served by the Worker', () => {
  const j = JSON.parse(readFileSync(join(ROOT, 'wrangler.jsonc'), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
  assert.equal(j.name, 'imposter-night');
  assert.equal(j.main, 'src/worker.js');
  assert.deepEqual(j.durable_objects.bindings, [{ name: 'ROOM', class_name: 'Room' }]);
  assert.deepEqual(j.migrations, [{ tag: 'v1', new_sqlite_classes: ['Room'] }]);
  assert.deepEqual(j.routes, [{ pattern: 'imposternight.hatethespurs.com', custom_domain: true }, { pattern: 'imposter.hatethespurs.com', custom_domain: true }]);
  assert.equal(j.workers_dev, false);
  assert.deepEqual(j.assets.run_worker_first, ['/api/*', '/ws/*'], 'the Worker must see /api and /ws, and nothing else');
  // The room server is the shared one (packages/rooms), around this game's room.js; the old address still redirects.
  const w = readFileSync(join(ROOT, 'src/worker.js'), 'utf8');
  assert.match(w, /roomWorker\(\{ routes: \(request\) => redirectOldHost\(request\) \}\)/);
  assert.match(w, /export const Room = roomClass\(DurableObject, room\)/);
  const shared = readFileSync(join(ROOT, 'src/rooms/worker.js'), 'utf8');
  assert.match(shared, /acceptWebSocket/); assert.match(shared, /\/404\.html/); assert.match(shared, /status: 404/); assert.match(shared, /serializeAttachment/);
  assert.match(shared, /room\.reduce\(this\.room, \{ playerId: att\.playerId, connected: this\.connectedIds\(\) \}, msg, now\)/);
});

test('docs exist: README, RULES and DESIGN, and RULES says how the game differs', () => {
  for (const f of ['README.md', 'RULES.md', 'DESIGN.md']) assert.ok(readFileSync(join(ROOT, f), 'utf8').length > 400, f);
  assert.match(readFileSync(join(ROOT, 'RULES.md'), 'utf8'), /The Odd Card[\s\S]*Mafia Night/);
});
