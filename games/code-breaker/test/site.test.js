import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ROOT, read, stripComments } from './helpers.js';
import { FAQ_GROUPS, FAQ_QA, RANK_ROWS, renderHelpPage } from '../public/js/faq.js';
import { DIFFICULTIES, DIFFICULTY_ORDER, MAX_HINTS } from '../public/js/engine.js';

const index = read('public/index.html'), notFound = read('public/404.html'), css = read('public/styles.css'), app = read('public/js/app.js');

test('family.css is the shared copy, byte for byte, and linked first', () => {
  const buf = fs.readFileSync(`${ROOT}/public/family.css`);
  // Never pin a hash here: the kit is the source of truth (`npm run sync-kit` at the repo root copies it). When the kit is
  // next to this game (the monorepo), the copies must match it byte for byte; shipped alone, the file must still be the family file.
  const kit = `${ROOT}/../../packages/game-kit`;
  if (fs.existsSync(`${kit}/family.css`)) {
    assert.ok(buf.equals(fs.readFileSync(`${kit}/family.css`)), 'family.css identical to packages/game-kit');
    assert.ok(fs.readFileSync(`${ROOT}/public/fonts/geist-var.woff2`).equals(fs.readFileSync(`${kit}/fonts/geist-var.woff2`)), 'geist-var.woff2 identical to the kit');
  } else assert.match(buf.toString(), /Source of truth: packages\/game-kit\/family\.css/);
  for (const [name, html] of [['index', index], ['404', notFound]]) {
    const links = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]*>/g)].map((m) => m[0]);
    assert.match(links[0], /href="\/family\.css"/, `${name}: family.css first`);
    assert.match(links[1], /href="\/styles\.css"/, `${name}: site css second`);
  }
});

test('Geist only: the kit ships the font, no other face is shipped or named, the five hooks sit on :root', () => {
  assert.ok(fs.statSync(`${ROOT}/public/fonts/geist-var.woff2`).size > 1000);
  assert.deepEqual(fs.readdirSync(`${ROOT}/public/fonts`).sort(), ['LICENSE-geist.txt', 'LICENSE-instrument-serif.txt', 'geist-var.woff2', 'instrument-serif-400.woff2']);
  const root = /:root\{([^}]*)\}/.exec(css)[1];
  for (const hook of ['--f-accent', '--f-on-accent', '--f-display-font', '--f-bg', '--f-ink']) assert.match(root, new RegExp(`${hook}:`), hook);
  assert.match(root, /--f-display-font:"Geist"/);
  assert.ok(!/@font-face/.test(css), 'the Geist @font-face lives in family.css only');
  for (const [name, src] of [['styles.css', stripComments(css)], ['index.html', index], ['404.html', notFound], ['pegs.js', read('public/js/pegs.js')]]) {
    assert.ok(!/Limelight|Rubik|Cinzel|Arial|Helvetica|Alegreya|mafia-deco|serif\b(?!\))|monospace/i.test(src.replace(/system-ui,sans-serif/g, '').replace(/sans-serif/g, '')), `${name} names only Geist`);
  }
  assert.match(css, /button,input,select,textarea,summary\{font-family:inherit\}/, 'every control inherits the page font');
  assert.match(css, /html\{[^}]*font-family:var\(--f-ui-font\)[^}]*font-synthesis:none/);
});

test('home is always reachable: the kit brand link in the header on every screen, plus the Game Night link', () => {
  for (const [name, html] of [['index', index], ['404', notFound]]) {
    const header = /<header[\s\S]*?<\/header>/.exec(html)[0];
    assert.match(header, /<a class="f-header-home" href="\/">[\s\S]*Code Breaker/, `${name}: home brand link`);
    assert.match(header, /class="f-header-gn f-family-link" href="https:\/\/gamenight\.hatethespurs\.com\/"/, `${name}: Game Night link`);
    assert.match(header, /class="f-header-help" href="\/help"/, `${name}: help icon goes to /help`);
    assert.match(header, /class="f-header f-header--game"/, `${name}: uses the kit header`);
  }
  assert.match(index, /<!-- gk-header \{"name":"Code Breaker","menu":true\} --><header class="f-header f-header--game">/);
  assert.ok(index.indexOf('<header') < index.indexOf('<main'), 'header sits above every screen');
  assert.match(app, /guardLeave\(\{[^}]*goHome \}\)/); // the kit's logo handler, with this game's goHome
  assert.match(app, /function goHome\(\)/);
});

test('going home is clean: leaves the game, closes the sheet, resets the URL, keeps the saved case', () => {
  const body = /function goHome\(\) \{([\s\S]*?)\n\}/.exec(app)[1];
  assert.match(body, /state\.view = 'home'/);
  assert.match(body, /state\.game = null/);
  assert.match(body, /history\.replaceState/);
  assert.match(app, /guardLeave\(\{[^}]*goHome \}\)/);
  assert.match(app, /Resume game/);
});

test('dark mode follows the system unless the shared light/dark choice is set; no toggle or saved theme of its own, no flash on load', () => {
  const SHARED = /<!-- (gk|nk)-(header|theme)[\s\S]*?<!-- \/\1-\2 -->/g; // the shared button and script (packages/foundation/theme.mjs)
  assert.match(css, /@media \(prefers-color-scheme:dark\)\{\s*:root(?::not\(\[data-theme="light"\]\))?\{[^}]*--f-bg:[^}]*--f-ink:/);
  assert.match(css, /:root\[data-theme="dark"\]\{[^}]*--f-bg:/, 'the shared choice can force dark');
  assert.ok(!/data-theme|theme-toggle|cb:theme/.test((index + notFound + app).replace(SHARED, '').replace(/<style>[\s\S]*?<\/style>/g, '')), 'no theme code of its own');
  assert.match(index, /<meta name="color-scheme" content="light dark">/);
  assert.match(index, /<style>html\{background:#EDEFF5\}@media \(prefers-color-scheme:dark\)\{html:not\(\[data-theme="light"\]\)\{background:#11131B\}\}html\[data-theme="dark"\]\{background:#11131B\}<\/style>/);
  assert.match(notFound, /prefers-color-scheme:dark/);
});

test('motion is short: nothing over 400ms except the Dial mascot loops, one ease, no dur-scale knob', () => {
  const src = stripComments(css);
  assert.ok(!/--dur-scale|dur-scale/.test(src + app), 'durations are written as seen');
  const decls = [...src.matchAll(/(?:animation|transition)(?:-duration|-delay)?:([^;}]*)/g)].map((m) => m[1]);
  assert.ok(decls.length >= 8, 'the app animates');
  for (const d of decls) {
    if (/infinite/.test(d)) { assert.match(d, /^cb-(blink|sway)\b/, `only the mascot loops: ${d}`); continue; } // the page's one animated hero (AGENTS.md)
    for (const t of d.match(/\b\d+(?:\.\d+)?ms\b/g) || []) if (!/calc\(var\(--[ik]\) \* \d+ms\)/.test(d) && !/calc\(var\(--(i|k)\)/.test(d)) assert.ok(parseFloat(t) <= 400, `${t} is over 400ms in "${d.trim()}"`);
  }
  for (const loop of src.match(/html\[data-fx="on"\][^{]*\{[^}]*infinite[^}]*\}/g) || []) assert.match(loop, /\.cb-mascot/, `a loop outside the mascot: ${loop}`);
  assert.ok(!/animation[^;{}]*linear|transition[^;{}]*linear/.test(src), 'no linear easing');
  assert.ok(!/cubic-bezier\(/.test(src), 'the kit ease only (var(--f-ease))');
  assert.match(app, /const dur = \(ms\)/);
});

test('motion only moves transform and opacity, and reduced motion turns it off', () => {
  const src = stripComments(css);
  for (const m of src.matchAll(/transition:([^;}]*)/g)) for (const part of m[1].split(/,(?![^(]*\))/).filter((x) => !/^\s*none\b/.test(x))) assert.match(part.trim(), /^(transform|opacity)\b/, `transition on ${part.trim()}`);
  for (const m of src.matchAll(/@keyframes[^{]+\{([\s\S]*?\})\s*\}/g)) assert.ok(!/(?:^|[{;\s])(left|top|width|height|margin|padding)\s*:/.test(m[1]), 'keyframes only move transform and opacity');
  assert.match(src, /@media \(prefers-reduced-motion:reduce\)\{[^@]*animation:none!important;transition:none!important/);
  assert.match(src, /html\[data-fx="off"\] \*[^{]*\{animation:none!important;transition:none!important\}/);
  assert.match(index, /prefers-reduced-motion: reduce[\s\S]*data-fx', 'off'/);
  assert.match(notFound, /prefers-reduced-motion: reduce[\s\S]*data-fx', 'off'/);
  assert.match(app, /root\.dataset\.fx === 'off' \? 0/);
  assert.ok(!/cb-scene|cb-dial-ring|cb-tumbler/.test(src + index), 'no ambient background: the Dial is the one animated hero');
});

test('phone first: 44px tap targets everywhere, 52px primary, one primary per screen', () => {
  const fam = read('public/family.css');
  assert.match(fam, /--f-btn-h:52px/);
  assert.match(fam, /--f-tap:44px/);
  assert.match(css, /\.slot\{[^}]*width:44px;height:44px/);
  assert.match(css, /\.peg-btn\{[^}]*width:52px;height:48px/);
  assert.match(css, /\.level\{[^}]*min-height:64px/);
  const screens = { home: /function renderHome\(\)[\s\S]*?\n\}/, play: /function trayHtml\(\)[\s\S]*?\n\}/, result: /function renderResult\(\)[\s\S]*?\n\}/ };
  for (const [name, re] of Object.entries(screens)) {
    const body = re.exec(app)[0];
    if (name === 'home') {
      const branches = body.split('saved ?')[1].split(' : ');
      for (const b of branches) assert.equal((b.match(/f-btn--primary/g) || []).length, 1, 'home primary per branch');
    } else assert.equal((body.match(/f-btn--primary/g) || []).length, 1, `${name}: exactly one primary`);
    assert.ok(!/f-btn--danger/.test(body), `${name}: no danger button`);
  }
  assert.ok(!/text-transform:\s*uppercase|letter-spacing:\s*[0-9.]/.test(stripComments(css)), 'sentence case, no positive tracking');
});

test('390px: nothing can force horizontal overflow', () => {
  assert.match(css, /body\{[^}]*overflow-x:hidden/);
  assert.match(css, /\.cb-main\{[^}]*width:min\(var\(--f-maxw\),100% - 2 \* var\(--f-margin\)\)/); // the page container, as the header and footer
  assert.match(index, /width=device-width, initial-scale=1, viewport-fit=cover/);
  assert.match(css, /\.tray\{[^}]*margin:0 calc\(-1 \* var\(--f-s4\)\)/);
  assert.match(read('public/family.css'), /\.f-header--std \.f-header-title\{[^}]*white-space:nowrap[^}]*text-overflow:ellipsis/);
});

test('How to play is a page: the header help icon links to /help, there is no dialog, and the grouped lists are short', () => {
  assert.match(index, /class="f-header-help" href="\/help"/);
  assert.ok(!/<dialog|rules-sheet|showModal|data-rules/.test(index + app), 'no rules dialog');
  assert.ok(FAQ_GROUPS.length >= 4);
  for (const g of FAQ_GROUPS) { assert.ok(g.items.length >= 2 && g.items.length <= 8, g.title); for (const i of g.items) assert.ok(i.length < 260, `short: ${i}`); }
  assert.ok(FAQ_QA.length >= 3);
  assert.match(renderHelpPage(), /<details><summary>/);
  assert.match(renderHelpPage(), /<table class="f-table">/);
});

test('rank table numbers come from the engine and match the spec', () => {
  assert.deepEqual(RANK_ROWS, [
    ['Rookie (easy)', '4', '6', 'No', '10'],
    ['Detective (medium)', '4', '6', 'Yes', '10'],
    ['Inspector (hard)', '4', '8', 'Yes', '10'],
    ['Legend (expert)', '5', '8', 'Yes', '12'],
  ]);
  assert.ok(FAQ_GROUPS.find((g) => g.title === 'Hints').items[0].includes(`${MAX_HINTS} hints`));
  assert.ok(FAQ_GROUPS.find((g) => g.title === 'New cases').items.some((i) => /4 hours/.test(i)));
  assert.equal(DIFFICULTY_ORDER.length, Object.keys(DIFFICULTIES).length);
});

test('the 404 page is the shared not-found page: kit header, both ways out, noindex', () => {
  assert.match(notFound, /<main id="main" class="f-textpage f-notfound"><h1>Page not found<\/h1>/);
  assert.match(notFound, /<a class="f-btn f-btn--primary" href="\/">Back to Code Breaker<\/a>/);
  assert.match(notFound, /<a class="f-btn f-btn--secondary" href="https:\/\/gamenight\.hatethespurs\.com\/">All the games on Game Night<\/a>/);
  assert.equal((notFound.match(/f-btn--primary/g) || []).length, 1);
  assert.match(notFound, /noindex/);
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

// faq.js and help.html: "Enter checks your guess". Every render() focuses <main id="main">, so the key handler must
// not require document.body as the target (audit 2026-12-10: Enter did nothing after Start new case).
test('Enter checks the guess from <main>, not only from the page body; a focused button keeps its own Enter', () => {
  const enter = app.split('\n').find((l) => l.includes("k === 'enter'"));
  assert.ok(enter, 'there is an Enter branch');
  assert.doesNotMatch(enter, /e\.target === document\.body/);
  assert.match(enter, /closest\?\.\('button, a/);
  assert.match(enter, /submit\(\)/);
});
