import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ROOT, read, stripComments } from './helpers.js';
import { FAQ_GROUPS, FAQ_QA, LEVEL_ROWS, renderHelpPage } from '../public/js/faq.js';
import { MAX_HINTS } from '../public/js/engine.js';

const index = read('public/index.html'), notFound = read('public/404.html'), css = read('public/styles.css'), app = read('public/js/app.js');

test('family.css is the shared copy, byte for byte, and linked first', () => {
  const buf = fs.readFileSync(`${ROOT}/public/family.css`);
  // Never pin a hash here: the kit is the source of truth (`npm run sync-kit` at the repo root copies it). When the kit is
  // next to this game (the monorepo), the copies must match it byte for byte; shipped alone, the file must still be the family file.
  const kit = `${ROOT}/../../packages/game-kit`;
  if (fs.existsSync(`${kit}/family.css`)) {
    assert.ok(buf.equals(fs.readFileSync(`${kit}/family.css`)), 'family.css identical to packages/game-kit');
    assert.ok(fs.readFileSync(`${ROOT}/public/fonts/rubik-var.woff2`).equals(fs.readFileSync(`${kit}/fonts/rubik-var.woff2`)), 'rubik-var.woff2 identical to the kit');
  } else assert.match(buf.toString(), /Source of truth: packages\/game-kit\/family\.css/);
  for (const [name, html] of [['index', index], ['404', notFound]]) {
    const links = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]*>/g)].map((m) => m[0]);
    assert.match(links[0], /href="\/family\.css"/, `${name}: family.css first`);
    assert.match(links[1], /href="\/styles\.css"/, `${name}: site css second`);
  }
});

test('Rubik from the kit plus the game title face: no other face is shipped or named, the five hooks sit on :root', () => {
  assert.ok(fs.statSync(`${ROOT}/public/fonts/rubik-var.woff2`).size > 1000);
  assert.deepEqual(fs.readdirSync(`${ROOT}/public/fonts`).sort(), ['LICENSE-rubik.txt', 'LICENSE-instrument-serif.txt', 'LICENSE-stardos-stencil.txt', 'rubik-var.woff2', 'instrument-serif-400.woff2', 'stardos-stencil.woff2'].sort());
  const root = /:root\{([^}]*)\}/.exec(css)[1];
  for (const hook of ['--f-accent', '--f-on-accent', '--f-display-font', '--f-bg', '--f-ink']) assert.match(root, new RegExp(`${hook}:`), hook);
  assert.match(root, /--f-display-font:"Stardos Stencil","Title stand-in","Rubik"/);
  assert.deepEqual([...css.matchAll(/@font-face\{font-family:"([^"]+)"/g)].map((m) => m[1]), ['Stardos Stencil', 'Title stand-in'], 'the Rubik @font-face lives in family.css only');
  for (const [name, src] of [['styles.css', stripComments(css.replace(/@font-face\{font-family:"(?:Title|Text) stand-in"[^}]*\}/g, '').replace(/\/\* The game's own title face[^\n]*\n@font-face\{[^}]*\}\n/, '').replace(/--f-display-font:[^;]*;/, ''))], ['index.html', index], ['404.html', notFound], ['cars.js', read('public/js/cars.js')]]) {
    assert.ok(!/Limelight|Geist|Cinzel|Arial|Helvetica|Alegreya|mafia-deco|serif\b(?!\))|monospace/i.test(src.replace(/system-ui,sans-serif/g, '').replace(/sans-serif/g, '')), `${name} names only Rubik`);
  }
  assert.match(css, /button,input,select,textarea,summary\{font-family:inherit\}/, 'every control inherits the page font');
  assert.match(css, /html\{[^}]*font-family:var\(--f-ui-font\)[^}]*font-synthesis:none/);
});

test('home is always reachable: the kit brand link in the header on every screen, plus the Game Night link', () => {
  for (const [name, html] of [['index', index], ['404', notFound]]) {
    const header = /<header[\s\S]*?<\/header>/.exec(html)[0];
    assert.match(header, /<a class="f-header-home" href="\/">[\s\S]*Running Order/, `${name}: home brand link`);
    assert.match(header, /class="f-header-gn f-family-link" href="https:\/\/gamenight\.hatethespurs\.com\/"/, `${name}: Game Night link`);
    assert.match(header, /class="f-header-help" href="\/help"/, `${name}: help icon goes to /help`);
    assert.match(header, /class="f-header f-header--game"/, `${name}: uses the kit header`);
  }
  assert.match(index, /<!-- gk-header \{"name":"Running Order","menu":true\} --><header class="f-header f-header--game">/);
  assert.ok(index.indexOf('<header') < index.indexOf('id="app"'), 'header sits above every screen');
  assert.match(app, /guardLeave\(\{[^}]*goHome \}\)/); // the kit's logo handler, with this game's goHome
  assert.match(app, /function goHome\(\)/);
});

test('going home is clean: resets the URL, resets the back stack and keeps the saved game', () => {
  const body = /function goHome\(\) \{([\s\S]*?)\n\}/.exec(app)[1];
  assert.match(body, /history\.replaceState/);
  assert.match(body, /show\('home'\)/);
  assert.match(body, /stack\.reset\(\)/);
  assert.ok(!/saved\.clear/.test(body), 'the game in progress is kept');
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

test('motion is short: nothing over 400ms, nothing loops, one ease', () => {
  const src = stripComments(css);
  assert.ok(!/infinite/.test(src), 'no loops');
  const decls = [...src.matchAll(/(?:animation|transition)(?:-duration|-delay)?:([^;}]*)/g)].map((m) => m[1]);
  assert.ok(decls.length >= 2, 'the app animates');
  for (const d of decls) for (const t of d.match(/\b\d+(?:\.\d+)?ms\b/g) || []) assert.ok(parseFloat(t) <= 400, `${t} is over 400ms in "${d.trim()}"`);
  assert.ok(!/animation[^;{}]*linear|transition[^;{}]*linear|cubic-bezier\(/.test(src), 'the kit ease only (var(--f-ease))');
});

test('motion only moves transform and opacity, and reduced motion turns it off', () => {
  const src = stripComments(css);
  for (const m of src.matchAll(/transition:([^;}]*)/g)) for (const part of m[1].split(/,(?![^(]*\))/).filter((x) => !/^\s*none\b/.test(x))) assert.match(part.trim(), /^(transform|opacity)\b/, `transition on ${part.trim()}`);
  for (const m of src.matchAll(/@keyframes[^{]+\{([\s\S]*?\})\s*\}/g)) assert.ok(!/(?:^|[{;\s])(left|top|width|height|margin|padding)\s*:/.test(m[1]), 'keyframes only move transform and opacity');
  assert.match(src, /@media \(prefers-reduced-motion:reduce\)\{[^@]*animation:none!important;transition:none!important/);
  assert.match(src, /html\[data-fx="off"\] \*[^{]*\{animation:none!important;transition:none!important\}/);
  assert.match(index, /prefers-reduced-motion: reduce[\s\S]*data-fx', 'off'/);
  assert.match(notFound, /prefers-reduced-motion: reduce[\s\S]*data-fx', 'off'/);
  assert.ok(!/setTimeout\(/.test(app), 'no screen waits on an animation');
});

test('phone first: 44px tap targets everywhere, 52px primary, one primary per screen', () => {
  const fam = read('public/family.css');
  assert.match(fam, /--f-btn-h:52px/);
  assert.match(fam, /--f-tap:44px/);
  assert.match(css, /\.ro-car\{[^}]*min-height:72px/); // seven cars and six 4px gaps in 328px leave 44px each
  assert.match(css, /\.ro-actions \.f-btn\{min-height:52px\}/);
  assert.match(css, /\.ro-levels \.f-btn\{[^}]*min-height:56px/);
  const controls = /function controls\(\)[\s\S]*?\n\}/.exec(app)[0];
  const [over, playing] = controls.split('const sent = alreadySent');
  for (const [name, body] of [['game over', over], ['playing', playing]]) assert.equal((body.match(/'primary'/g) || []).length, 1, `${name}: exactly one primary`);
  assert.ok(!/'danger'/.test(app), 'no danger button');
  assert.ok(!/text-transform:\s*uppercase|letter-spacing:\s*[0-9.]/.test(stripComments(css)), 'sentence case, no positive tracking');
});

test('390px: nothing can force horizontal overflow', () => {
  assert.match(css, /body\{[^}]*overflow-x:hidden/);
  assert.match(css, /\.cb-main\{[^}]*width:min\(var\(--f-maxw\),100% - 2 \* var\(--f-margin\)\)/);
  assert.match(index, /width=device-width, initial-scale=1, viewport-fit=cover/);
  assert.match(css, /\.ro-train\{[^}]*grid-template-columns:repeat\(var\(--ro-n\),minmax\(0,1fr\)\)/);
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

test('level table numbers come from the engine', () => {
  assert.deepEqual(LEVEL_ROWS, [['Branch line', '5', '7'], ['Main line', '6', '8'], ['Goods yard', '7', '9']]);
  assert.ok(FAQ_GROUPS.find((g) => g.title === 'Tips').items[0].includes(`${MAX_HINTS} tips`));
});

test('the 404 page is the shared not-found page: kit header, both ways out, noindex', () => {
  assert.match(notFound, /<main id="main" class="f-textpage f-notfound"><h1>Page not found<\/h1>/);
  assert.match(notFound, /<a class="f-btn f-btn--primary" href="\/">Back to Running Order<\/a>/);
  assert.match(notFound, /<a class="f-btn f-btn--secondary" href="https:\/\/gamenight\.hatethespurs\.com\/">All the games on Game Night<\/a>/);
  assert.equal((notFound.match(/f-btn--primary/g) || []).length, 1);
  assert.match(notFound, /noindex/);
});

test('every sent train and its answer stay on screen, during play and after', () => {
  assert.match(app, /function log\(\)/);
  assert.match(app, /class: 'ro-yard' \}, buttons\), log\(\)\)\);/);
  assert.match(app, /'Sent trains'/);
});

test('cars are readable without colour: each is named on screen', () => {
  assert.match(app, /class: 'ro-name' \}, CARS\[id\]\.name/);
  assert.match(app, /'aria-label': `Place \$\{i \+ 1\}: \$\{CARS\[id\]\.name\}/);
});

// Enter sends the train from anywhere but a control, which keeps its own Enter.
test('Enter sends the train from the page, and a focused button keeps its own Enter', () => {
  const enter = app.split('\n').find((l) => l.includes("e.key === 'Enter'"));
  assert.ok(enter, 'there is an Enter branch');
  assert.match(enter, /closest\?\.\('button, a/);
  assert.match(enter, /dispatch\(\)/);
});
