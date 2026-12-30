// Unit tests of the design-standard checker and its exceptions file.
import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as C from './design-standard-check.mjs';

const GOOD_HEADER = '<header class="f-header f-header--std"><a class="f-header-home" href="/">All games</a><span class="f-header-title">X</span><a class="f-header-help" href="/help">Help</a></header>';

test('the standard top bar passes', () => {
  assert.equal(C.ownHeader('index.html', GOOD_HEADER), 0);
  assert.equal(C.headerLinks('index.html', GOOD_HEADER), 0);
  assert.equal(C.ownHeaderLink('index.html', GOOD_HEADER), 0);
});

test('an app header, a missing Help link and an unknown link are caught', () => {
  assert.equal(C.ownHeader('index.html', '<header class="top">x</header>'), 1);
  assert.equal(C.ownHeader('app.js', "document.createElement('header')"), 1);
  const noHelp = '<header class="f-header"><a class="f-header-home" href="/">All games</a></header>';
  assert.equal(C.headerLinks('index.html', noHelp), 1);
  assert.equal(C.ownHeaderLink('index.html', '<header class="f-header"><a href="/x">Extra</a></header>'), 1);
});

test('own-coloured buttons are caught, kit buttons pass', () => {
  assert.equal(C.ownButton('index.html', '<button class="f-btn f-btn--primary">Go</button>'), 0);
  assert.equal(C.ownButton('index.html', '<button class="btn-primary">Go</button>'), 1);
  assert.equal(C.ownButton('app.js', "el.className = 'game-button big';"), 1);
});

test('fonts: kit variables and generics pass, named faces and @font-face are caught', () => {
  assert.equal(C.ownFont('styles.css', 'h1{font-family:var(--f-display-font),system-ui,sans-serif}'), 0);
  assert.equal(C.ownFont('styles.css', 'h1{font-family:"Alegreya",serif}'), 1);
  assert.ok(C.ownFont('styles.css', '@font-face{font-family:X;src:url(a.woff2)}') >= 1);
  assert.equal(C.ownFont('styles.css', '@font-face{font-family:"Title stand-in";src:local("Arial");size-adjust:90%}'), 0);
  assert.ok(C.ownFont('styles.css', '@font-face{font-family:"Title stand-in";src:url(a.woff2);size-adjust:90%}') >= 1, 'a stand-in ships no file');
  assert.equal(C.ownFont('index.html', '<link href="https://fonts.googleapis.com/css2?family=X" rel="stylesheet">'), 1);
});

test(':root may set only the five variables; other :root variables and html selectors are caught', () => {
  assert.equal(C.forbiddenRootVar('styles.css', ':root{--f-accent:#fff;--f-ink:#000;--f-display-font:Geist}'), 0);
  assert.equal(C.forbiddenRootVar('styles.css', ':root{--f-border:4px;--f-shadow:none}'), 2);
  assert.equal(C.forbiddenRootVar('styles.css', 'html{--pal:red}'), 1);
  assert.equal(C.forbiddenRootVar('styles.css', '.card{--f-border:4px}'), 0);
});

test('compareKnown reports new, changed and fixed violations', () => {
  const known = [{ app: 'games/a', rule: 'own-button', note: 'x.js', count: 2 }];
  assert.deepEqual(C.compareKnown(known, known), []);
  assert.equal(C.compareKnown([...known, { app: 'games/a', rule: 'own-font', note: 'y.css', count: 1 }], known).length, 1);
  assert.equal(C.compareKnown([{ ...known[0], count: 3 }], known).length, 1);
  assert.equal(C.compareKnown([], known)[0].startsWith('FIXED'), true);
});

test('exceptions file has the schema, and exceptions cover only their app and rule', () => {
  const file = JSON.parse(readFileSync(join(C.ROOT, 'scripts/design-standard-exceptions.json'), 'utf8'));
  assert.ok(file.schema && typeof file.schema.app === 'string' && typeof file.schema.rule === 'string' && typeof file.schema.reason === 'string');
  assert.deepEqual(file.exceptions.map((e) => `${e.app}:${e.rule}`), ['games/four-groups:small-text', 'sites/power:own-font', 'sites/power:forbidden-root-var', 'sites/be-right-back:site-spacing']);
  const v = [{ app: 'games/a', rule: 'own-font', note: 'x.css', count: 1 }, { app: 'games/b', rule: 'own-font', note: 'x.css', count: 1 }];
  assert.deepEqual(C.applyExceptions(v, [{ app: 'games/a', rule: 'own-font', reason: 'r' }]), [v[1]]);
});

test('summarise builds the app by rule table', () => {
  const { rows } = C.summarise([{ app: 'games/a', rule: 'own-font', note: 'x', count: 3 }]);
  assert.equal(rows[0].total, 3);
  assert.equal(rows[0]['own-font'], 3);
});

// The game template (packages/game-kit/chrome.mjs and home.js): rules for the games in scripts/games-template.json.
test('template rules: the kit blocks pass, missing blocks, All games links, restyles and raw spacing are caught', async () => {
  const { header, footer } = await import('../packages/game-kit/chrome.mjs');
  const page = `<!-- gk-header {"name":"X"} -->${header({ name: 'X' })}<!-- /gk-header --><main></main><!-- gk-footer {} -->${footer()}<!-- /gk-footer -->`;
  assert.equal(C.templateShell('index.html', page), 0);
  assert.equal(C.ownHeader('index.html', page), 0);
  assert.equal(C.headerLinks('index.html', page), 0);
  assert.equal(C.ownHeaderLink('index.html', page), 0);
  assert.equal(C.allGamesLink('index.html', page), 0);
  assert.equal(C.templateShell('help.html', '<header class="f-header f-header--std"></header>'), 2);
  assert.equal(C.templateShell('js/app.js', ''), 0);
  assert.equal(C.templateShell('index.html', '<head><!-- gk-footer {} --></head><body><!-- gk-header {} --></body>'), 1, 'a footer block in <head> counts as missing');
  assert.equal(C.allGamesLink('js/app.js', '<a class="f-btn f-btn--secondary" href="/">All games</a>'), 1);
  assert.equal(C.allGamesLink('js/app.js', '// the old All games link is gone'), 0);
  assert.equal(C.templateRestyle('styles.css', '.f-home__hero{padding:0} .x{color:red} @media (min-width:60rem){.f-header .y{gap:0}}'), 2);
  assert.equal(C.templateRestyle('styles.css', '.cb-tile{fill:red}'), 0);
  assert.equal(C.rawSpacing('styles.css', '.a{padding:var(--f-s2) 0;margin:0 auto;gap:calc(var(--f-s5) + env(safe-area-inset-bottom))}'), 0);
  assert.equal(C.rawSpacing('styles.css', '.a{padding:12px}.b{margin-top:.5rem}.c{gap:1em}'), 3);
});

test('template rules apply only to the games listed in scripts/games-template.json', () => {
  const listed = new Set(C.templateGames());
  for (const v of C.checkAll()) if (C.TEMPLATE_RULES.includes(v.rule)) assert.ok(listed.has(v.app), `${v.app} ${v.rule}`);
  for (const app of listed) assert.match(app, /^games\//);
});

test('sameness rules cover games only: a site may ship its own fonts and root variables, but not load them from Google', () => {
  const dir = mkdtempSync(join(tmpdir(), 'scope-'));
  mkdirSync(join(dir, 'public'));
  writeFileSync(join(dir, 'public', 'a.css'), '@font-face{font-family:"X";src:url(/x.woff2)}\n:root{--mine:1px}\nh1{font-family:"X"}\n');
  const rules = (app) => C.scanApp(app, join(dir, 'public')).map((v) => v.rule).filter((r) => C.SAMENESS_RULES.includes(r));
  assert.deepEqual(rules('games/a'), ['own-font', 'forbidden-root-var']);
  assert.deepEqual(rules('sites/a'), []);
  writeFileSync(join(dir, 'public', 'index.html'), '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=X">');
  assert.deepEqual(rules('sites/a'), ['own-font']);
});
