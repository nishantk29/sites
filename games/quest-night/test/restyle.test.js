// Restyle to the Game Night family look (Geist, flat buttons, light and dark theme, 44px taps, shared layout).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const pub = path.resolve('public');
const rd = (f) => fs.readFileSync(path.join(pub, f), 'utf8');
const css = () => ['family.css', 'styles.css', 'theme.css', 'redesign.css', 'setup.css', 'fx.css', 'motion.css'].map(rd).join('\n');
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const rule = (src, sel) => {
  const m = new RegExp(`(^|[}\\s])${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:,[^{]*)?\\{([^}]*)\\}`, 'm').exec(strip(src));
  return m ? m[2] : '';
};

test('one display face: Geist. No other face is declared or named in the game', () => {
  const faces = [...css().matchAll(/@font-face\s*\{[^}]*font-family:\s*"?([^";}]+)/g)].map((m) => m[1].trim());
  assert.deepEqual([...new Set(faces)].filter((f) => f !== 'Instrument Serif'), ['Geist']); // Instrument Serif is the kit signature face (signature.css)
  const named = new Set();
  for (const m of strip([...fs.readdirSync(pub).filter((f) => f.endsWith('.css')).map(rd)].join('\n')).matchAll(/font(?:-family)?:[^;}]*/g)) {
    for (const f of m[0].matchAll(/"([^"]+)"/g)) named.add(f[1]);
  }
  // 'Segoe UI' is only a system fallback at the end of a stack, never a declared face
  for (const f of named) assert.ok(['Geist', 'Segoe UI', 'Instrument Serif'].includes(f), `unexpected font name: ${f}`);
  // the game names no face of its own: the display font is the kit's Geist UI stack
  assert.match(rd('styles.css'), /--f-display-font:var\(--f-ui-font\)/);
  assert.match(rd('family.css'), /--f-ui-font:"Geist"/);
  for (const f of ['styles.css', 'theme.css', 'redesign.css', 'setup.css', 'fx.css', 'motion.css', 'print.css']) assert.doesNotMatch(strip(rd(f)), /@font-face|--font-display|--font-ui|--display-serif/, f);
});

test('index.html preloads only the Geist file (no Rubik or Cinzel) and loads the kit first', () => {
  const html = rd('index.html');
  const pre = [...html.matchAll(/<link rel="preload" href="([^"]+)" as="font"/g)].map((m) => m[1]);
  assert.deepEqual(pre, ['/fonts/geist-var.woff2']);
  assert.ok(html.indexOf('href="/family.css"') > -1 && html.indexOf('href="/family.css"') < html.indexOf('href="/styles.css"'), 'family.css first');
});

test('the five per-game variables are set on :root, and the light theme redefines the page and ink', () => {
  const top = /:root\{([^}]*)\}/.exec(strip(rd('styles.css')))[1];
  for (const v of ['--f-accent', '--f-on-accent', '--f-display-font', '--f-bg', '--f-ink']) assert.match(top, new RegExp(v + ':'), v);
  // only the five variables (and color-scheme) are set on :root, anywhere in the game's own CSS
  for (const f of ['styles.css', 'theme.css', 'redesign.css', 'setup.css', 'fx.css', 'motion.css']) for (const m of strip(rd(f)).matchAll(/:root(?:\[[^\]]*\]|:not\([^)]*\))*\s*\{([^}]*)\}/g)) for (const d of m[1].split(';').map((x) => x.trim()).filter(Boolean)) assert.match(d, /^(--f-accent|--f-on-accent|--f-display-font|--f-bg|--f-ink|color-scheme):/, `${f}: ${d}`);
  assert.match(strip(rd('styles.css')), /@media \(prefers-color-scheme:light\)\{\s*:root(?::not\(\[data-theme="dark"\]\))?\{--f-bg:#E9EEF9;--f-ink:#0E1F55;/);
  assert.match(rd('styles.css'), /--f-bg:#17317E/);
  assert.match(rd('styles.css'), /--f-bg:#E9EEF9/);
});

test('buttons use the three looks only: gold primary, outlined secondary, red-outlined danger; field radius, no pills', () => {
  // the looks are the kit's f-btn; the game defines no button look of its own
  const s = ['styles.css', 'theme.css', 'redesign.css', 'setup.css', 'fx.css', 'motion.css'].map((f) => strip(rd(f))).join('\n');
  assert.doesNotMatch(s, /(^|[}\s,])\.btn[.\s{:,[]/m, 'no .btn rules left');
  const k = strip(rd('family.css'));
  assert.match(k, /\.f-btn--primary\{[^}]*background:var\(--f-accent\)/, 'primary is filled');
  assert.match(k, /\.f-btn--secondary\{[^}]*background:transparent/, 'secondary is outlined');
  assert.match(k, /\.f-btn--danger\{[^}]*background:transparent/, 'danger is outlined, not filled');
  const js = fs.readdirSync(path.join(pub, 'js')).filter((f) => f.endsWith('.js')).map((f) => rd('js/' + f)).join('\n');
  assert.doesNotMatch(js, /class="[^"]*(?<![\w-])btn(?![\w-])/, 'no old btn class in the markup');
  // the kit defines --f-r-pill (999px) for completeness; no rule may use it
  assert.doesNotMatch(css(), /var\(--f-r-pill\)|var\(--r-pill\)|border-radius:[^;}]*999px/, 'no pill radius is used');
  assert.doesNotMatch(s, /\.btn\{[^}]*var\(--quiet\)/, 'no quiet-fill button');
});

test('tap targets are 44px or more: the seg and tiny link sizes in source, the button minimum', () => {
  const s = strip(rd('styles.css'));
  assert.match(rule(s, '.seg.mini button'), /min-height:44px/);
  assert.match(rule(s, '.link.tiny'), /min-height:44px/);
  assert.match(rule(s, '.seg button'), /min-height:44px/);
  assert.match(strip(rd('family.css')), /\.f-btn\{[^}]*min-height:var\(--f-btn-h\)/);
  assert.match(rd('family.css'), /--f-btn-h:(5[2-9]|[6-9]\d)px/);
});

test('no text is set in all caps, and no gradient sits on a button', () => {
  const all = css();
  const caps = [...all.matchAll(/text-transform:uppercase/g)];
  // the typed room code is an input, not a label
  assert.ok(caps.length <= 1, 'uppercase only on the room-code input');
  assert.doesNotMatch(strip(rd('styles.css')) + strip(rd('theme.css')), /\.btn[^{]*\{[^}]*gradient\(/);
});

test('home: one primary "Host", "Join", "Questions and answers", and a one-line tagline with the player count', () => {
  const app = rd('js/app.js');
  assert.match(app, /<h2 class="f-card__title path-title">Host<\/h2>/);
  assert.match(app, /<h2 class="f-card__title path-title">Join<\/h2>/);
  assert.match(app, /data-a="host">Host<\/button>/);
  assert.match(app, /data-a="goJoin">Join<\/button>/);
  assert.match(app, /<span class="f-row__main">Questions and answers<\/span>/);
  assert.match(app, /class="f-lede lede">A party game of quests and hidden traitors, played on phones\.</);
  assert.match(app, /class="f-text home-count">5 to 10 players</);
  const home = app.slice(app.indexOf('function home('), app.indexOf('function rulesPage('));
  assert.ok(home.length > 100, 'found home()');
  assert.equal((home.match(/class="f-btn f-btn--primary"/g) || []).length, 1, 'one primary on the home screen');
});

test('home: the Game Night link is still there, at the top (the kit header is static markup in index.html)', () => {
  const app = rd('js/app.js');
  assert.match(app, /return `<main id="main" class="f-wrap home">/);
  const idx = rd('index.html');
  assert.match(idx, /<!-- gk-header \{"name":"Quest Night"\} --><header class="f-header f-header--game">[\s\S]*class="f-header-gn f-family-link" href="https:\/\/gamenight\.hatethespurs\.com\/"/);
  assert.ok(idx.indexOf('<!-- gk-header') < idx.indexOf('<div id="app">'), 'the top bar sits outside the app container, so re-renders never rebuild it');
  const hdr = rd('js/error-screen.js');
  assert.match(hdr, /export const HUB_URL = 'https:\/\/gamenight\.hatethespurs\.com';/);
});

test('the kit copy is the same as packages/game-kit (sync-kit already checks this; the family file is not empty)', () => {
  assert.ok(rd('family.css').includes(':root{'), 'family.css is the kit copy, not the empty placeholder');
});
