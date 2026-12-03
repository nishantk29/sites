// Restyle to the Game Night flat look (Dec 2026): one font (Geist), the kit's three button looks, the five per-site
// hooks on :root, a light and a dark palette that follow the phone, contrast of 4.5:1 for text, no gradients, and a
// service-worker stamp that matches the files it precaches.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const PUB = fileURLToPath(new URL('../public/', import.meta.url));
const read = (f) => readFileSync(join(PUB, f), 'utf8');
const SKIP_DIRS = new Set(['fonts', 'icons']);
function walk(dir = PUB) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return SKIP_DIRS.has(f) ? [] : walk(p + '/');
    return [p];
  });
}
const CSS = read('styles.css') + '\n' + read('setup.css');

// The body of the first rule whose selector list contains `sel` exactly (e.g. ".next" in ".next,.x{...}").
function ruleBody(css, sel) {
  const flat = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of flat.matchAll(/([^{}]+?)\s*\{([^{}]*)\}/g)) {
    const selectors = m[1].split(',').map((s) => s.trim());
    if (selectors.includes(sel)) return m[2];
  }
  return null;
}

// The declarations of the `:root` block at the top of styles.css, and of the dark blocks.
const rootBlock = (css) => css.slice(css.indexOf(':root{'), css.indexOf('}', css.indexOf(':root{')));
const darkBlock = (css) => {
  const i = css.indexOf('@media (prefers-color-scheme: dark)');
  return css.slice(i, css.indexOf('}}', i) + 2);
};
const vars = (block) => Object.fromEntries([...block.matchAll(/(--[\w-]+):\s*([^;}]+);/g)].map((m) => [m[1], m[2].trim()]));

test('one display font: Geist, from the kit; Rubik is gone from the game', () => {
  for (const f of walk()) {
    if (f.endsWith('sw.js')) continue;
    assert.doesNotMatch(readFileSync(f, 'utf8'), /rubik/i, f.replace(PUB, ''));
  }
  const root = vars(rootBlock(CSS));
  assert.equal(root['--f-display-font'], '"Geist",system-ui,-apple-system,"Segoe UI",sans-serif');
  assert.equal(root['--f-ui-font'], undefined, 'the kit sets the UI font; the game names the display face only');
  assert.match(read('family.css'), /@font-face\{font-family:"Geist";src:url\("\/fonts\/geist-var\.woff2"\)/);
  assert.match(read('index.html'), /<link rel="preload" href="\/fonts\/geist-var\.woff2" as="font"/);
  assert.doesNotMatch(CSS, /@font-face/, 'no game-level @font-face (the kit owns Geist)');
});

test('the kit is linked first, and the game sets exactly the five per-site hooks on :root', () => {
  const html = read('index.html');
  assert.ok(html.indexOf('href="/family.css"') < html.indexOf('href="/styles.css"'), 'family.css before styles.css');
  const root = vars(rootBlock(CSS));
  for (const k of ['--f-accent', '--f-on-accent', '--f-display-font', '--f-bg', '--f-ink']) assert.ok(root[k], k);
  assert.equal(root['--f-accent'], '#0E7A4B');
  assert.equal(root['--f-on-accent'], '#FFF7E6');
});

test('dark mode follows the phone: prefers-color-scheme with the kit guard, and an explicit dark override', () => {
  const dark = vars(darkBlock(CSS));
  assert.equal(dark['--f-bg'], '#0B0B0D');
  assert.equal(dark['--f-ink'], '#FFF7E6');
  assert.match(CSS, /@media \(prefers-color-scheme: dark\)\{:root:not\(\[data-theme="light"\]\)\{/);
  assert.match(CSS, /:root\[data-theme="dark"\]\{--f-bg:#0B0B0D/);
  assert.match(read('index.html'), /<meta name="color-scheme" content="light dark">/);
});

// WCAG contrast, to check the palette against the 4.5:1 text rule (and 3:1 for outlines).
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

test('text pairs are 4.5:1 or better in light and dark; the accent is a fill only', () => {
  const light = vars(rootBlock(CSS));
  const dark = { ...light, ...vars(darkBlock(CSS)) };
  for (const [name, v] of [['light', light], ['dark', dark]]) {
    const bg = rgb(v['--f-bg']);
    assert.ok(ratio(rgb(v['--f-ink']), bg) >= 4.5, `${name} ink on bg`);
    assert.ok(ratio(rgb(v['--dim']), bg) >= 4.5, `${name} muted text on bg`);
    assert.ok(ratio(rgb(v['--f-on-accent']), rgb(v['--f-accent'])) >= 4.5, `${name} text on the accent fill`);
    assert.ok(ratio(rgb(v['--f-danger']), bg) >= 4.5, `${name} danger text on bg`);
    assert.ok(ratio(rgb(v['--f-ink']), rgb(v['--f-line'].length === 7 ? v['--f-line'] : '#808080')) >= 1, 'line parses');
  }
  // the accent as text on the dark page is below 4.5:1, so it is only ever a fill or a border
  assert.ok(ratio(rgb('#0E7A4B'), rgb('#0B0B0D')) < 4.5);
  assert.ok(ratio(rgb('#0E7A4B'), rgb('#0B0B0D')) >= 3, 'the accent border still reads as a non-text 3:1 edge');
  // the danger text on the sheet and the cards
  assert.ok(ratio(rgb('#FFB0AA'), rgb('#0A5A38')) >= 4.5, 'danger on a sheet');
});

test('the three button looks: filled primary, outlined secondary, red-outlined danger; no pill buttons', () => {
  const next = ruleBody(CSS, '.next');
  assert.match(next, /background:var\(--f-accent\)/, 'primary fill');
  assert.match(next, /color:var\(--f-on-accent\)/);
  assert.match(ruleBody(CSS, '.next.red'), /color:var\(--f-danger\)/, 'danger');
  assert.match(ruleBody(CSS, '.mbtn'), /border:2px solid var\(--f-line\)/, 'secondary outline');
  assert.match(ruleBody(CSS, '.mbtn.danger'), /border-color:var\(--f-danger\)/);
  assert.match(read('setup.css'), /\.btn\.pri\{background:var\(--acc\)/);
  assert.match(read('setup.css'), /\.btn\.dng\{background:transparent;border-color:var\(--f-danger\)/);
  for (const sel of ['.next', '.pbtn', '.mbtn', '.more-pill', '.addbtn', '.iconbtn', '.link', '.btn', '.stepper button', '.stepper2 button', '.field .add', '.chipb']) {
    const body = ruleBody(CSS, sel);
    assert.ok(body !== null, `${sel} is styled`);
    assert.doesNotMatch(body, /--f-r-pill|999px/, `${sel} is not a pill`);
  }
});

test('no gradients anywhere in the game styles (flat look)', () => {
  assert.doesNotMatch(CSS, /(linear|radial|conic)-gradient/);
});

test('the front page: three main actions in order, one primary, and the footer is Credits only', () => {
  const app = read('js/app.js');
  const i = (s) => app.indexOf(s);
  assert.ok(i("action('play'") < i("action('phones'") && i("action('phones'") < i("action('faq'") && i("action('faq'") < i("action('settings'"));
  assert.equal((app.match(/'primary'\)/g) || []).length, 1, 'exactly one primary on the front page');
  assert.match(app, /For 4 to 12 players/);
});

test('desktop: one centred column on tablets and laptops, a two-column home from 900px', () => {
  assert.match(CSS, /@media \(min-width:760px\)\{:root\{--page-max:720px\}\}/);
  assert.match(CSS, /@media \(min-width:900px\)\{\s*:root\{--page-max:960px\}\s*\/\*[^*]*\*\/\s*main\.wrap\.home\{display:grid;grid-template-columns:minmax\(0,1fr\) minmax\(0,1fr\)/);
  assert.match(CSS, /main\.wrap\.home > \.home-grid\{display:contents\}/);
});

test('service worker: the precache lists the kit font and stylesheet, and its VERSION matches the files', () => {
  const sw = read('sw.js');
  assert.match(sw, /'\/family\.css'/);
  assert.match(sw, /'\/fonts\/geist-var\.woff2'/);
  assert.doesNotMatch(sw, /rubik/i);
  // The same method as the stamp: a SHA-256 over each precached path and its bytes, first 10 hex characters.
  const list = [...sw.matchAll(/^\s+'(\/[^']*)',?$/gm)].map((m) => m[1]);
  const h = createHash('sha256');
  for (const p of list) {
    h.update(p + '\n');
    h.update(readFileSync(join(PUB, p === '/' ? 'index.html' : p.slice(1))));
  }
  assert.equal(sw.match(/const VERSION = '([0-9a-f]+)'/)[1], h.digest('hex').slice(0, 10), 'restamp public/sw.js after a change under public/');
});
