// The flat Geist restyle (2026-12-03), moved onto the design standard (2026-12-10): the standard top bar, Credits-only
// footer, one font, the kit's three button looks, the five per-game variables, light and dark palettes, no textures,
// the kit copies, and text contrast in both palettes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const css = fs.readFileSync('public/styles.css', 'utf8');
const app = fs.readFileSync('public/js/app.js', 'utf8');
const html = fs.readFileSync('public/index.html', 'utf8');
const sw = fs.readFileSync('public/sw.js', 'utf8');
const shipped = ['public/styles.css', 'public/js/app.js', 'public/index.html', 'public/js/more-pill.js', 'public/js/table.js'].map((f) => [f, fs.readFileSync(f, 'utf8')]);

// The home screen's markup: the start screen function, from its header to the next top-level function.
const startScreen = app.slice(app.indexOf('function startScreen()'), app.indexOf('// Credits only'));

test('top bar: the standard bar (All games to the hub, the name, Help) sits first on every screen', () => {
  const bar = app.match(/const topBar = \(\) => `([^`]*)`/)[1];
  assert.match(bar, /^<header class="f-header f-header--std"><a class="f-header-home" href="\$\{HUB\}">All games<\/a><span class="f-header-title">Brass Wallet<\/span><a class="f-header-help" href="\/help" data-act="help">Help<\/a><\/header>$/);
  assert.match(app, /const HUB = 'https:\/\/gamenight\.hatethespurs\.com\/'/);
  assert.ok(app.includes('<div class="screen"${v && A.sheet ? \' inert\' : \'\'}>${topBar()}'), 'render puts the bar first in the screen');
  assert.ok(!/<nav class="top"|<header class="bar"/.test(app), 'no header of its own');
  assert.match(startScreen, /data-act="help">How to play<\/a>/, 'the home screen links How to play');
});

test('footer: Credits is the only thing in it, and it is a link-styled disclosure', () => {
  const foot = app.slice(app.indexOf('const creditsFooter'), app.indexOf('function joinScreen'));
  assert.match(foot, /<footer class="credits"><details><summary>Credits<\/summary>/);
  assert.ok(!/<a /.test(foot) && !/<ul/.test(foot) && !/<li/.test(foot), 'no list of games or links in the footer');
  assert.ok(!/gamesFooter|const GAMES/.test(app), 'the games list is gone');
  assert.match(css, /\.credits summary\{[^}]*color:var\(--acc-text\)[^}]*text-decoration:underline/, 'Credits reads as a link');
});

test('one font: Geist is the only typeface named in the shipped CSS, markup and script', () => {
  for (const [f, t] of shipped) {
    assert.doesNotMatch(t, /Bitter|Rubik|Limelight/, f + ' still names an old face');
  }
  const kit = fs.readFileSync('public/family.css', 'utf8');
  const faces = [...kit.matchAll(/@font-face\{font-family:"([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(faces)], ['Geist'], 'the only @font-face in the game is Geist (it comes from the kit)');
  assert.match(css, /--f-display-font:"Geist"/);
  assert.match(css, /--f-ui-font:"Geist"/);
  assert.match(html, /<link rel="preload" href="\/fonts\/geist-var\.woff2"/);
  assert.match(html, /<link rel="stylesheet" href="\/family\.css">\s*<link rel="stylesheet" href="\/styles\.css">/, 'the kit loads before the game');
  assert.match(sw, /'\/fonts\/geist-var\.woff2'/);
  assert.match(css, /button,input,select,textarea,summary\{font-family:inherit\}/, 'every control inherits the page font');
});

test('buttons: only the kit looks (f-btn primary, secondary, danger), sentence case', () => {
  const used = new Set();
  let n = 0;
  for (const [, t] of shipped) for (const m of t.matchAll(/class="f-btn([^"]*)"/g)) { n++; for (const c of m[1].trim().split(/\s+/).filter(Boolean)) used.add(c); }
  assert.ok(n >= 15, 'the screens use the kit buttons');
  assert.deepEqual([...used].filter((c) => !['f-btn--primary', 'f-btn--secondary', 'f-btn--danger'].includes(c)), [], 'a button class outside the three looks');
  for (const [f, t] of shipped) assert.doesNotMatch(t, /class="btn[ "]|\.btn[.{:\[ ]/, f + ' still has its own button class');
  assert.doesNotMatch(css, /\.f-btn--(primary|secondary|danger)\{/, 'the looks come from the kit, not this file');
  assert.ok(!/text-transform:\s*uppercase/.test(css.replace(/\.field input\{[^}]*\}/, '')), 'no all-caps labels');
});

test('no emoji or pill badges in the UI', () => {
  assert.match(css, /\.more-pill\{[^}]*border-radius:var\(--r-sm\)/, 'the Menu button is a rectangle, not a pill');
  assert.doesNotMatch(css, /border-radius:\s*(999px|var\(--f-r-pill\))/, 'no pill corners');
  assert.doesNotMatch(app, /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u, 'no emoji in the UI');
});

test('the five per-game variables are set on :root, in both palettes', () => {
  for (const name of ['--f-accent', '--f-on-accent', '--f-display-font', '--f-bg', '--f-ink']) {
    assert.match(css, new RegExp(`:root\\{[^}]*${name}:`), name + ' is set on :root');
  }
});

test('colour: paper by default, the brown and gold palette in dark mode, guarded like the other games', () => {
  assert.match(css, /@media \(prefers-color-scheme: dark\)\{\s*:root:not\(\[data-theme="light"\]\)\{/);
  assert.doesNotMatch(css, /:root\[data-theme="dark"\]/, 'nothing sets data-theme, so there is no forced dark block (as on Last Letter)');
  assert.match(html, /<meta name="color-scheme" content="light dark">/);
  assert.match(html, /<meta name="theme-color" content="#F6F1E7" media="\(prefers-color-scheme: light\)">/);
  assert.match(html, /<meta name="theme-color" content="#1C1A17" media="\(prefers-color-scheme: dark\)">/);
});

test('flat: no gradients, noise, rivets, ledger texture or radial coins in the shipped CSS and script', () => {
  for (const [f, t] of shipped) {
    assert.doesNotMatch(t, /(linear|radial)-gradient/, f + ' has a gradient');
    assert.doesNotMatch(t, /feTurbulence|\.grain|rivets|--noise/, f + ' has a texture');
  }
});

test('corners use the kit radius tokens, never raw pixel values for buttons and fields', () => {
  assert.match(css, /--r-btn:var\(--f-r-inset\)/);
  assert.match(css, /--r-sm:var\(--f-r-field\)/);
  assert.match(css, /--r-sheet:var\(--f-r-card\)/);
  assert.doesNotMatch(css, /border-radius:\s*(2|8|18)px/, 'raw radii are gone');
});

test('the kit copies match packages/game-kit (family.css and Geist)', () => {
  for (const [a, b] of [['public/family.css', '../../packages/game-kit/family.css'], ['public/fonts/geist-var.woff2', '../../packages/game-kit/fonts/geist-var.woff2']]) {
    assert.ok(fs.readFileSync(a).equals(fs.readFileSync(b)), a + ' has drifted from the kit');
  }
});

test('service worker precaches the kit stylesheet and the one font, and every precached file exists', () => {
  const list = [...sw.match(/const PRECACHE = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  assert.ok(list.includes('/family.css') && list.includes('/fonts/geist-var.woff2'));
  for (const url of list) {
    if (url === '/') continue;
    assert.ok(fs.existsSync('public' + url), url + ' is precached but missing');
  }
});

// ---- contrast: the text pairs in both palettes, computed from the oklch values in styles.css ----
function oklch(L, C, h) {
  const r = (h * Math.PI) / 180, a = C * Math.cos(r), b = C * Math.sin(r);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s].map((x) => Math.min(1, Math.max(0, x)));
}
const luminance = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const ratio = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
// Reads one palette block's variables (a name:value pair with an oklch value or a reference to another variable).
function palette(block) {
  const vars = {};
  for (const m of block.matchAll(/--([\w-]+):\s*(oklch\([^)]*\))/g)) vars[m[1]] = m[2];
  for (const m of block.matchAll(/--([\w-]+):\s*var\(--([\w-]+)\)/g)) if (!(m[1] in vars)) vars[m[1]] = `var:${m[2]}`;
  return vars;
}
const lightBlock = css.slice(css.indexOf(':root{'), css.indexOf('@media (prefers-color-scheme: dark)'));
const darkBlock = css.slice(css.indexOf('@media (prefers-color-scheme: dark)'), css.indexOf('/* the names the rest'));
const parseC = (s) => { const m = s.match(/oklch\(([\d.]+)%\s+([\d.]+)\s+([\d.]+)/); return oklch(Number(m[1]) / 100, Number(m[2]), Number(m[3])); };
function resolve(vars, name) { let v = vars[name]; if (v && v.startsWith('var:')) v = vars[v.slice(4)]; return v; }
for (const [label, block] of [['light', lightBlock], ['dark', darkBlock]]) {
  test(`contrast: every text pair is 4.5:1 or better in the ${label} palette`, () => {
    const v = palette(block);
    const bg = parseC(resolve(v, 'f-bg'));
    const pairs = [
      ['ink', resolve(v, 'f-ink')], ['tint', resolve(v, 'tint')], ['tint2', resolve(v, 'tint2')],
      ['acc-text', resolve(v, 'acc-text')], ['danger', resolve(v, 'f-danger')],
    ];
    for (const [name, value] of pairs) assert.ok(ratio(parseC(value), bg) >= 4.5, `${label} ${name} on the page is ${ratio(parseC(value), bg).toFixed(2)}`);
    const onAcc = ratio(parseC(resolve(v, 'f-on-accent')), parseC(resolve(v, 'f-accent')));
    assert.ok(onAcc >= 4.5, `${label} button text on the gold is ${onAcc.toFixed(2)}`);
    const onCopper = ratio(parseC(resolve(v, 'f-on-accent')), parseC(resolve(v, 'copper')));
    assert.ok(onCopper >= 4.5, `${label} coin text on the copper coin is ${onCopper.toFixed(2)}`);
    const onWell = ratio(parseC(resolve(v, 'tint2')), parseC(resolve(v, 'well')));
    assert.ok(onWell >= 4.5, `${label} placeholder text in fields is ${onWell.toFixed(2)}`);
  });
}

// Copy pass (2026-12-03, redone): short, plain, friendly wording. No lists of three, no colon intros, no slogans.
test('copy: the redone wording is shipped, and the earlier and first-draft phrases are gone', () => {
  const tbl = fs.readFileSync('public/js/table.js', 'utf8');
  const html2 = fs.readFileSync('public/index.html', 'utf8');
  const all = [app, tbl, html2];
  for (const s of ['Keeps the money straight for your Brass: Birmingham game. The board can stay on the table.', 'Everyone starts with', 'no income.', 'Pick up the saved table', 'The Host will start once everyone has a seat.', 'This table lives on this phone. No code needed.', 'Pick colours if you like.', 'No changes yet.', 'It goes back to the bank.', 'Can’t reach the server.', 'That name’s taken. Try another.', 'You can’t do that right now.', 'The last round pays no income.', 'Brass Wallet needs JavaScript. Turn it on and reload.', 'Ask the Host to check it.', 'Ties go to income first, then money.', 'The app doesn’t use Roxley’s art']) {
    assert.ok(all.some((t) => t.includes(s)), 'missing: ' + s);
  }
  for (const old of ['Money, loans, income and turn order for', 'Each player starts with', 'Resume the saved table', 'Someone already has that name', 'Not now.', 'Nothing yet.', 'Couldn’t reach the server', 'Actions done', 'Pick the colour of your player mat', 'It uses no Roxley art', 'Ties keep this round', 'Check the letters with the host', 'Turn it on, then reload', 'That name is taken', 'host starts the game once', 'There is no room code', 'Pick each player’s colour', 'Enter the cost in £', 'The money goes back to the bank', 'Use this when', 'cut off from this seat', 'Open seat, waiting for a player', 'highest income, then the most money', 'Numbers come from the Roxley rulebook']) {
    assert.ok(!all.some((t) => t.includes(old)), 'old copy still shipped: ' + old);
  }
});
