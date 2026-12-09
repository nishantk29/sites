// The Gilded Chamber in the Game Night family look (2026-12-09, DESIGN.md): paper and ink, 3px ink outlines, 4px
// corners, hard 5px 5px 0 ink shadows, one gold accent, dark by the system scheme, and two panes on wide screens.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { check } from '../scripts/contrast.mjs';

const read = (f) => fs.readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');
const WEB_CSS = ['styles.css', 'transit.css', 'fx.css', 'motion.css', 'redesign.css', 'setup.css'];
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');

test('every text pair is at least 4.5:1 in light, dark and low light', () => {
  const rows = check();
  assert.equal(new Set(rows.map((r) => r.mode)).size, 3);
  assert.deepEqual(rows.filter((r) => !(r.r >= 4.5)).map((r) => `${r.mode}: ${r.pair} ${r.r.toFixed(2)}`), []);
});

test('the kit is linked first, and the page is paper in light and dark', () => {
  for (const f of ['index.html', '404.html']) {
    const h = read(f);
    const sheets = [...h.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(sheets[0], '/family.css', f);
    assert.match(h, /color-scheme:light dark|name="color-scheme" content="light dark"/, f);
  }
  const s = read('styles.css');
  assert.match(s, /@media \(prefers-color-scheme:dark\)\{\s*:root\{\s*--f-bg:#171613; --f-ink:#F1EBDF;/);
});

test('the accent is set once, on :root, and nowhere else in the web CSS', () => {
  const all = WEB_CSS.map((f) => strip(read(f))).join('\n');
  assert.equal((all.match(/#E39A01/gi) || []).length, 1);
  assert.equal((all.match(/--f-accent:/g) || []).length, 1);
});

test('surfaces: 3px ink outline, 4px corners and a hard ink shadow; no blur, glow or soft shadow anywhere', () => {
  const t = read('transit.css');
  const hero = t.match(/\n\.hero\{([^}]*)\}/)?.[1] || '';
  for (const want of ['border:3px solid var(--f-ink)', 'border-radius:var(--f-r-inset)', 'box-shadow:var(--lift-2)', 'background:var(--f-accent)']) assert.ok(hero.includes(want), want);
  assert.match(read('styles.css'), /--lift-1:3px 3px 0 var\(--f-ink\); --lift-2:5px 5px 0 var\(--f-ink\);/);
  for (const f of WEB_CSS) {
    const c = strip(read(f));
    assert.doesNotMatch(c, /drop-shadow\(|blur\(/, f);
    assert.doesNotMatch(c, /box-shadow:[^;}]*rgba\(/, f);
  }
});

test('every page is a lead pane and a side pane, side by side from 60rem and on a phone held sideways', () => {
  const t = read('transit.css');
  assert.match(t, /@media \(min-width:60rem\),\(orientation:landscape\) and \(min-width:40rem\) and \(max-height:36rem\)\{\s*\.wrap\.duo\{max-width:76rem;grid-template-columns:minmax\(0,5fr\) minmax\(0,6fr\)/);
  const app = read('js/app.js');
  for (const fn of ['home', 'rulesPage', 'joinForm', 'gameMain']) {
    const body = app.match(new RegExp(`function ${fn}\\([^)]*\\) \\{[\\s\\S]*?\\n\\}`))?.[0] || '';
    assert.match(body, /pane lead/, fn); assert.match(body, /pane side/, fn);
  }
  assert.match(read('js/table_ui.js'), /class="pane lead"[\s\S]*class="pane side"/);
  assert.match(read('js/error-screen.js'), /class="pane lead"[\s\S]*class="pane side"/);
});

test('the header is one clearly marked block, in the markup and the CSS', () => {
  assert.match(read('js/app.js'), /\/\/ ==== Header block ====[\s\S]*class="f-header gn-top"[\s\S]*\/\/ ==== end of the Header block ====/);
  assert.match(read('transit.css'), /\/\* ==== Header block:[\s\S]*\.hub-link\{[\s\S]*\/\* ==== end of the Header block ==== \*\//);
});
