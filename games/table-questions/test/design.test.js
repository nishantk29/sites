// Enforces the hub look (AGENTS.md design rules) for this game: tokens, Rubik only, three button looks,
// no pills/gradients/blur, contrast in light and dark, motion, 44px taps, and a fresh offline cache.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

const read = (p) => readFileSync(p, 'utf8');
const css = read('public/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
const html = ['public/index.html', 'public/404.html'].map(read).join('\n');
const app = read('public/js/app.js');
const online = read('public/js/online.js');
const everyCss = `${css}\n${[...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n')}`;

function block(re) {
  const m = css.match(re);
  assert.ok(m, `missing block ${re}`);
  return m[1];
}
const vars = (body) => Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const light = vars(block(/^:root\{([^}]*)\}/m));
const dark = { ...light, ...vars(block(/prefers-color-scheme:dark\)\{\s*:root(?::not\(\[data-theme="light"\]\))?\{([^}]*)\}/)) };

const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

test(':root sets the five per-game variables, plus only the hub extras', () => {
  for (const k of ['--f-accent', '--f-on-accent', '--f-display-font', '--f-bg', '--f-ink']) assert.ok(light[k], k);
  const allowed = new Set(['--f-accent', '--f-on-accent', '--f-display-font', '--f-bg', '--f-ink', '--f-line', '--muted', '--paper-2', '--wash', '--f-danger']);
  for (const k of Object.keys(light)) assert.ok(allowed.has(k), `unexpected ${k}`);
  assert.equal(light['--f-line'], light['--f-ink'], 'outline colour is the ink');
  assert.match(light['--f-display-font'], /^"Patrick Hand","Title stand-in","Rubik"/);
  assert.equal(light['--f-bg'], '#EFE9F9');
  assert.equal(dark['--f-bg'], '#140B20');
});

test('Rubik and the game title face: no other face named, controls inherit the font', () => {
  assert.deepEqual([...everyCss.matchAll(/@font-face\{font-family:"([^"]+)"/g)].map((m) => m[1]).filter((f) => !/^(Rubik|Text stand-in|Instrument Serif)$/.test(f)), ['Patrick Hand', 'Title stand-in']);
  assert.doesNotMatch((css + app).replace(/@font-face\{[^}]*\}|"Patrick Hand",/g, ''), /Geist|Cinzel|Limelight|Alegreya|Arial|Helvetica|Georgia|monospace|@font-face/i);
  assert.doesNotMatch(read('public/sw.js'), /geist/i);
  assert.match(css, /button,input,select,textarea,fieldset,summary\{font-family:inherit\}/);
  assert.match(css, /\.field-input\{[^}]*var\(--f-ui-font\)/);
  assert.match(css, /html\{[^}]*font-synthesis:none/);
});

test('UI strings use plain ASCII (every glyph exists in Rubik) and no emoji', () => {
  const ui = `${html}\n${app}\n${online}`;
  const odd = [...ui].filter((ch) => ch.charCodeAt(0) > 126 && ch !== '’');
  assert.deepEqual(odd, []);
});

test('buttons: three looks, 3px ink outline, 4px corners, no pills, sentence case', () => {
  assert.match(css, /\.f-btn\{[^}]*border-width:3px;[^}]*border-radius:var\(--f-r-inset\)/);
  assert.match(css, /\.f-btn--danger\{[^}]*border-color:var\(--f-danger\)/);
  const classes = new Set([...app.matchAll(/class: '([^']*f-btn[^']*)'/g)].flatMap((m) => m[1].split(' ')).filter((c) => c.startsWith('f-btn')));
  assert.deepEqual([...classes].sort(), ['f-btn', 'f-btn--danger', 'f-btn--primary', 'f-btn--secondary']);
  assert.doesNotMatch(everyCss, /999px|--f-r-pill|border-radius:\s*50%|border-radius:\s*(?!var\(--f-r-inset\))[^;}]*/, 'only the 4px inset radius');
  assert.doesNotMatch(everyCss, /text-transform:\s*(uppercase|capitalize)/);
  for (const m of app.matchAll(/'(Start|Saved|Keep|Kept|Pass|Remove|Next question|Pick someone|Change level|Back to cards|Back to questions|Back to start|Saved questions|How to play)'/g)) assert.doesNotMatch(m[1], /^[A-Z ]+$/);
});

test('one primary button per screen', () => {
  // The start screen's primary action is the kit's home template (homeHtml), Resume or Start game.
  const body = app.slice(app.indexOf('function startScreen'));
  assert.match(body.slice(0, body.indexOf('\nfunction ', 5)), /primary: resumeAction\(saved\)/);
  for (const fn of ['playScreen', 'savedScreen', 'howScreen']) {
    const start = body.indexOf(`function ${fn}`);
    const end = body.indexOf('\nfunction ', start + 5);
    const src = body.slice(start, end < 0 ? undefined : end);
    assert.equal((src.match(/f-btn--primary/g) || []).length, 1, fn);
  }
});

test('no gradients, no blur, shadows are hard ink offsets', () => {
  assert.doesNotMatch(everyCss, /gradient|backdrop-filter|filter:\s*blur|text-shadow/);
  const shadows = [...everyCss.matchAll(/box-shadow:([^;}]+)/g)].map((m) => m[1].trim());
  assert.ok(shadows.length >= 1);
  for (const s of shadows) assert.match(s, /^(\d+px \d+px 0 var\(--f-ink\)|none)$/, s);
  // The 404 and help pages take their card shadow from the kit, which is the same hard ink offset.
  assert.match(read('public/family.css'), /--f-shadow:var\(--f-shadow-x\) var\(--f-shadow-x\) 0 var\(--f-ink\)/);
  assert.match(css, /\.hero,\.qcard,\.saved-item\{border:0;border-radius:var\(--f-r-inset\);box-shadow:none\}/);
});

test('text contrast is at least 4.5:1 in light and dark; outlines 3:1', () => {
  for (const [name, t] of [['light', light], ['dark', dark]]) {
    const pairs = [
      ['ink on paper', t['--f-ink'], t['--f-bg']],
      ['muted on paper', t['--muted'], t['--f-bg']],
      ['muted on paper-2', t['--muted'], t['--paper-2']],
      ['ink on paper-2', t['--f-ink'], t['--paper-2']],
      ['on-accent on accent (primary button, hero, question card)', t['--f-on-accent'], t['--f-accent']],
      ['danger on paper', t['--f-danger'], t['--f-bg']],
      ['danger on paper-2', t['--f-danger'], t['--paper-2']],
      ['chosen option: paper on ink', t['--f-bg'], t['--f-ink']],
    ];
    for (const [label, a, b] of pairs) assert.ok(ratio(a, b) >= 4.5, `${name} ${label}: ${ratio(a, b).toFixed(2)}`);
    assert.ok(ratio(t['--f-ink'], t['--f-bg']) >= 3, `${name} outline`);
    assert.ok(ratio(t['--f-danger'], t['--f-bg']) >= 3, `${name} danger outline`);
  }
});

test('48px taps, 52px primary, visible focus ring', () => {
  const kit = read('public/family.css');
  assert.match(kit, /--f-btn-h:52px/);
  assert.match(kit, /--f-btn-h-sm:48px/);
  assert.match(css, /\.f-btn:focus-visible\{outline:3px solid var\(--f-ink\);outline-offset:3px\}/);
  assert.match(css, /\.field-input:focus-visible\{outline:3px solid var\(--f-ink\)/);
  assert.match(css, /\.opt:has\(input:focus-visible\)\{outline:3px solid var\(--f-ink\)/);
  assert.match(css, /\.field-input\{[^}]*min-height:var\(--f-btn-h\)/);
});

test('motion is short, uses the kit ease, and turns off under reduced motion; nothing loops', () => {
  assert.doesNotMatch(css, /infinite/);
  assert.match(css, /animation:card-in var\(--f-dur-fast\) var\(--f-ease\)/);
  assert.match(css, /prefers-reduced-motion:reduce\)\{[^}]*\.question\.enter\{animation:none\}/);
  for (const m of everyCss.matchAll(/(\d+)ms/g)) assert.ok(+m[1] <= 400);
});

test('404 uses the standard shell: the game tokens, the top bar, the shared not-found block and one primary button', () => {
  const page = read('public/404.html');
  // The paper, dark palette and hard shadow come from styles.css and the kit, not from tokens repeated in the page.
  assert.match(page, /href="\/family\.css"/);
  assert.match(page, /href="\/styles\.css"/);
  assert.doesNotMatch(page, /<style>|:root/);
  assert.match(page, /<body class="f-std">/);
  assert.match(page, /class="f-header f-header--game"/); // the kit top bar (games template, 2026-12-10)
  // The shared 404 (sync-kit fills this block): a text page with one primary button and a Game Night link.
  assert.match(page, /<!-- gk-notfound \{"name":"Table Questions"\} -->/);
  assert.match(page, /class="f-textpage f-notfound"/);
  assert.equal((page.match(/f-btn--primary/g) || []).length, 1);
  assert.match(page, /f-btn--secondary/);
});

test('theme-color and manifest use the paper colours', () => {
  assert.match(read('public/index.html'), /theme-color" content="#2E194D"/);
  assert.match(read('public/manifest.webmanifest'), /"background_color": "#EFE9F9"/);
});

test('sw.js keeps the build-time placeholder (stamped on deploy) and names the Rubik font', () => {
  const sw = read('public/sw.js');
  assert.match(sw, /^const VERSION = 'dev';$/m);
  assert.match(sw, /'\/fonts\/rubik-var\.woff2'/);
  assert.ok(readdirSync('public/fonts').includes('rubik-var.woff2'));
});

test('each level has its own card colour with readable ink, and its own picture', () => {
  const art = read('public/js/art.js');
  for (const level of ['warmup', 'stories', 'deeper', 'silly']) {
    const m = css.match(new RegExp(`\\.qcard\\[data-level="${level}"\\]\\{background:(#[0-9A-F]{6})\\}`));
    assert.ok(m, level);
    assert.ok(ratio(light['--f-on-accent'], m[1]) >= 4.5, level);
    assert.match(art, new RegExp(`\\b${level}: `));
  }
});
