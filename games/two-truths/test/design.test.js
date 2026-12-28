// The Game Night look, enforced: five root variables, Rubik only, three button looks, no pills, no emoji,
// no gradients or blurred shadows, computed contrast, 44px taps, reduced motion, and a fresh service worker.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import test from 'node:test';
import { cmapCodepoints } from './woff2-lib.mjs';

const read = (p) => readFileSync(p, 'utf8');
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const css = strip(read('public/styles.css'));
const app = read('public/js/app.js');
// the room screens (online.js) print to the same page, so the font, glyph and emoji checks read them too
const ui = `${app}\n${read('public/js/online.js')}`;
const pages = ['public/index.html', 'public/404.html'].map(read);

// the :root blocks, split into the light one and the prefers-color-scheme:dark one
const lightRoot = css.match(/^:root\{([^}]*)\}/m)[1];
const darkRoot = css.match(/prefers-color-scheme:dark\)\{\s*:root(?::not\(\[data-theme="light"\]\))?\{([^}]*)\}/)[1];
const token = (block, name) => block.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1].trim();
const theme = (dark) => (name) => token(dark ? darkRoot : lightRoot, name) ?? token(lightRoot, name);

const lum = (hex) => {
  const c = hex.replace('#', '').match(/../g).map((x) => parseInt(x, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

test('family.css and the Rubik copy match the kit', () => {
  const out = execFileSync('node', ['scripts/sync-kit.mjs', '--check'], { cwd: new URL('../../..', import.meta.url).pathname, encoding: 'utf8' });
  assert.match(out, /match/);
});

test('exactly the five per-game variables are set on :root, plus the hub extras', () => {
  const names = [...lightRoot.matchAll(/(--[\w-]+):/g)].map((m) => m[1]);
  for (const v of ['--f-accent', '--f-on-accent', '--f-display-font', '--f-bg', '--f-ink']) assert.ok(names.includes(v), v);
  const extras = names.filter((n) => !['--f-accent', '--f-on-accent', '--f-display-font', '--f-bg', '--f-ink'].includes(n));
  assert.deepEqual(extras.sort(), ['--f-danger', '--f-line', '--muted', '--paper-2', '--wash']);
  assert.equal(token(lightRoot, '--f-line'), token(lightRoot, '--f-ink'));
  assert.equal(token(darkRoot, '--f-line'), token(darkRoot, '--f-ink'));
  assert.match(token(lightRoot, '--f-display-font'), /^"Gochi Hand","Title stand-in","Rubik"/);
});

test('Rubik and the game title face: no other face is named or declared, every control inherits the font', () => {
  const all = [css, ...pages.map(strip), ui].join('\n');
  assert.doesNotMatch(all.replace(/@font-face\{[^}]*\}|"Gochi Hand",/g, ''), /Geist|Cinzel|Limelight|Arial|Helvetica|Georgia|monospace|[^-\w]serif\b/);
  assert.deepEqual([...css.matchAll(/@font-face\{font-family:"([^"]+)"/g)].map((m) => m[1]), ['Gochi Hand', 'Title stand-in']);
  assert.match(css, /button,input,select,textarea,summary\{font-family:inherit\}/);
  assert.match(css, /\.field\{[^}]*font:500 [^}]*var\(--f-ui-font\)/);
  for (const m of css.replace(/@font-face\{[^}]*\}/g, '').matchAll(/font-family:\s*([^;}]+)/g)) assert.match(m[1].trim(), /^(var\(--f-[a-z-]+\)|inherit)/);
  assert.match(css, /font-synthesis:none/);
});

test('every character the UI can print has a glyph in Rubik', () => {
  const have = cmapCodepoints('public/fonts/rubik-var.woff2');
  const text = [ui.replace(/\/\/.*$/gm, ''), ...pages, read('public/js/prompts.js')].join(' ').replace(/<[^>]*>/g, ' ');
  const missing = [...new Set([...text])].filter((c) => !/\s/.test(c) && !have.has(c.codePointAt(0)));
  assert.deepEqual(missing, []);
});

test('buttons: three looks, 3px ink outline, 4px corners, no pills, sentence case', () => {
  assert.match(css, /\.f-btn\{[^}]*border-width:3px;[^}]*border-radius:var\(--f-r-inset\);[^}]*font-weight:700/);
  assert.match(css, /\.f-btn--primary\{border-color:var\(--f-ink\)\}/);
  assert.match(css, /\.f-btn--secondary\{border-color:var\(--f-ink\)/);
  const kinds = new Set([...app.matchAll(/f-btn f-btn--(\w+)/g)].map((m) => m[1]));
  assert.deepEqual([...kinds].sort(), ['danger', 'primary', 'secondary']);
  assert.doesNotMatch(css, /999px|--f-r-pill|text-transform:\s*(uppercase|capitalize)/);
  for (const m of css.matchAll(/border-radius:\s*([^;}]+)/g)) assert.match(m[1], /^var\(--f-r-(inset|round)\)$/, m[0]);
  // labels: no all caps, no title case words after the first, no exclamation marks
  for (const m of app.matchAll(/(?:primary|secondary|danger)\('([^']+)'/g)) {
    assert.doesNotMatch(m[1], /!/, m[1]);
    assert.doesNotMatch(m[1], /^[A-Z ]+$/, m[1]);
    assert.doesNotMatch(m[1], /^\S+(\s+[A-Z][a-z]+)+$/, m[1]);
  }
});

test('one primary button per screen', () => {
  // every bottom( call is one screen's action bar; read it with balanced parentheses
  const bars = [];
  for (let i = app.indexOf('bottom('); i !== -1; i = app.indexOf('bottom(', i + 1)) {
    if (app[i - 1] === ' ' || app[i - 1] === '(' || app[i - 1] === '\n') {
      let depth = 0, j = i + 6;
      do { if (app[j] === '(') depth++; if (app[j] === ')') depth--; j++; } while (depth > 0);
      bars.push(app.slice(i, j));
    }
  }
  const real = bars.filter((b) => b.includes('primary('));
  assert.ok(real.length >= 7, `found ${real.length} action bars`);
  for (const bar of real) assert.equal((bar.match(/primary\(/g) ?? []).length, 1, bar.slice(0, 60));
});

test('no emoji or symbols used as UI, no gradients, only hard ink shadows', () => {
  const all = [css, ui.replace(/\/\/.*$/gm, ''), ...pages].join('\n');
  assert.doesNotMatch(all, /\p{Extended_Pictographic}/u);
  assert.doesNotMatch(css, /gradient\(/);
  for (const m of css.matchAll(/box-shadow:\s*([^;}]+)/g)) assert.match(m[1], /^(\d+px \d+px 0 var\(--f-ink\)|none)$/, m[0]);
  assert.doesNotMatch(css, /blur\(|text-shadow|filter:/);
});

test('surfaces carry no ink outline (the table look); no 1px borders', () => {
  assert.doesNotMatch(css, /border:3px solid var\(--f-ink\)/);
  assert.doesNotMatch(css, /border(?:-\w+)?:\s*1px solid var\(--f-ink\)/);
});

test('contrast: text 4.5:1 and outlines 3:1 in light and dark, computed from the CSS', () => {
  for (const dark of [false, true]) {
    const t = theme(dark);
    const [bg, ink, p2, muted, acc, onAcc, danger] = ['--f-bg', '--f-ink', '--paper-2', '--muted', '--f-accent', '--f-on-accent', '--f-danger'].map(t);
    const label = dark ? 'dark' : 'light';
    const text = [['ink on paper', ink, bg], ['ink on paper-2', ink, p2], ['muted on paper', muted, bg], ['danger on paper', danger, bg],
      ['on-accent on accent (primary, hero, picked chip)', onAcc, acc]];
    for (const [name, fg, back] of text) assert.ok(ratio(fg, back) >= 4.5, `${label} ${name} ${ratio(fg, back).toFixed(2)}`);
    for (const [name, fg, back] of [['ink outline on paper', ink, bg], ['ink outline on paper-2', ink, p2]]) {
      assert.ok(ratio(fg, back) >= 3, `${label} ${name} ${ratio(fg, back).toFixed(2)}`);
    }
  }
});

test('44px taps, a 3px ink focus ring, and 52px primary', () => {
  assert.match(css, /:focus-visible\{outline:3px solid var\(--f-ink\);outline-offset:3px\}/);
  assert.match(css, /\.choice,\.chip\{[^}]*min-height:var\(--f-tap\)/);
  assert.match(css, /\.field\{[^}]*min-height:var\(--f-btn-h\)/);
  const kit = read('public/family.css');
  assert.match(kit, /--f-tap:44px/);
  assert.match(kit, /--f-btn-h:52px/);
  assert.match(kit, /--f-btn-h-sm:44px/);
  assert.doesNotMatch(css, /--f-(tap|btn-h|btn-h-sm):/);
});

test('motion: one short kit ease, only transform and opacity, off under reduced motion', () => {
  const anims = [...css.matchAll(/animation:\s*([^;}]+)/g)].map((m) => m[1]).filter((v) => v !== 'none');
  assert.deepEqual(anims.length, 1);
  assert.match(anims[0], /var\(--f-dur-med\) var\(--f-ease\)/);
  const keyframes = css.match(/@keyframes deal\{[\s\S]*?\}\}/)[0];
  assert.doesNotMatch(keyframes.replace(/opacity:[^;}]*|transform:[^;}]*/g, ''), /[a-z-]+:/);
  assert.doesNotMatch(css, /infinite/);
  assert.match(css, /prefers-reduced-motion:reduce\)\{[^@]*\.prompt-card\.deal\{animation:none\}[^@]*\.f-btn\{transition:none\}/);
});

// Updated from "single column no wider than 40rem": a laptop uses the width, so every screen is the kit's two panes
// (they stack on a phone), and the phone's bottom bar of buttons turns into the end of the side pane there.
test('phone-first, two panes on a laptop: nothing forces horizontal scroll', () => {
  const online = read('public/js/online.js');
  for (const src of [app, online]) {
    assert.match(src, /class: `f-wrap\$\{play \? ' f-wrap--play' : ''\}`/);
    assert.match(src, /f-pane f-pane--lead/);
    assert.match(src, /f-pane f-pane--side/);
  }
  assert.doesNotMatch(css, /\.wrap\{/);
  assert.match(css, /@media \(min-width:60rem\),\(orientation:landscape\) and \(min-width:40rem\) and \(max-height:36rem\)\{\s*\.bottom\{position:static/);
  assert.doesNotMatch(css, /\bwidth:\s*\d{3,}px|min-width:\s*\d{3,}px/);
  assert.match(css, /overflow-wrap:anywhere/);
});

test('the service worker lists every file served, and the 404 and manifest follow the paper look', () => {
  const sw = read('public/sw.js');
  const files = [...sw.match(/const (?:FILES|PRECACHE) = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  for (const f of ['/styles.css', '/family.css', '/fonts/rubik-var.woff2', '/icons/favicon.svg', '/manifest.webmanifest']) assert.ok(files.includes(f), f);
  assert.ok(!files.some((f) => /geist/i.test(f)));
  const served = (dir, base = '') => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? served(`${dir}/${e.name}`, `${base}/${e.name}`) : [`${base}/${e.name}`]));
  const skip = new Set(['/sw.js', '/404.html', '/index.html', '/fonts/LICENSE-rubik.txt', '/fonts/LICENSE-instrument-serif.txt', '/fonts/LICENSE-gochi-hand.txt']);
  for (const f of served('public').filter((f) => !skip.has(f))) assert.ok(files.includes(f), `${f} is served but not cached`);
  const manifest = JSON.parse(read('public/manifest.webmanifest'));
  assert.equal(manifest.background_color.toUpperCase(), theme(false)('--f-bg').toUpperCase());
  const [index, notFound] = pages;
  assert.match(notFound, /href="\/styles\.css"/);
  assert.match(notFound, /prefers-color-scheme: dark/);
  assert.match(index, /theme-color" content="#224434" media="\(prefers-color-scheme: dark\)"/);
});
