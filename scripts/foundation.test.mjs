// The shared foundation (packages/foundation; docs/design-standard.md, "Shared foundation"; Nishant, 2026-12-10).
// One token set and one set of shared components for every game and site, the rules that hold pages to them, and the
// pending list of pages not yet migrated. No browser, no network.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { TYPE, TYPE_SCALE, SPACE, CONTROL_H, BORDER, RADIUS, SHADOW_X, GROUND, GROUND_INK, tokenBlock, readBlock } from '../packages/foundation/tokens.mjs';
import { componentBlock, readComponents, SITES } from '../packages/foundation/components.mjs';
import { plan, ROOT } from './sync-foundation.mjs';
import { judgeSize, shorthandSize, fontSizes, controls, isDropShadow, isSharedChrome, chromeMarkup, playHelpers, homeForm,
  checkFoundation, foundationApps, comparePending, homeContent } from './foundation-check.mjs';
import * as games from '../packages/game-kit/chrome.mjs';
import * as sites from '../packages/nk-design-system/chrome/chrome.mjs';

const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');
const KIT = read('packages/game-kit/family.css');
const TOKENS = read('packages/nk-design-system/css/tokens.css');
const CHROME = read('packages/nk-design-system/css/chrome.css');

test('one token set: the same numbers in the games (f-) and the sites (nk-), from one source', () => {
  assert.deepEqual(TYPE_SCALE, [15, 17, 20, 22, 28, 40, 44, 64]);
  assert.deepEqual([CONTROL_H, BORDER, RADIUS, SHADOW_X, GROUND, GROUND_INK], [52, 2, 4, 5, '#F4EFE6', '#1B1A17']);
  assert.equal(readBlock(KIT), tokenBlock('f-', '--f-ink'));
  assert.equal(readBlock(TOKENS), tokenBlock('nk-', '--ink'));
  assert.equal(readComponents(KIT), componentBlock('f-'));
  assert.equal(readComponents(CHROME), componentBlock('nk-'));
  assert.deepEqual(plan().map((p) => p.rel), [], 'run npm run sync-foundation');
  // the two blocks differ only in the prefix and the family's ink
  assert.equal(tokenBlock('f-', '--ink').replace(/--f-/g, '--x-'), tokenBlock('nk-', '--ink').replace(/--nk-/g, '--x-'));
});

test('the older token names point at the shared values', () => {
  // games: literal values the games' own tests read, equal to the foundation's
  for (const [name, want] of [['border', `${BORDER}px`], ['btn-h', `${CONTROL_H}px`], ['r-inset', `${RADIUS}px`], ['shadow-x', `${SHADOW_X}px`]]) {
    assert.equal(KIT.match(new RegExp(`--f-${name}:([^;]+);`))[1].trim(), want, name);
  }
  for (const [k, px] of Object.entries(SPACE)) assert.equal(Number(KIT.match(new RegExp(`--f-${k}:(\\d+)px`))[1]), px, k);
  const kitFs = { xs: 'small', sm: 'small', md: 'body', lg: 'h3', xl: 'h2', '2xl': 'h1', '3xl': 'display' };
  for (const [old, step] of Object.entries(kitFs)) assert.match(KIT, new RegExp(`--f-fs-${old}:var\\(--f-fs-${step}\\);`), old);
  // sites
  // every site stands on the games' warm paper (owner ask 2026-12-16): the ground, a lighter surface and a darker wash, all warm
  assert.match(TOKENS, new RegExp(`--bg: ${GROUND.toLowerCase()};`));
  for (const name of ['bg', 'bg-alt', 'surface', 'rule', 'fill']) {
    const [r, , b] = TOKENS.match(new RegExp(`--${name}: #([0-9a-f]{6});`))[1].match(/../g).map((h) => parseInt(h, 16));
    assert.ok(r > b, `--${name} is a warm paper neutral (red above blue), not a cool grey`);
  }
  assert.match(TOKENS, /--bar-h: 58px;/);
  assert.match(KIT, /--f-bar-h:58px;/);
  assert.match(TOKENS, new RegExp(`--ink: ${GROUND_INK.toLowerCase()};`));
  const siteFs = { display: 'display', title1: 'h1', title2: 'h2', title3: 'h3', lead: 'lead', body: 'body', callout: 'body', sub: 'small', foot: 'small' };
  for (const [old, step] of Object.entries(siteFs)) assert.match(TOKENS, new RegExp(`--fs-${old}: var\\(--nk-fs-${step}\\);`), old);
  for (const [k] of Object.entries(SPACE)) assert.match(TOKENS, new RegExp(`--${k}: var\\(--nk-space-${k}\\)`), k);
  assert.match(TOKENS, /--line: var\(--nk-border-w\);/);
  assert.match(TOKENS, /--shadow: var\(--nk-card-shadow\);/);
  assert.match(TOKENS, /--control-h: var\(--nk-control-h\);/);
  assert.match(TOKENS, /--r-panel: var\(--nk-radius\);/);
  assert.match(TOKENS, /--w-medium: var\(--nk-w-bold\);/);
  assert.equal(TYPE.display, 64);
  assert.equal(TYPE['display-phone'], 44);
});

// The kit's own CSS is held to the rules with no allowance. Two older site components stay until Policy Receipts moves
// off them (the search row with the button inside, and the score ring), and are named here so nothing else slips in.
const LEGACY = /^\.nk-field-row\b|^\.nk-ring__value b$/;
test('the kit and design system pass their own rules', () => {
  const files = ['packages/game-kit/family.css', 'packages/game-kit/signature.css', 'packages/rooms/public/rooms/rooms.css',
    ...['tokens', 'base', 'chrome', 'standard', 'components', 'palettes'].map((f) => `packages/nk-design-system/css/${f}.css`)];
  for (const f of files) {
    const css = read(f).replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)) {
      const sel = m[1].trim();
      if (LEGACY.test(sel)) continue;
      const found = { ...fontSizes('a.css', m[0]), ...controls('a.css', m[0]) };
      for (const [rule, n] of Object.entries(found)) assert.equal(n, 0, `${f} ${sel}: ${rule}`);
    }
  }
});

test('type rules: sizes on the scale pass, others and anything under 15px fail', () => {
  for (const ok of ['15px', '17px', '1.25rem', '4rem', 'var(--f-fs-md)', 'var(--fs-title1)', 'var(--nk-fs-h2)', 'inherit', '1em']) assert.equal(judgeSize(ok).ok, true, ok);
  for (const bad of ['16px', '13px', '1.1875rem', 'clamp(1rem,2vw,3rem)', 'var(--clock)', '.8em', '120%']) assert.equal(judgeSize(bad).ok, false, bad);
  assert.equal(judgeSize('13px').small, true);
  assert.equal(judgeSize('clamp(.8125rem, 1vw, 1rem)').small, true);
  assert.equal(shorthandSize('700 var(--f-fs-md)/1.2 var(--f-ui-font)'), 'var(--f-fs-md)');
  assert.equal(shorthandSize('var(--w-heavy) var(--fs-title3)/var(--lh-title3) var(--font-display)'), 'var(--fs-title3)');
  assert.equal(shorthandSize('900 2.6rem/1 var(--f-display-font)'), '2.6rem');
  assert.deepEqual(fontSizes('a.css', '.a{font-size:13px}.b{font:700 18px/1.2 Geist}.c{font-size:var(--f-fs-sm)}'), { 'type-scale': 2, 'small-text': 1 });
});

test('control rules: inputs, selects, search fields and buttons are 52px with no drop shadow', () => {
  assert.deepEqual(controls('a.css', '.f-btn{min-height:var(--f-btn-h);box-shadow:none}.x-input{height:52px;box-shadow:0 0 0 3px red}'), { 'control-height': 0, 'control-shadow': 0 });
  assert.deepEqual(controls('a.css', '.go-btn{min-height:44px;box-shadow:4px 4px 0 #000}.search input{height:56px}button{box-shadow:var(--shadow)}'), { 'control-height': 2, 'control-shadow': 2 });
  // square icon buttons may stay 44px; toggles, labels and the top bar are not text controls
  assert.deepEqual(controls('a.css', '.icon-btn{width:44px;height:44px}.f-toggle input{height:1.875rem}.field-label{min-height:20px}.f-header button{min-height:44px}'), { 'control-height': 0, 'control-shadow': 0 });
  assert.equal(isDropShadow('inset 0 -3px 0 red'), false);
  assert.equal(isDropShadow('0 0 0 3px color-mix(in srgb, red 18%, transparent)'), false);
  assert.equal(isDropShadow('var(--f-shadow)'), true);
});

test('chrome rule: only the shared top bar and footer, byte for byte', () => {
  const gh = games.header({ name: 'Two Truths' }), gf = games.footer();
  const sh = sites.header({ name: 'Reelmap', help: { href: '/about', label: 'How it works and FAQ' }, current: '/about' });
  const sf = sites.footer({ credits: 'reelmap', note: 'Data from <a href="https://www.themoviedb.org">TMDB</a>.' });
  for (const el of [gh, gf, sh, sf, games.header({ name: 'Hub', family: false }), sites.header({ name: 'Hub', help: { href: '/help/' }, family: 'none' }), games.footer({ note: 'Icons by Lucide.' })]) {
    assert.equal(isSharedChrome(el), true, el.slice(0, 80));
  }
  // the settings link in place of the button is accepted for Reelmap and Power by name, and for no other app
  const withSettings = sites.header({ name: 'Reelmap', help: { href: '/about', label: 'How it works and FAQ' }, settings: { href: '/settings', label: 'Settings' } });
  assert.equal(isSharedChrome(withSettings, 'sites/reelmap'), true);
  assert.equal(isSharedChrome(withSettings, 'sites/power'), true);
  assert.equal(isSharedChrome(withSettings, 'sites/nyc-trains'), false);
  assert.equal(isSharedChrome(withSettings), false);
  assert.equal(chromeMarkup('index.html', `<body>${withSettings}</body>`, 'sites/reelmap'), 0);
  assert.equal(chromeMarkup('index.html', `<body>${withSettings}</body>`, 'sites/power'), 0);
  assert.equal(chromeMarkup('index.html', `<body>${withSettings}</body>`, 'sites/nyc-trains'), 1);
  assert.equal(isSharedChrome(gh.replace('Game Night</span>', 'All games</span>')), false);
  assert.equal(isSharedChrome('<header class="bar"><a href="/">All games</a></header>'), false);
  assert.equal(chromeMarkup('index.html', `<body>${gh}<main></main>${gf}</body>`), 0);
  assert.equal(chromeMarkup('index.html', '<body><header class="f-header f-header--std"><a class="f-header-home" href="/">All games</a></header></body>'), 1);
  assert.equal(chromeMarkup('js/app.js', 'el.innerHTML = `<footer class="f-footer">Credits</footer>`'), 1);
});

test('play rules: a game imports the kit play helpers and calls each one', () => {
  const app = { rel: 'js/app.js', text: "import { savedGame, backStack, guardLeave, mountMenu } from './play.js';\nsavedGame({ key: 'x' }); backStack({}); guardLeave({}); mountMenu({});" };
  assert.deepEqual(playHelpers([app]), { 'host-menu': 0, 'save-resume': 0, 'back-stack': 0, 'leave-guard': 0 });
  assert.deepEqual(playHelpers([{ rel: 'js/app.js', text: 'localStorage.setItem("x", 1)' }]), { 'host-menu': 1, 'save-resume': 1, 'back-stack': 1, 'leave-guard': 1 });
});

test('home rule: no settings form on a game home (a setup slot or form controls in index.html)', () => {
  const ok = { rel: 'js/app.js', text: "homeHtml({ title: 'A', primary: { label: 'Start game' }, secondary: [{ label: 'x' }] })" };
  assert.equal(homeForm([ok], '<body><noscript><input></noscript></body>'), 0);
  assert.equal(homeForm([{ rel: 'js/app.js', text: "homeHtml({ title: 'A', setup: '<div></div>', primary: {} })" }]), 1);
  assert.equal(homeForm([{ rel: 'js/app.js', text: "homeHtml({ title: 'A', setup: join, primary: {} })" }]), 1);
  assert.equal(homeForm([ok], '<body><select></select></body>'), 1);
  assert.equal(homeForm([{ rel: 'js/home.js', text: "export function homeHtml({ setup = '' })" }]), 0);
});

test('every game and site in the template lists has no foundation violation beyond its pending list, and fixed ones are removed', () => {
  const { pending } = foundationApps();
  assert.deepEqual(comparePending(checkFoundation(), pending), []);
});

test('the top bar reads the same on games and sites: house icon and a visible family label, text 17/700', () => {
  const g = games.header({ name: 'X' }), s = sites.header({ name: 'X', help: { href: '/help' } });
  const icon = (h) => h.match(/<svg class="[\w-]*family-link__icon"[^>]*>([\s\S]*?)<\/svg>/)[1];
  assert.equal(icon(g), icon(s), 'one icon, one style');
  assert.match(g, /<span class="f-family-link__label">Game Night<\/span>/);
  assert.match(s, /<span class="nk-family-link__label">All sites<\/span>/);
  assert.doesNotMatch(g + s, /aria-label="(Game Night|All sites|Hate the Spurs sites)"/, 'the visible label is the accessible name');
  for (const css of [KIT, CHROME]) assert.match(css, /@media \(max-width:359\.98px\)\{\.(f|nk)-family-link__label\{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect\(0 0 0 0\)/);
  assert.match(KIT, /\.f-header--game \.f-header-title\{min-width:0;font:700 var\(--f-fs-body\)\/1\.15/);
  assert.match(CHROME, /\.nk-top__brand \{[^}]*font-size: var\(--nk-fs-body\); font-weight: var\(--nk-w-bold\)/);
});

test('the footer is one compact row on both families: no vertical padding (the two 44px links are the height), Credits and Made by, an optional 15px note', () => {
  assert.match(KIT, /\.f-footer--game\{display:block;padding:0 env\(safe-area-inset-right\) env\(safe-area-inset-bottom\)/);
  assert.match(CHROME, /\.nk-foot \{ border-top: var\(--line\) solid var\(--ink\); padding: 0 0 env\(safe-area-inset-bottom\)/);
  assert.match(KIT, /\.f-footer-note\{flex:1 0 100%;margin:0;font-size:var\(--f-fs-small\)/);
  assert.match(CHROME, /\.nk-foot__note \{ flex: 1 0 100%; margin: 0; font-size: var\(--nk-fs-small\)/);
  assert.match(KIT, /\.f-footer-made\{font-size:var\(--f-fs-h3\)/);
  assert.match(CHROME, /font-family: "Instrument Serif", Georgia, serif; font-weight: 400; font-size: var\(--nk-fs-h3\)/);
});

test('search field: the icon sits inside with real left padding and the button outside, both 52px', () => {
  const html = games.search({ id: 'q', label: 'Search games', button: 'Search' });
  assert.match(html, /<div class="f-search__field"><svg class="f-search__icon"[\s\S]*<\/svg><input class="f-search__input" type="search" id="q"/);
  assert.match(html, /<\/div><button class="f-btn f-btn--primary f-search__btn" type="submit">Search<\/button>/, 'the button is outside the field');
  for (const [p, s4] of [['f-', 'var(--f-s4)'], ['nk-', 'var(--s4)']]) {
    const css = p === 'f-' ? KIT : CHROME;
    // icon: 20px wide at 16px from the edge, so it ends at 36px; text starts at 3 x 16 = 48px
    assert.ok(css.includes(`.${p}search__icon{position:absolute;left:${s4};top:50%;width:20px;`), p);
    assert.ok(css.includes(`padding:0 ${s4} 0 calc(${s4} * 3)`), p);
    assert.match(css, new RegExp(`\\.${p}search__btn\\{flex:none;height:var\\(--[\\w-]+\\);min-height:var\\(--[\\w-]+\\);box-shadow:none\\}`));
  }
  assert.throws(() => sites.search({ label: 'x' }), /id/);
});

test('text pages group each heading with its text, with a section gap between groups', () => {
  for (const [p, css, sec, s3, s5] of [['f-', KIT, 'var(--f-section-gap)', 'var(--f-s3)', 'var(--f-s5)'], ['nk-', CHROME, 'var(--section-gap)', 'var(--s3)', 'var(--s5)']]) {
    assert.ok(css.includes(`.${p}textpage > * + *{margin-top:${sec}}`), p);
    assert.ok(css.includes(`.${p}textpage > h1 + *{margin-top:${s5}}`), p);
    assert.ok(css.includes(`.${p}textpage__section{display:grid;gap:${s3};`), p);
  }
  const credits = games.creditsPage({ name: 'Two Truths', entry: { inspiredBy: [{ name: 'Two truths and a lie' }], reusedCode: [] } });
  assert.match(credits, /<main id="main" class="f-textpage">\s*<h1>Credits<\/h1>\s*<section class="f-textpage__section"><h2>Inspired by<\/h2><ul>/);
});

test('one 404 for every app: page not found, one line, one primary button home, and the family', () => {
  const g = games.notFound({ name: 'Two Truths' });
  assert.match(g, /<h1>Page not found<\/h1><p class="f-textpage__lede">[^<]+<\/p>/);
  assert.equal((g.match(/f-btn--primary/g) || []).length, 1);
  assert.match(g, /href="\/">Back to Two Truths<\/a><a class="f-btn f-btn--secondary" href="https:\/\/gamenight\.hatethespurs\.com\/">/);
  const s = sites.notFound({ name: 'Reelmap' });
  for (const site of SITES) assert.ok(s.includes(`<a href="${site.url}">${site.name}</a>`), site.name);
  assert.ok(SITES.some((x) => x.name === 'Manuals'));
  assert.equal(sites.fill('<!-- nk-notfound {"name":"Reelmap"} --><!-- /nk-notfound -->'), `<!-- nk-notfound {"name":"Reelmap"} -->${s}<!-- /nk-notfound -->`);
  assert.equal(games.fill('<!-- gk-notfound {"name":"Two Truths"} --><!-- /gk-notfound -->'), `<!-- gk-notfound {"name":"Two Truths"} -->${g}<!-- /gk-notfound -->`);
});

test('a game home has no rules block and no settings form (mafia, quest, gilded)', () => {
  const home = (body) => [{ rel: 'js/app.js', text: `\nfunction home() {\n${body}\n}\n` }];
  assert.equal(homeContent(home('return `<ol class="f-rules"><li>Step</li></ol>`;')), 1);
  assert.equal(homeContent(home('return `<select data-i="mode"></select>`;')), 1);
  assert.equal(homeContent(home('return `<ol class="hq-list"></ol><a href="#/rules">How to play</a>`;')), 0);
  assert.deepEqual(checkFoundation().filter((v) => v.rule === 'home-content'), []);
});

test('the ground and its ink flip in dark, for the system setting and the by-hand switch, in both families', async () => {
  const { tokenBlock, GROUND_DARK, GROUND_INK_DARK } = await import('../packages/foundation/tokens.mjs');
  for (const prefix of ['f-', 'nk-']) {
    const css = tokenBlock(prefix, '--ink');
    assert.match(css, new RegExp(`@media \\(prefers-color-scheme: dark\\) \\{ :root:not\\(\\[data-theme="light"\\]\\) \\{ --${prefix}ground: ${GROUND_DARK}; --${prefix}ground-ink: ${GROUND_INK_DARK};`));
    assert.match(css, new RegExp(`:root\\[data-theme="dark"\\] \\{ --${prefix}ground: ${GROUND_DARK};`));
  }
});
