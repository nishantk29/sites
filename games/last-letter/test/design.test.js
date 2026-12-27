// The hub look, enforced: tokens, Rubik only, three button looks, no pills/gradients/emoji, hard shadows,
// contrast computed in light and dark, 44px taps, reduced motion, fresh service worker, 404 in the same look.
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, statSync, mkdtempSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import test from 'node:test';
import { cmapCodepoints } from './woff2-lib.mjs';
import { tmpdir } from 'node:os';
import { stampAssets, PLACEHOLDER } from '../../../scripts/stamp-assets.mjs';

const read = (p) => readFileSync(p, 'utf8');
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const css = strip(read('public/styles.css'));
const kit = strip(read('public/family.css')); // the kit copy: the shared boxes, frame and header live here now
const SHIPPED = ['public/index.html', 'public/404.html', 'public/js/app.js', 'public/js/online.js', 'public/js/room.js', 'public/styles.css', 'public/manifest.webmanifest', 'public/icons/favicon.svg'];

const rootBlocks = () => [...css.matchAll(/:root(?::not\(\[data-theme="light"\]\))?\s*\{([^}]*)\}/g)].map((m) => m[1]);
const decls = (body) => Object.fromEntries([...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const light = decls(rootBlocks()[0]);
const dark = { ...light, ...decls(rootBlocks()[1]) };

test('the family kit copies match the kit (family.css and Rubik)', () => {
  const root = path.resolve('../..');
  for (const f of ['family.css', 'fonts/rubik-var.woff2', 'fonts/LICENSE-rubik.txt']) {
    assert.ok(readFileSync(path.join(root, 'packages/game-kit', f)).equals(readFileSync(path.join('public', f))), f);
  }
  const r = spawnSync(process.execPath, ['scripts/sync-kit.mjs', '--check'], { cwd: path.resolve('../..') });
  assert.equal(r.status, 0, String(r.stdout));
});

test('the five game variables are on :root, plus only the hub extras', () => {
  const allowed = ['--f-accent', '--f-on-accent', '--f-display-font', '--f-bg', '--f-ink', '--f-line', '--f-danger', '--paper-2', '--muted', '--wash'];
  for (const k of ['--f-accent', '--f-on-accent', '--f-display-font', '--f-bg', '--f-ink']) assert.ok(light[k], k);
  assert.deepEqual(Object.keys(light).filter((k) => !allowed.includes(k)), []);
  assert.equal(light['--f-bg'], '#E7F8FB');
  assert.equal(light['--f-ink'], '#07333C');
  assert.equal(dark['--f-bg'], '#0A1E22');
  assert.equal(dark['--f-ink'], '#F5F9FA');
  assert.equal(light['--f-line'], light['--f-ink']);
  assert.match(light['--f-display-font'], /^"Abril Fatface","Title stand-in","Rubik"/);
});

test('Rubik and the game title face: no other face in any shipped file, controls inherit the page font', () => {
  for (const f of SHIPPED) assert.doesNotMatch(f.endsWith('styles.css') ? read(f).replace(/@font-face\{[^}]*\}|"Abril Fatface",/g, '') : read(f), /Geist|Cinzel|Limelight|Arial|Helvetica|Georgia|monospace/i, f);
  // Rubik, plus the kit footer's "Made by hatethespurs" signature in Instrument Serif (AGENTS.md, Nishant 2026-12-10)
  assert.deepEqual(readdirSync('public/fonts').sort(), ['LICENSE-rubik.txt', 'LICENSE-instrument-serif.txt', 'LICENSE-abril-fatface.txt', 'rubik-var.woff2', 'instrument-serif-400.woff2', 'abril-fatface.woff2'].sort());
  assert.deepEqual([...css.matchAll(/@font-face\{font-family:"([^"]+)"/g)].map((m) => m[1]), ['Abril Fatface', 'Title stand-in']);
  for (const m of css.replace(/@font-face\{[^}]*\}/g, '').matchAll(/font-family:\s*([^;}]+)/g)) assert.match(m[1].trim(), /^(var\(--f-[a-z-]+\)|inherit)$/);
  assert.match(css, /button,input,select,textarea,summary\{font-family:inherit\}/);
  assert.match(css, /\.field\{[^}]*font:500 var\(--f-fs-md\)\/1\.2 var\(--f-ui-font\)/);
  assert.match(css, /font-synthesis:none/);
});

test('every character the UI prints has a glyph in Rubik', () => {
  const have = cmapCodepoints('public/fonts/rubik-var.woff2');
  // The room screens print text too: this game's own and the shared lobby's.
  const text = ['public/js/app.js', 'public/js/online.js', 'public/js/room.js', 'public/rooms/lobby.js', 'public/rooms/client.js', 'public/index.html', 'public/404.html'].map(read).join('');
  const missing = [...new Set([...text])].filter((c) => !/\s/.test(c) && !have.has(c.codePointAt(0)));
  assert.deepEqual(missing, []);
});

test('three button looks, 3px ink outline, 4px corners, weight 700, no pills', () => {
  assert.match(css, /\.f-btn\{border-width:3px;border-radius:var\(--f-r-inset\);font-weight:700\}/);
  assert.match(css, /\.f-btn--primary\{border-color:var\(--f-ink\)\}/);
  assert.match(css, /\.f-btn--secondary\{border-color:var\(--f-ink\)/);
  const app = read('public/js/app.js') + read('public/js/online.js') + read('public/404.html');
  for (const m of app.matchAll(/class[:=]\s*['"]([^'"]*(?<![-\w])f-btn(?![-\w])[^'"]*)['"]/g)) { // f-btn-row is a layout wrapper, not a button
    assert.match(m[1], /f-btn--(primary|secondary|danger)\b/, m[1]);
  }
  assert.doesNotMatch(css, /999px|--f-r-pill|--f-r-card|--f-r-sheet|--f-r-field/);
  // 50% / round is allowed only for the lives pips (true dots), never for buttons, badges or chips
  const round = [...css.matchAll(/([^{}]+)\{[^}]*border-radius:(?:50%|var\(--f-r-round\))[^}]*\}/g)].map((m) => m[1].trim());
  assert.deepEqual(round, ['.pip']);
});

test('sentence case: no all-caps styling, no shouted labels', () => {
  assert.doesNotMatch(css, /text-transform:\s*uppercase|font-variant-caps/);
  for (const m of (read('public/js/app.js') + read('public/js/online.js')).matchAll(/'([A-Z][A-Za-z' ]{3,})'/g)) assert.notEqual(m[1], m[1].toUpperCase(), m[1]);
});

test('no emoji or symbol glyphs as UI; no gradients; only hard offset shadows', () => {
  for (const f of SHIPPED) {
    assert.deepEqual(read(f).match(/\p{Extended_Pictographic}|[←-⇿☀-➿·•]/gu) || [], [], f);
    assert.doesNotMatch(read(f), /(linear|radial|conic)-gradient\(/, f);
  }
  // The hero, letter card and lives panel take their shadow from the kit's .f-box/.f-hero, so both files are checked.
  const shadows = [...(css + kit).matchAll(/box-shadow:([^;}]+)/g)].map((m) => m[1]);
  assert.ok(shadows.length >= 2);
  // "none" is the kit taking the shadow off controls (buttons and fields carry no shadow since 2026-12-10)
  for (const s of shadows) assert.match(s, /^-?\d+px 0 0 var\(--(f-ink|wash)\)|^(-?\d+px 0 0 var\(--wash\)(,|$))|^5px 5px 0 var\(--f-ink\)|^var\(--f-shadow\)$|^var\(--f-ix-(rest|hover-offset)(,0 0 0)?\) (var\(--f-ink\)|rgb\(0 0 0 \/ \.36\))$|^none$/, s);
  assert.match(kit, /--f-shadow-x:5px;/);
  assert.match(kit, /--f-shadow:var\(--f-shadow-x\) var\(--f-shadow-x\) 0 var\(--f-ink\);/);
  assert.match(kit, /\.f-box,\.f-hero\{border:var\(--f-border\) solid var\(--f-ink\);border-radius:var\(--f-r-inset\);/);
  assert.doesNotMatch(kit.match(/\.f-box,\.f-hero\{[^}]*\}/)[0], /box-shadow/); // no shadow at rest
  assert.match(kit, /--f-border:2px;/); // thinner boxes, owner ask 2026-12-16
  for (const [sel, cls] of [['the hero', /class: 'f-hero'/], ['the letter card', /class: 'f-box letter-stage'/], ['the lives panel', /class: 'lives f-box'/]]) {
    assert.match(read('public/js/app.js'), cls, sel);
  }
  for (const d of [css, kit]) assert.doesNotMatch(d, /filter:\s*blur|drop-shadow|text-shadow/);
});

// ---- contrast, computed ----
const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const rgb = (c) => {
  const m = c.match(/^#([0-9a-f]{6})$/i);
  if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
  const r = c.match(/rgba\((\d+),(\d+),(\d+),([\d.]+)\)/);
  return [+r[1], +r[2], +r[3], +r[4]];
};
const over = (top, under) => { const [r, g, b, a] = rgb(top); const u = rgb(under); return [r, g, b].map((v, i) => v * a + u[i] * (1 - a)); };
const L = (c) => { const [r, g, b] = Array.isArray(c) ? c : rgb(c); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); };
const ratio = (a, b) => { const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

for (const [mode, t] of [['light', light], ['dark', dark]]) {
  test(`contrast in ${mode}: text 4.5:1, outlines 3:1, primary button 4.5:1`, () => {
    const text = [
      ['ink on bg', t['--f-ink'], t['--f-bg']],
      ['ink on paper-2', t['--f-ink'], t['--paper-2']],
      ['muted on bg', t['--muted'], t['--f-bg']],
      ['muted on paper-2', t['--muted'], t['--paper-2']],
      ['danger on bg', t['--f-danger'], t['--f-bg']],
      ['on-accent on accent (primary button, hero, letter card)', t['--f-on-accent'], t['--f-accent']],
      ['ink on the turn highlight', t['--f-ink'], over(t['--wash'], t['--paper-2'])],
      ['ink on the button hover wash', t['--f-ink'], over(t['--wash'], t['--f-bg'])],
      ['danger on the button hover wash', t['--f-danger'], over(t['--wash'], t['--f-bg'])],
    ];
    for (const [n, fg, bg] of text) assert.ok(ratio(fg, bg) >= 4.5, `${mode} ${n}: ${ratio(fg, bg).toFixed(2)}`);
    for (const [n, a, b] of [['ink outline on bg', t['--f-ink'], t['--f-bg']], ['danger outline on bg', t['--f-danger'], t['--f-bg']]]) {
      assert.ok(ratio(a, b) >= 3, `${mode} ${n}: ${ratio(a, b).toFixed(2)}`);
    }
  });
}

test('44px taps, 52px primary, visible 3px ink focus ring', () => {
  const k = read('public/family.css');
  assert.match(k, /--f-btn-h:52px/);
  assert.match(k, /--f-btn-h-sm:44px/);
  assert.match(k, /--f-tap:44px/);
  assert.match(css, /\.field\{[^}]*min-height:var\(--f-btn-h\)/);
  assert.match(css, /\.pad \.f-btn\{[^}]*min-height:var\(--f-btn-h\)/);
  assert.match(css, /\.check-row\{[^}]*min-height:var\(--f-tap\)/);
  assert.match(css, /\.life-row\{[^}]*min-height:var\(--f-btn-h-sm\)/);
  assert.match(css, /\.f-btn:focus-visible,input:focus-visible,select:focus-visible\{outline:3px solid var\(--f-ink\);outline-offset:3px\}/);
  assert.doesNotMatch(css, /outline:\s*none/);
});

test('reduced motion turns off every animation; nothing loops; one ease', () => {
  const block = css.match(/@media \(prefers-reduced-motion:reduce\)\{([\s\S]*?)\n\}/)[1];
  assert.match(block, /\.letter-in\{animation:none\}/);
  assert.match(block, /\.f-btn\{transition:none\}/);
  assert.doesNotMatch(css, /infinite/);
  for (const m of css.matchAll(/animation:([^;}]+)/g)) if (!/none/.test(m[1])) assert.match(m[1], /var\(--f-dur-med\) var\(--f-ease\)/);
});

test('service worker: stamped at build time, FILES lists every served file, manifest present', () => {
  const sw = read('public/sw.js');
  // Committed sw.js keeps the placeholder; the deploy build (wrangler build.command) writes the content hash.
  assert.ok(sw.includes(PLACEHOLDER));
  const out = mkdtempSync(path.join(tmpdir(), 'last-letter-sw-'));
  const version = stampAssets('.', { out, name: 'last-letter' });
  assert.match(version, /^last-letter-[0-9a-f]{10}$/);
  assert.ok(read(path.join(out, 'sw.js')).includes(`const VERSION = '${version}';`));
  const files = [...sw.match(/const (?:FILES|PRECACHE) = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const served = [];
  (function walk(d) {
    for (const e of readdirSync(d)) {
      const f = path.join(d, e);
      if (statSync(f).isDirectory()) walk(f);
      else served.push('/' + path.relative('public', f));
    }
  })('public');
  const skip = new Set(['/sw.js']); // licence text files are served but not needed offline
  for (const f of [...served]) if (f.endsWith('.txt')) skip.add(f);
  for (const f of served.filter((x) => !skip.has(x))) assert.ok(files.includes(f === '/index.html' ? '/' : f), `${f} missing from sw FILES`);
  for (const f of files) assert.ok(f === '/' || existsSync('public' + f), `${f} listed but not served`);
  const man = JSON.parse(read('public/manifest.webmanifest'));
  assert.equal(man.background_color, '#E7F8FB');
  assert.equal(man.theme_color, '#E7F8FB');
});

test('404 uses the same stylesheet, the shared not-found block and the two button looks', () => {
  const page = read('public/404.html');
  assert.match(page, /href="\/family\.css"[\s\S]*href="\/styles\.css"/);
  assert.match(page, /class="f-textpage f-notfound"/);
  assert.equal((page.match(/f-btn--primary/g) || []).length, 1);
  assert.doesNotMatch(page, /<style>[^<]*font-family/);
});

test('DESIGN.md and RULES.md exist and describe the hub look', () => {
  assert.ok(existsSync('RULES.md'));
  const d = read('DESIGN.md');
  assert.match(d, /paper/i);
  assert.match(d, /3px/);
  assert.doesNotMatch(d, /Geist|hairline|pill radius|kit's pill/i);
});

test('phone first: no fixed widths that can overflow 390px', () => {
  assert.doesNotMatch(css, /(^|[;{\s])(width|min-width):\s*\d{3,}px/);
  assert.match(kit, /--f-col:40rem;/);
  assert.match(kit, /\.f-wrap\{[^}]*width:min\(var\(--f-maxw\),100% - 2 \* var\(--f-margin\)\)/); // the page container, as the header and footer
  assert.match(read('public/js/app.js'), /class: 'f-wrap'/);
});
