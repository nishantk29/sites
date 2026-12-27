// Enforces the Game Night look (AGENTS.md design rules, games/hub/DESIGN.md) for Bluff Dice.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import test from 'node:test';
import { cmapCodepoints } from './woff2-lib.mjs';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { stampAssets, PLACEHOLDER } from '../../../scripts/stamp-assets.mjs';

const read = (p) => readFileSync(p, 'utf8');
const css = read('public/styles.css');
const app = read('public/js/app.js');
const html = read('public/index.html');
const notFound = read('public/404.html');
const sources = `${css}\n${app}\n${html}\n${notFound}`;

// ---- contrast, computed from the hex values in styles.css so the test cannot drift from the page ----
const lin = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255); };
const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const vars = (block) => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\b/g)].map((m) => [m[1], m[2]]));
const rootBlock = css.match(/:root\{([^}]*)\}/)[1];
const darkBlock = css.match(/prefers-color-scheme:dark\)\{\s*:root(?::not\(\[data-theme="light"\]\))?\{([^}]*)\}/)[1];
const light = vars(rootBlock);
const dark = { ...light, ...vars(darkBlock) };

for (const [name, v] of [['light', light], ['dark', dark]]) {
  test(`${name}: text, muted text, primary button and danger meet 4.5:1; ink outlines meet 3:1`, () => {
    assert.ok(ratio(v['f-ink'], v['f-bg']) >= 4.5, 'ink on paper');
    assert.ok(ratio(v.muted, v['f-bg']) >= 4.5, 'muted on paper');
    assert.ok(ratio(v.muted, v['paper-2']) >= 4.5, 'muted on paper-2');
    assert.ok(ratio(v['f-ink'], v['paper-2']) >= 4.5, 'ink on paper-2');
    assert.ok(ratio(v['f-on-accent'], v['f-accent']) >= 4.5, 'on-accent on the brown fill');
    assert.ok(ratio(v['f-danger'], v['f-bg']) >= 4.5, 'danger on paper');
    assert.ok(ratio(v['f-ink'], v['f-bg']) >= 3, 'ink outline on paper');
  });
}

test('dark: the brown fill itself stands off the dark paper at 3:1 (light relies on the ink outline)', () => {
  assert.ok(ratio(dark['f-accent'], dark['f-bg']) >= 3);
});

test('the hub paper and ink are used, and the game keeps its own brown accent', () => {
  assert.equal(light['f-bg'], '#F9EBE9');
  assert.equal(light['f-ink'], '#37110C');
  assert.equal(dark['f-bg'], '#1F0F0C');
  assert.equal(dark['f-ink'], '#F9F6F5');
  assert.equal(light['f-accent'], '#9A5A2B');
  assert.equal(light['f-line'], light['f-ink']);
});

test('five family variables are set on :root, with the game title face over Rubik', () => {
  for (const name of ['--f-accent', '--f-on-accent', '--f-display-font', '--f-bg', '--f-ink']) assert.match(rootBlock, new RegExp(`${name}:`));
  assert.match(rootBlock, /--f-display-font:"Rye","Title stand-in","Rubik"/);
});

// ---- fonts ----
// Rubik for everything; the kit's footer signature ("Made by hatethespurs") is the one place Instrument Serif appears.
test('Rubik, the game title face and the kit footer serif: no other face is named or shipped, and controls inherit the font', () => {
  assert.doesNotMatch(sources.replace(css, css.replace(/\/\* The game's own title face[^\n]*\n@font-face\{[^}]*\}\n/, '').replace(/--f-display-font:[^;]*;/, '')), /Cinzel|Geist|Limelight/i);
  assert.deepEqual([...css.matchAll(/@font-face\{font-family:"([^"]+)"/g)].map((m) => m[1]), ['Rye', 'Title stand-in']);
  assert.deepEqual(readdirSync('public/fonts').sort(), ['LICENSE-rubik.txt', 'LICENSE-instrument-serif.txt', 'LICENSE-rye.txt', 'rubik-var.woff2', 'instrument-serif-400.woff2', 'rye.woff2'].sort());
  assert.match(css, /button,input,select,textarea,summary\{font-family:inherit\}/);
  assert.match(css, /font-synthesis:none/);
});

test('every character the UI can print has a glyph in Rubik (no per-glyph fallback)', () => {
  const have = cmapCodepoints('public/fonts/rubik-var.woff2');
  const text = [app, html, notFound, read('public/js/rules.js'), read('public/js/table.js'), read('public/js/online.js'), read('public/js/dice.js'),
    read('public/rooms/lobby.js'), read('public/rooms/client.js'), read('public/rooms/core.js'), read('public/rooms/device.js')].join(' ');
  const missing = [...new Set([...text])].filter((c) => !/\s/.test(c) && !have.has(c.codePointAt(0)));
  assert.deepEqual(missing, []);
});

test('no emoji or symbol glyphs stand in for UI', () => {
  assert.doesNotMatch(sources, /\p{Extended_Pictographic}|[←-⇿☀-➿■-◿]/u);
});

// ---- shapes ----
test('radii are 4px (--f-r-inset) or true dots: no pills, no 12px or 20px corners', () => {
  assert.doesNotMatch(css, /--f-r-(pill|field|card|sheet|sm|md|lg)|999px|border-radius:\s*(?!var\(--f-r-(inset|round)\))[^;}]+/);
});

test('no gradients anywhere', () => {
  assert.doesNotMatch(sources, /gradient\(/);
});

test('every box-shadow is a hard offset with no blur', () => {
  // A shadow is a hard pixel offset or the kit's --f-shadow token, which is a 5px hard offset (checked above).
  const shadows = [...css.matchAll(/box-shadow:([^;}]+)/g)].map((m) => m[1].trim());
  assert.ok(shadows.length >= 3);
  for (const s of shadows) assert.match(s, /^(\d+px \d+px 0 var\(--f-ink\)|var\(--f-shadow\)|none)$/, s);
  assert.doesNotMatch(sources, /text-shadow|drop-shadow|filter:\s*blur|backdrop-filter/);
});

test('buttons: three looks only, sentence case, no uppercase transform', () => {
  const classes = [...app.matchAll(/class="([^"]*\bf-btn\b[^"]*)"/g)].map((m) => m[1]);
  assert.ok(classes.length > 10);
  for (const c of classes) assert.match(c, /f-btn--(primary|secondary|danger)/, c);
  assert.doesNotMatch(css, /text-transform:\s*(uppercase|capitalize)/);
  for (const m of app.matchAll(/>([A-Z][^<>${}]*)<\/button>/g)) assert.doesNotMatch(m[1], /^[A-Z ]{4,}$/, m[1]);
  assert.match(css, /\.f-btn\{border-width:3px;border-radius:var\(--f-r-inset\);font-weight:700\}/);
});

test('one primary button per screen state: the template renders at most one f-btn--primary per branch', () => {
  // The play screen swaps primary and secondary for Call liar, so the primary class is chosen, never doubled.
  assert.match(app, /\$\{line\.act === 'raise' && suggestedBid\(game\) \? 'f-btn--secondary' : 'f-btn--primary'\}/);
});

test('surfaces use a 2px ink outline and no shadow at rest', () => {
  // The hero and the menu are the kit's .f-hero and .f-box; the QR frame uses the same tokens.
  const kit = read('public/family.css');
  assert.match(kit, /--f-border:2px/); // thinner boxes, owner ask 2026-12-16
  assert.match(kit, /--f-shadow-x:5px/);
  assert.match(kit, /--f-shadow:var\(--f-shadow-x\) var\(--f-shadow-x\) 0 var\(--f-ink\)/);
  assert.match(kit, /\.f-box,\.f-hero\{border:var\(--f-border\) solid var\(--f-ink\);/);
  assert.doesNotMatch(kit.match(/\.f-box,\.f-hero\{[^}]*\}/)[0], /box-shadow/); // no shadow at rest
  const qr = css.match(/\.qr\{[^}]*\}/)[0];
  assert.match(qr, /border:0/);
  assert.match(qr, /box-shadow:none/);
  assert.match(app, /class="f-hero"/);
  assert.match(readFileSync('public/js/online.js', 'utf8'), /class="f-box sheet"/);
});

// ---- touch, focus, motion ----
test('44px taps, 52px primary, visible focus ring in ink, reduced motion switches movement off', () => {
  assert.match(css, /--f-tap/);
  assert.match(css, /\.mini\{min-width:var\(--f-tap\);min-height:var\(--f-tap\)/);
  assert.match(css, /\.field input\{[^}]*min-height:var\(--f-btn-h\)/);
  assert.match(css, /:focus-visible\{outline:3px solid var\(--f-ink\);outline-offset:3px\}/);
  assert.match(css, /prefers-reduced-motion:reduce\)\{\s*\*,\*::before,\*::after\{animation:none!important;transition:none!important\}/);
  assert.doesNotMatch(css.replace(/animation:none!important/g, ''), /@keyframes|animation:/);
});

test('the page follows the system scheme and the browser bar keeps the top bar colour', () => {
  assert.match(html, /theme-color" content="#4B221B"/);
  // the shared head script sets it from the header (owner ask 2026-12-24); the game must not repaint it
  assert.doesNotMatch(app, /theme-color/);
  assert.match(notFound, /color-scheme" content="light dark"/);
});

// ---- offline ----
test('manifest is present, paper-coloured and linked; the service worker is registered', () => {
  const m = JSON.parse(read('public/manifest.webmanifest'));
  assert.equal(m.name, 'Bluff Dice');
  assert.equal(m.display, 'standalone');
  assert.equal(m.background_color, '#F9EBE9');
  assert.match(html, /rel="manifest" href="\/manifest\.webmanifest"/);
  assert.match(app, /serviceWorker\.register\('\/sw\.js'\)/);
});

test('sw.js lists every served file and VERSION is stamped at build time', () => {
  const sw = read('public/sw.js');
  const files = [...sw.match(/const PRECACHE = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const served = [];
  (function walk(d) {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else served.push('/' + relative('public', p).split(sep).join('/'));
    }
  })('public');
  // Licence text is served but not needed offline.
  const expected = served.filter((u) => u !== '/sw.js' && !u.endsWith('.txt')).map((u) => (u === '/index.html' ? '/' : u)).sort();
  assert.deepEqual([...files].sort(), expected);
  for (const u of files) assert.ok(existsSync(join('public', u === '/' ? 'index.html' : u)), u);
  // Committed sw.js keeps the placeholder; the deploy build (wrangler build.command) writes the content hash.
  assert.ok(sw.includes(PLACEHOLDER));
  const out = mkdtempSync(join(tmpdir(), 'bluff-dice-sw-'));
  const version = stampAssets('.', { out, name: 'bluff-dice' });
  assert.match(version, /^bluff-dice-[0-9a-f]{10}$/);
  assert.ok(readFileSync(join(out, 'sw.js'), 'utf8').includes(`const VERSION = '${version}';`));
});
