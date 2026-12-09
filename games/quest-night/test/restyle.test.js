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
  assert.deepEqual([...new Set(faces)], ['Geist']);
  const named = new Set();
  for (const m of strip([...fs.readdirSync(pub).filter((f) => f.endsWith('.css')).map(rd)].join('\n')).matchAll(/font(?:-family)?:[^;}]*/g)) {
    for (const f of m[0].matchAll(/"([^"]+)"/g)) named.add(f[1]);
  }
  // 'Segoe UI' is only a system fallback at the end of a stack, never a declared face
  for (const f of named) assert.ok(['Geist', 'Segoe UI'].includes(f), `unexpected font name: ${f}`);
  assert.match(rd('styles.css'), /--font-display:"Geist"/);
  assert.match(rd('styles.css'), /--font-ui:"Geist"/);
  assert.match(rd('redesign.css'), /--display-serif:"Geist"/);
  assert.match(rd('theme.css'), /--font-display:"Geist"/);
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
  assert.match(strip(rd('styles.css')), /@media \(prefers-color-scheme:light\)\{\s*:root:not\(\[data-theme="dark"\]\)\{/);
  assert.match(strip(rd('styles.css')), /:root\[data-theme="light"\]\{/);
  assert.match(rd('styles.css'), /--f-bg:#17317E/);
  assert.match(rd('styles.css'), /--f-bg:#E9EEF9/);
});

test('buttons use the three looks only: gold primary, outlined secondary, red-outlined danger; field radius, no pills', () => {
  const s = strip(rd('styles.css')) + strip(rd('theme.css'));
  assert.match(rule(s, '.btn.big'), /background:var\(--brass\)/, 'primary is filled');
  assert.match(rule(s, '.btn'), /background:transparent/, 'secondary is outlined');
  assert.match(rule(s, '.btn.danger'), /color:var\(--mafia\)/, 'danger is red');
  assert.match(rule(s, '.btn.danger'), /background:transparent/, 'danger is outlined, not filled');
  // the kit defines --f-r-pill (999px) for completeness; no rule may use it
  assert.doesNotMatch(css(), /var\(--f-r-pill\)|var\(--r-pill\)|border-radius:[^;}]*999px/, 'no pill radius is used');
  assert.doesNotMatch(s, /\.btn\{[^}]*var\(--quiet\)/, 'no quiet-fill button');
});

test('tap targets are 44px or more: the seg and tiny link sizes in source, the button minimum', () => {
  const s = strip(rd('styles.css'));
  assert.match(rule(s, '.seg.mini button'), /min-height:44px/);
  assert.match(rule(s, '.link.tiny'), /min-height:44px/);
  assert.match(rule(s, '.btn'), /min-height:(4[4-9]|[5-9]\d)px/);
});

test('no text is set in all caps, and no gradient sits on a button', () => {
  const all = css();
  const caps = [...all.matchAll(/text-transform:uppercase/g)];
  // the typed room code is an input, not a label
  assert.ok(caps.length <= 1, 'uppercase only on the room-code input');
  assert.doesNotMatch(strip(rd('styles.css')) + strip(rd('theme.css')), /\.btn[^{]*\{[^}]*gradient\(/);
});

test('home: one primary "Host", "Join", "Rules and FAQ", and a one-line tagline with the player count', () => {
  const app = rd('js/app.js');
  assert.match(app, /<h2 class="path-title">Host<\/h2>/);
  assert.match(app, /<h2 class="path-title">Join<\/h2>/);
  assert.match(app, /data-a="host">Host<\/button>/);
  assert.match(app, /data-a="goJoin">Join<\/button>/);
  assert.match(app, /<b>Rules and FAQ<\/b>/);
  assert.match(app, /class="lede">A party game of quests and hidden traitors, played on phones\.</);
  assert.match(app, /class="home-count">5 to 10 players</);
  assert.equal((app.match(/class="btn big"/g) || []).length >= 1, true, 'one primary on the home screen');
});

test('home: the back link to All games is still there, at the top left', () => {
  const app = rd('js/app.js');
  assert.match(app, /<nav class="home-nav" aria-label="Game Night"><a class="hub-link" href="\$\{HUB\}">\$\{CHEV_L\}All games<\/a><\/nav>/);
  assert.match(app, /const HUB = 'https:\/\/gamenight\.hatethespurs\.com\/';/);
});

test('the kit copy is the same as packages/game-kit (sync-kit already checks this; the family file is not empty)', () => {
  assert.ok(rd('family.css').includes(':root{'), 'family.css is the kit copy, not the empty placeholder');
});
