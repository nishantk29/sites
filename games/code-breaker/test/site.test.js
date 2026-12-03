import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { ROOT, read, stripComments } from './helpers.js';
import { FAQ_GROUPS, FAQ_QA, renderFaq } from '../public/js/faq.js';
import { DIFFICULTIES, DIFFICULTY_ORDER, MAX_HINTS } from '../public/js/engine.js';

const FAMILY_SHA = 'b99e8bd4b2a2a952fc6a1caa72ad2ec1cf61b1466094e572166bb81c5aacf8c7';
const index = read('public/index.html'), notFound = read('public/404.html'), css = read('public/styles.css'), app = read('public/js/app.js');

test('family.css is the shared copy, byte for byte, and linked first', () => {
  const buf = fs.readFileSync(`${ROOT}/public/family.css`);
  assert.equal(crypto.createHash('sha256').update(buf).digest('hex'), FAMILY_SHA);
  const sibling = '/agent/repos/mafia-night/public/family.css';
  if (fs.existsSync(sibling)) assert.ok(buf.equals(fs.readFileSync(sibling)), 'identical to mafia-night');
  for (const [name, html] of [['index', index], ['404', notFound]]) {
    const links = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]*>/g)].map((m) => m[0]);
    assert.match(links[0], /href="\/family\.css"/, `${name}: family.css first`);
    assert.match(links[1], /href="\/styles\.css"/, `${name}: site css second`);
  }
});

test('family fonts are shipped and wired: Limelight display, Rubik UI', () => {
  for (const f of ['rubik-var', 'mafia-deco-400-core', 'mafia-deco-400-ext']) assert.ok(fs.statSync(`${ROOT}/public/fonts/${f}.woff2`).size > 1000, f);
  assert.match(css, /font-family:"Limelight"[^}]*mafia-deco-400-core\.woff2/);
  assert.match(css, /font-family:"Limelight"[^}]*mafia-deco-400-ext\.woff2/);
  assert.match(css, /font-family:"Rubik"[^}]*rubik-var\.woff2/);
  for (const hook of ['--f-accent', '--f-display-font', '--f-bg', '--f-ink']) assert.match(css, new RegExp(`:root\\{[^}]*${hook}:`), hook);
  assert.match(css, /--f-display-font:"Limelight"/);
  assert.ok(!/Alegreya|Arial,|font-family:\s*Arial/i.test(css.replace(/local\("Arial"\)/g, '')), 'only Limelight and Rubik');
});

test('home is always reachable: brand link in the header on every screen, plus All games', () => {
  for (const [name, html] of [['index', index], ['404', notFound]]) {
    const header = /<header[\s\S]*?<\/header>/.exec(html)[0];
    assert.match(header, /<a[^>]*href="\/"[^>]*data-home[^>]*>[\s\S]*Code Breaker/, `${name}: home brand link`);
    assert.match(header, /<a[^>]*href="https:\/\/gamenight\.hatethespurs\.com\/"[^>]*>All games<\/a>/, `${name}: All games link`);
    assert.match(header, /class="f-header/, `${name}: uses the family header`);
  }
  assert.match(index, /<header[^>]*id="site-header"/);
  assert.ok(index.indexOf('<header') < index.indexOf('<main'), 'header sits above every screen');
  assert.match(app, /data-home/);
  assert.match(app, /function goHome\(\)/);
  assert.match(app, /closest\('\[data-home\]'\)/);
});

test('going home is clean: leaves the game, closes the sheet, resets the URL, keeps the saved case', () => {
  const body = /function goHome\(\) \{([\s\S]*?)\n\}/.exec(app)[1];
  assert.match(body, /state\.view = 'home'/);
  assert.match(body, /state\.game = null/);
  assert.match(body, /history\.replaceState/);
  assert.match(app, /if \(sheet\.open\) sheet\.close\(\);\s*goHome\(\)/);
  assert.match(app, /Resume case/);
});

test('light mode: data-theme dark and light, a toggle, persisted, no flash on load', () => {
  assert.match(index, /<html[^>]*data-theme="dark"/);
  assert.match(css, /html\[data-theme="light"\]\{[^}]*--f-bg:/);
  assert.match(css, /html\[data-theme="light"\]\{[^}]*--f-ink:/);
  assert.match(css, /html\[data-theme="light"\]\{[^}]*--f-accent:/);
  assert.match(index, /id="theme-toggle"[^>]*aria-pressed/);
  assert.match(app, /setAttribute\('data-theme', t\)/);
  assert.match(app, /storage\.setItem\('cb:theme', next\)/);
  assert.match(index, /localStorage\.getItem\('cb:theme'\)[\s\S]*setAttribute\('data-theme'/, 'theme is applied before first paint');
  assert.match(notFound, /localStorage\.getItem\('cb:theme'\)/, '404 follows the saved theme');
  assert.match(index, /html\[data-theme="light"\]\{background:#F3EADA/);
  assert.match(app, /theme-color/);
});

test('light mode keeps contrast: gold accent text and ink pass 4.5:1 on their backgrounds', () => {
  const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const pick = (re) => re.exec(css)[1];
  const light = /html\[data-theme="light"\]\{([^}]*)\}/.exec(css)[1];
  const v = (name, s) => new RegExp(`${name}:(#[0-9A-Fa-f]{6})`).exec(s)[1];
  assert.ok(ratio(v('--f-accent', light), v('--f-on-accent', light)) >= 4.5, 'primary button label');
  assert.ok(ratio(v('--f-ink', light), v('--f-bg', light)) >= 7, 'body text');
  assert.ok(ratio(v('--muted', light), v('--f-bg', light)) >= 4.5, 'muted text');
  assert.ok(ratio(v('--muted', light), v('--panel', light)) >= 4.5, 'muted text on panels');
  const dark = /:root\{([^}]*)\}/.exec(css)[1];
  assert.ok(ratio(v('--muted', dark), v('--f-bg', dark)) >= 4.5);
  assert.ok(ratio(v('--muted', dark), v('--panel', dark)) >= 4.5);
  assert.ok(pick(/--f-accent:(#[0-9A-F]{6})/) && ratio(v('--f-accent', dark), '#1B1410') >= 4.5, 'dark primary label');
});

test('motion is 2x slower: --dur-scale 2 and every duration goes through it', () => {
  assert.match(css, /--dur-scale:\s*2\b/);
  const src = stripComments(css);
  const durations = [...src.matchAll(/(?:animation|transition)(?:-duration|-delay)?:([^;}]*)/g)].map((m) => m[1]);
  assert.ok(durations.length >= 8, 'the app animates');
  for (const d of durations) {
    for (const t of d.match(/\b\d+(?:\.\d+)?m?s\b/g) || []) {
      const ok = d.includes('var(--dur-scale)') || /^0s?$/.test(t);
      assert.ok(ok, `unscaled duration ${t} in "${d.trim()}"`);
    }
    const times = (d.match(/\b\d+(?:\.\d+)?ms\b/g) || []).length;
    assert.equal((d.match(/\b\d+(?:\.\d+)?ms \* /g) || []).length, times, `every duration is multiplied: ${d.trim()}`);
  }
  assert.match(app, /--dur-scale/);
  assert.match(app, /const dur = \(ms\)/);
  assert.ok(!/animation[^;{}]*linear|transition[^;{}]*linear/.test(src), 'no linear easing');
  assert.ok(!/cubic-bezier\([^)]*,\s*(?:1\.[1-9]|[2-9])/.test(src), 'no bouncy easing');
});

test('motion only moves transform and opacity, and reduced motion turns it off', () => {
  const src = stripComments(css);
  for (const m of src.matchAll(/transition:([^;}]*)/g)) for (const part of m[1].split(/,(?![^(]*\))/).filter((x) => !/^\s*none\b/.test(x))) assert.match(part.trim(), /^(transform|opacity|border-color)\b/, `transition on ${part.trim()}`);
  for (const m of src.matchAll(/@keyframes[^{]+\{([\s\S]*?\})\s*\}/g)) assert.ok(!/(?:^|[{;\s])(left|top|width|height|margin|padding)\s*:/.test(m[1]), 'keyframes only move transform and opacity');
  assert.match(src, /@media \(prefers-reduced-motion:reduce\)\{[^@]*animation:none !important;transition:none !important/);
  assert.match(src, /html\[data-fx="off"\] \*[^{]*\{animation:none !important;transition:none !important\}/);
  assert.match(index, /prefers-reduced-motion: reduce[\s\S]*data-fx', 'off'/);
  assert.match(app, /root\.dataset\.fx === 'off' \? 0/);
});

test('phone first: 44px tap targets everywhere, 52px primary, one gold primary per screen', () => {
  const fam = read('public/family.css');
  assert.match(fam, /--f-btn-h:52px/);
  assert.match(fam, /--f-tap:44px/);
  assert.match(css, /\.slot\{[^}]*width:44px;height:44px/);
  assert.match(css, /\.peg-btn\{[^}]*width:52px;height:48px/);
  assert.match(css, /\.level\{[^}]*min-height:64px/);
  assert.match(css, /\.faq-q summary\{min-height:var\(--f-tap\)/);
  const screens = { home: /function renderHome\(\)[\s\S]*?\n\}/, play: /function trayHtml\(\)[\s\S]*?\n\}/, result: /function renderResult\(\)[\s\S]*?\n\}/ };
  for (const [name, re] of Object.entries(screens)) {
    const body = re.exec(app)[0];
    if (name === 'home') {
      const branches = body.split('saved ?')[1].split(' : ');
      for (const b of branches) assert.equal((b.match(/f-btn--primary/g) || []).length, 1, 'home primary per branch');
    } else assert.equal((body.match(/f-btn--primary/g) || []).length, 1, `${name}: exactly one primary`);
    assert.ok(!/f-btn--danger/.test(body), `${name}: no danger button`);
  }
  assert.ok(!/text-transform:\s*uppercase|letter-spacing:\s*[1-9.]/.test(stripComments(css)), 'sentence case, no tracking');
});

test('390px: nothing can force horizontal overflow', () => {
  assert.match(css, /body\{[^}]*overflow-x:hidden/);
  assert.match(css, /\.cb-main\{[^}]*max-width:34rem/);
  assert.match(index, /width=device-width, initial-scale=1, viewport-fit=cover/);
  assert.match(css, /\.tray\{[^}]*margin:0 calc\(-1 \* var\(--f-s4\)\)/);
  assert.match(css, /\.cb-wordmark\{[^}]*white-space:nowrap/);
});

test('Limelight is display only: wordmark, titles, result headings', () => {
  const src = stripComments(css);
  const users = [...src.matchAll(/([^{}]+)\{[^}]*font-family:var\(--f-display-font\)/g)].map((m) => m[1].trim());
  for (const sel of users) assert.match(sel, /wordmark|title|casefile h2|dossier-name|h1|h2/, `display font on ${sel}`);
  assert.ok(users.length >= 6);
});

test('Rules and FAQ sheet is reachable from the header and footer, with grouped short lists', () => {
  assert.match(index, /id="rules-btn"/);
  assert.match(index, /<dialog[^>]*id="rules-sheet"/);
  assert.match(index, /data-rules/);
  assert.match(app, /showModal\(\)/);
  assert.ok(FAQ_GROUPS.length >= 6);
  for (const g of FAQ_GROUPS) { assert.ok(g.items.length >= 2 && g.items.length <= 8, g.title); for (const i of g.items) assert.ok(i.length < 260, `short: ${i}`); }
  assert.ok(FAQ_QA.length >= 3);
  assert.match(renderFaq(), /<details class="faq-q">/);
});

test('FAQ numbers come from the engine and match the spec', () => {
  const faq = FAQ_GROUPS.find((g) => g.title === 'Difficulty').items;
  assert.equal(faq.length, 4);
  const want = ['Easy (Rookie): 4 slots, 6 symbols, no repeats, 10 guesses.', 'Medium (Detective): 4 slots, 6 symbols, repeats allowed, 10 guesses.', 'Hard (Inspector): 4 slots, 8 symbols, repeats allowed, 10 guesses.', 'Expert (Mastermind): 5 slots, 8 symbols, repeats allowed, 12 guesses.'];
  assert.deepEqual(faq, want);
  assert.ok(FAQ_GROUPS.find((g) => g.title === 'Hints').items[0].includes(`${MAX_HINTS} hints`));
  assert.ok(FAQ_GROUPS.find((g) => g.title === 'Fresh cases').items.some((i) => /4 hours/.test(i)));
  assert.equal(DIFFICULTY_ORDER.length, Object.keys(DIFFICULTIES).length);
});

test('the 404 page is noir and offers both ways out', () => {
  assert.match(notFound, /This page slipped into the shadows/);
  assert.match(notFound, /<a class="f-btn f-btn--primary" href="https:\/\/gamenight\.hatethespurs\.com\/">Go to Game Night home<\/a>/);
  assert.match(notFound, /<a class="f-btn f-btn--secondary" href="\/">Back to Code Breaker home<\/a>/);
  assert.equal((notFound.match(/f-btn--primary/g) || []).length, 1);
  assert.match(notFound, /noindex/);
  assert.match(notFound, /<h1[^>]*>This page slipped into the shadows<\/h1>/);
});

test('the case file is on screen during play and in the final reveal', () => {
  assert.match(app, /function renderPlay\(\)[\s\S]*logHtml\(g, \{ newestFirst: true \}\)/);
  assert.match(app, /function renderResult\(\)[\s\S]*\$\{logHtml\(g\)\}/);
  assert.match(app, /Case file/);
});

test('pegs are readable without colour: every board peg is an svg with a letter and a shape', async () => {
  const { pegSvg } = await import('../public/js/pegs.js');
  const shapes = new Set();
  for (let id = 0; id < 8; id++) {
    const svg = pegSvg(id);
    assert.match(svg, /<text[^>]*>[A-Z]<\/text>/);
    assert.match(svg, /aria-label="[A-Za-z]+, letter [A-Z], [a-z]+"/);
    shapes.add(/<g fill="[^"]+" stroke="#0B0B0D" stroke-width="1.4" paint-order="stroke">(<[a-z]+)[^>]*?(?: d="([^"]{0,20})|r="10.5"|x="2.5")/.exec(svg)[0]);
  }
  assert.equal(shapes.size, 8, 'eight different outlines');
});
