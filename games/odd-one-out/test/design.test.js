// Design rules (see DESIGN.md): the kit's five hooks, hub paper look, contrast, Geist glyphs, flat styling, taps, the service worker
// stamp, and the Worker config. Pure file checks: no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cmapCodepoints } from './woff2-lib.mjs';
import { computeVersion, swVersion } from '../scripts/sw-version.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PUB = join(ROOT, 'public');
const read = (f) => readFileSync(join(PUB, f), 'utf8');
const CSS = read('styles.css');
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? (['fonts', 'icons'].includes(f) ? [] : walk(p)) : [p]; });
const block = (css, start) => { const i = css.indexOf(start); return css.slice(i, css.indexOf('}', i)); };
const vars = (b) => Object.fromEntries([...b.matchAll(/(--[\w-]+):\s*([^;}]+)/g)].map((m) => [m[1], m[2].trim()]));
const light = vars(block(CSS, ':root{'));
const dark = { ...light, ...vars(block(CSS, '@media (prefers-color-scheme: dark){')) };

test('the kit is linked first and the game sets the five hooks on :root', () => {
  const html = read('index.html');
  assert.ok(html.indexOf('href="/family.css"') < html.indexOf('href="/styles.css"'));
  for (const k of ['--f-accent', '--f-on-accent', '--f-display-font', '--f-bg', '--f-ink']) assert.ok(light[k], k);
  assert.equal(light['--f-accent'], '#0A6E9C');
  assert.match(light['--f-display-font'], /^"Geist"/);
  assert.doesNotMatch(CSS, /@font-face/, 'the kit owns Geist');
  assert.match(html, /<link rel="preload" href="\/fonts\/geist-var\.woff2" as="font"/);
});
test('the accent is distinct from every game already on the shelf', () => {
  const games = readFileSync(join(ROOT, '../hub/public/games.js'), 'utf8');
  const mine = '#0A6E9C';
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  for (const m of games.matchAll(/color: "(#[0-9A-Fa-f]{6})"/g)) {
    if (m[1].toUpperCase() === mine) continue;
    const d = hex(m[1]).reduce((t, v, i) => t + Math.abs(v - hex(mine)[i]), 0);
    assert.ok(d > 90, `${m[1]} is too close to the Odd One Out accent`);
  }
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

test('every non-ASCII character the UI can print has a glyph in Geist (no per-glyph system fallback)', () => {
  const have = cmapCodepoints(join(PUB, 'fonts/geist-var.woff2'));
  const missing = new Set();
  for (const f of walk(PUB).filter((p) => /\.(js|html|json|webmanifest)$/.test(p) && !p.endsWith('sw.js'))) {
    for (const ch of readFileSync(f, 'utf8')) if (ch.codePointAt(0) > 126 && !have.has(ch.codePointAt(0))) missing.add(`${ch} U+${ch.codePointAt(0).toString(16)} in ${f.replace(PUB, '')}`);
  }
  assert.deepEqual([...missing], []);
});

test('flat paper look: no gradients, emoji, pills or all-caps; 3px ink outlines and hard offset shadows', () => {
  const css = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /gradient\(/);
  for (const m of css.matchAll(/box-shadow:([^;}]+)/g)) assert.match(m[1].trim(), /^(\d+px \d+px 0 var\(--f-ink\)|none)$/, `shadow ${m[1]}`);
  assert.doesNotMatch(css, /text-transform:\s*uppercase/);
  assert.doesNotMatch(css, /border-radius:\s*(999px|var\(--f-r-pill\))/);
  const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}]/u;
  for (const f of walk(PUB).filter((p) => /\.(js|html|css|json)$/.test(p))) assert.doesNotMatch(readFileSync(f, 'utf8'), emoji, f);
  assert.match(css, /\.opt\{[^}]*border:3px solid var\(--f-ink\)[^}]*box-shadow:5px 5px 0 var\(--f-ink\)/);
  assert.match(css, /\.f-btn\{border-width:3px;border-radius:var\(--f-r-inset\)/);
});
test('buttons: only the three family looks', () => {
  const src = readdirSync(join(PUB, 'js')).map((f) => read(`js/${f}`)).join('\n');
  const looks = new Set([...src.matchAll(/f-btn--(\w+)/g)].map((m) => m[1]));
  for (const l of looks) assert.ok(['primary', 'secondary', 'danger'].includes(l) || l === '${look}', l);
  assert.doesNotMatch(src, /\bf-btn--(ghost|link|pill|text|tertiary)\b/);
});
test('touch targets: the four items, inputs and rows are at least 44px', () => {
  assert.match(CSS, /\.opt\{[^}]*min-height:7\.5rem/);
  assert.match(CSS, /input,select,textarea\{min-height:52px/);
  assert.match(CSS, /\.prow\{[^}]*min-height:var\(--f-tap\)/);
  assert.match(read('family.css'), /--f-tap:44px/);
});
test('the four items are two by two on phones and four across from 48rem', () => {
  assert.match(CSS, /\.tiles\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(CSS, /@media \(min-width:48rem\)\{\.tiles\{grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
});
test('the odd one is marked in words as well as colour, and numbers use a number field', () => {
  assert.match(read('js/ui.js'), /'Odd one out'/);
  assert.match(read('js/table.js'), /type: 'number'/);
  assert.match(read('js/online.js'), /type: 'number'/);
});
test('names and reasons are put on the page as text, never as HTML', () => {
  for (const f of readdirSync(join(PUB, 'js'))) {
    const s = read(`js/${f}`);
    assert.doesNotMatch(s.replace(/s\.innerHTML = '<rect/, ''), /innerHTML|outerHTML|insertAdjacentHTML|document\.write/, f);
  }
});

test('offline and install: manifest, icon, service worker stamp matches public/, API and sockets never cached', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.display, 'standalone'); assert.equal(m.start_url, '/'); assert.ok(m.icons.length);
  assert.equal(swVersion(PUB), computeVersion(PUB), 'public/sw.js is stale: run npm run stamp');
  const sw = read('sw.js');
  assert.match(sw, /\/api\//); assert.match(sw, /\/ws\//);
  for (const f of readdirSync(join(PUB, 'js'))) assert.ok(sw.includes(`'/js/${f}'`), `${f} is precached so passing the phone works offline`);
  for (const f of ['/fonts/geist-var.woff2', '/styles.css', '/family.css']) assert.ok(sw.includes(`'${f}'`), f);
  assert.match(read('index.html'), /rel="manifest"/);
});
test('Worker config: a SQLite Durable Object room, the oddoneout domain, no workers.dev, and the 404 is served by the Worker', () => {
  const c = readFileSync(join(ROOT, 'wrangler.jsonc'), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  const j = JSON.parse(c);
  assert.equal(j.name, 'odd-one-out');
  assert.equal(j.main, 'src/worker.js');
  assert.deepEqual(j.durable_objects.bindings, [{ name: 'ROOM', class_name: 'Room' }]);
  assert.deepEqual(j.migrations, [{ tag: 'v1', new_sqlite_classes: ['Room'] }]);
  assert.equal(j.routes[0].pattern, 'oddoneout.hatethespurs.com'); assert.equal(j.workers_dev, false);
  assert.equal(j.assets.not_found_handling, undefined, 'the Worker must see /api and /ws');
  const w = readFileSync(join(ROOT, 'src/worker.js'), 'utf8');
  assert.match(w, /acceptWebSocket/); assert.match(w, /\/404\.html/); assert.match(w, /status: 404/); assert.match(w, /serializeAttachment/);
});
test('docs exist: README, RULES and DESIGN', () => {
  for (const f of ['README.md', 'RULES.md', 'DESIGN.md']) assert.ok(readFileSync(join(ROOT, f), 'utf8').length > 400, f);
});
test('the rules in RULES.md match the numbers in the engine', async () => {
  const E = await import('../public/js/engine.js');
  const rules = readFileSync(join(ROOT, 'RULES.md'), 'utf8');
  assert.ok(rules.includes(`${E.MIN_PLAYERS} to ${E.MAX_PLAYERS} players`));
  assert.ok(rules.includes(`${E.POINTS.speed.join(', ')}`), 'speed bonuses');
  assert.ok(rules.includes(`${E.POINTS.reason} points`), 'reason bonus');
  assert.ok(rules.includes(`${E.ROUNDS_DEFAULT} rounds`));
});
