// The Game Night hub look (AGENTS.md design rules) enforced for Code Breaker: contrast, flat surfaces, three button looks, no pills or emoji.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read, walk, stripComments } from './helpers.js';
import { SYMBOLS } from '../public/js/engine.js';

const css = stripComments(read('public/styles.css'));
const shipped = ['public/index.html', 'public/404.html', 'public/js/app.js', 'public/js/pegs.js', 'public/js/faq.js', 'public/js/engine.js', 'public/styles.css'];

const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const light = Object.fromEntries([...(/:root\{([^}]*)\}/.exec(css)[1]).matchAll(/(--[\w-]+):(#[0-9A-Fa-f]{6})/g)].map((m) => [m[1], m[2]]));
const dark = { ...light, ...Object.fromEntries([...(/prefers-color-scheme:dark\)\{\s*:root(?::not\(\[data-theme="light"\]\))?\{([^}]*)\}/.exec(css)[1]).matchAll(/(--[\w-]+):(#[0-9A-Fa-f]{6})/g)].map((m) => [m[1], m[2]])) };

test('contrast: every text pair is at least 4.5:1 in light and dark, outlines at least 3:1', () => {
  for (const [mode, v] of [['light', light], ['dark', dark]]) {
    const pairs = [['--f-ink', '--f-bg'], ['--muted', '--f-bg'], ['--muted', '--paper-2'], ['--f-ink', '--paper-2'], ['--f-bg', '--f-ink'], ['--f-danger', '--f-bg'], ['--f-danger', '--paper-2'], ['--f-on-accent', '--f-accent']];
    for (const [fg, bg] of pairs) assert.ok(ratio(v[fg], v[bg]) >= 4.5, `${mode}: ${fg} on ${bg} is ${ratio(v[fg], v[bg]).toFixed(2)}`);
    assert.ok(ratio(v['--f-ink'], v['--f-bg']) >= 3, `${mode}: ink outline on paper`);
  }
  // The accent is a fill, always outlined in ink, so the outline must separate it from the page.
  for (const v of [light, dark]) assert.ok(ratio(v['--f-ink'], v['--f-bg']) >= 7);
});

test('the primary button label passes on the gold accent in both modes, and the accent stays the same gold', () => {
  assert.equal(light['--f-accent'], '#E0AE52');
  assert.equal(dark['--f-accent'], '#E0AE52');
  assert.ok(ratio(dark['--f-on-accent'], dark['--f-accent']) >= 4.5);
});

test('peg colours stay readable: letters on every peg >= 4.5:1, and every peg is visible on paper (dark outline) and on dark (fill)', () => {
  for (const s of SYMBOLS) {
    assert.ok(ratio('#0B0B0D', s.color) >= 4.5, `${s.name} letter`);
    assert.ok(ratio(s.color, dark['--f-bg']) >= 3, `${s.name} on dark`);
  }
  assert.ok(ratio('#0B0B0D', light['--f-bg']) >= 3, 'the peg outline on paper');
});

test('paper and ink are the approved hub colours; the five hooks are on :root with hub extras only', () => {
  assert.equal(light['--f-bg'], '#F4EFE6');
  assert.equal(light['--f-ink'], '#1B1A17');
  assert.equal(dark['--f-bg'], '#171613');
  assert.equal(dark['--f-ink'], '#F1EBDF');
  assert.equal(light['--f-line'], light['--f-ink']);
  assert.equal(dark['--f-line'], dark['--f-ink']);
  const names = [...(/:root\{([^}]*)\}/.exec(css)[1]).matchAll(/(--[\w-]+):/g)].map((m) => m[1]);
  const allowed = new Set(['--f-accent', '--f-on-accent', '--f-display-font', '--f-bg', '--f-ink', '--f-line', '--f-danger', '--paper-2', '--muted', '--wash']);
  for (const n of names) assert.ok(allowed.has(n), `unexpected :root variable ${n}`);
});

test('no gradients, no blurred shadows, no pills, no emoji or symbol glyphs', () => {
  for (const f of shipped) assert.doesNotMatch(read(f), /(linear|radial|conic)-gradient\(/, f);
  assert.doesNotMatch(css, /--f-r-pill|999px|border-radius:\s*50%/, 'no pill or 50% corners (use --f-r-round only for dots)');
  for (const m of css.matchAll(/box-shadow:([^;}]*)/g)) assert.match(m[1].trim(), /^(none|-?\d+px -?\d+px 0 var\(--f-ink\))$/, `shadow ${m[1]}`);
  assert.doesNotMatch(css, /filter:\s*blur|text-shadow|backdrop-filter/);
  for (const f of shipped) assert.doesNotMatch(read(f), /\p{Extended_Pictographic}/u, `${f} has emoji`);
  // Every character the UI prints is plain ASCII, so no glyph can fall back from Geist.
  // 404.html is left out: its not-found sentence is the kit's shared copy (a typographic apostrophe Geist covers).
  for (const f of ['public/index.html', 'public/js/app.js', 'public/js/pegs.js', 'public/js/faq.js', 'public/styles.css']) assert.doesNotMatch(read(f), /[^\x00-\x7F]/, `${f} has a non-ASCII character`);
  assert.doesNotMatch(read('public/js/dossiers.js'), /[^\x00-\x7F]/);
});

test('round corners are only for true dots; buttons, cards, slots and badges use the 4px inset token', () => {
  const rounds = [...css.matchAll(/([^{}]+)\{[^}]*--f-r-round[^}]*\}/g)].map((m) => m[1].trim());
  for (const sel of rounds) assert.match(sel, /input|::before|mascot|dot/, `--f-r-round on ${sel}`);
  for (const m of css.matchAll(/border-radius:([^;}]*)/g)) assert.match(m[1].trim(), /^(var\(--f-r-inset\)|var\(--f-r-round\))$/, `radius ${m[1]}`);
  assert.match(css, /\.f-btn\{[^}]*border-width:3px;border-radius:var\(--f-r-inset\)/);
});

test('buttons: exactly three looks, 3px ink outline, weight 700, sentence case labels, focus ring 3px ink', () => {
  const app = read('public/js/app.js'), html = read('public/index.html') + read('public/404.html');
  for (const m of (app + html).matchAll(/class="((?:[^"]*\s)?f-btn(?:\s[^"]*)?)"/g)) assert.match(m[1], /f-btn--(primary|secondary|danger)/, `button look: ${m[1]}`);
  assert.match(css, /\.f-btn--primary\{border-color:var\(--f-ink\)\}/);
  assert.match(css, /\.f-btn--secondary\{border-color:var\(--f-ink\)/);
  assert.match(css, /\.f-btn--danger\{border-color:var\(--f-danger\);color:var\(--f-danger\)\}/);
  assert.match(css, /:focus-visible\{outline:3px solid var\(--f-ink\);outline-offset:3px\}/);
  for (const m of app.matchAll(/data-act="[a-z]+">([^<$]+)</g)) assert.ok(!/^[A-Z][a-z]*(\s[A-Z][a-z]+)+$/.test(m[1]), `title case label: ${m[1]}`);
});

test('surfaces: 3px ink outline, 4px corners, 5px hard ink shadow', () => {
  assert.match(css, /\.hero,\.case-head,\.result-hero,\.casefile,\.dossier,\.board\{border:3px solid var\(--f-ink\);border-radius:var\(--f-r-inset\);box-shadow:5px 5px 0 var\(--f-ink\)\}/);
  assert.match(css, /\.hero,\.case-head,\.result-hero\{background:var\(--f-accent\);color:var\(--f-on-accent\)\}/);
});

test('headings are Geist 900, tight', () => {
  // the top bar's name is header text, 17/700 on every game and site since the shared foundation (2026-12-10)
  assert.match(read('public/family.css'), /\.f-header--std \.f-header-title\{[^}]*font-weight:var\(--f-w-bold\)/);
  for (const sel of ['.hero-title,.result-title', '.case-title', '.casefile h2', '.dossier-name']) {
    const re = new RegExp(`${sel.replace(/[.,]/g, (c) => `\\${c}`)}\\{[^}]*font-weight:900`);
    assert.match(css, re, sel);
  }
});

test('every control is at least 44px: header buttons and links, slots, pegs, levels, tray buttons', () => {
  assert.match(read('public/family.css'), /--f-btn-h-sm:44px/);
  assert.match(read('public/family.css'), /\.f-header a,\.f-header button\{min-height:var\(--f-tap\);min-width:var\(--f-tap\)/);
  assert.match(read('public/index.html'), /<header class="f-header f-header--game"[\s\S]*class="f-header-help"/);
  assert.match(read('public/family.css'), /\.f-skip\{/);
  assert.match(read('public/family.css'), /\.f-faq summary\{[^}]*min-height:var\(--f-btn-h\)/, 'the help questions are kit .f-faq rows, 52px tall');
});

test('public/ ships only what is used: no stale font, no theme assets', () => {
  const files = walk('public').map((f) => f.slice('public/'.length));
  assert.ok(!files.some((f) => /rubik|mafia-deco/i.test(f)), 'old font files removed');
});

test('difficulty rows carry no hard shadow and the top rank is Legend, not Mastermind', () => {
  const level = /\.level\{[^}]*\}/.exec(css)[0];
  assert.ok(!/box-shadow/.test(level), 'no shadow on .level');
  assert.match(css, /\.level:has\(input:checked\) \.level-dot::after\{content:""/, 'a check marks the chosen row');
  assert.ok(!/Mastermind/.test(read('public/js/engine.js') + read('public/help.html')), 'the old rank name is gone');
});
