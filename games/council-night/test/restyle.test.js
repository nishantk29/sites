// Flat Geist look (2026-12-03): one font, the kit's three button looks, sentence case, no pills, no gradients on
// content, one board tally line, and the error title at 4.5:1 or better.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (f) => fs.readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');
const WEB_CSS = ['styles.css', 'transit.css', 'redesign.css', 'fx.css', 'motion.css', 'setup.css'];
const rules = (css, selector) => [...css.matchAll(new RegExp(`(^|[}\\s])${selector.replace(/[.[\]()]/g, '\\$&')}\\{([^}]*)\\}`, 'g'))].map((m) => m[2]);

function lum(hex) {
  const c = hex.replace('#', '').match(/../g).map((h) => parseInt(h, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

test('the five per-game variables are set on :root, with the Gilded Chamber colours', () => {
  const css = read('styles.css');
  assert.match(css, /--f-accent:#E39A01; --f-on-accent:#1B1A17; --f-display-font:"Geist",system-ui,sans-serif; --f-bg:#F4EFE6; --f-ink:#1B1A17;/); // paper and ink (2026-12-09)
});

test('the display font is Geist everywhere; no page names a third face', () => {
  for (const f of WEB_CSS) {
    const css = read(f);
    assert.doesNotMatch(css, /Big Shoulders|Rubik|Limelight|Poiret|Alegreya|Special Elite/, f);
  }
});

test('no all-caps text on the web screens (sentence case labels)', () => {
  for (const f of WEB_CSS) assert.doesNotMatch(read(f), /text-transform:\s*uppercase/, f);
});

test('no pill radius (999px or the pill token) on any web surface', () => {
  for (const f of WEB_CSS) {
    const css = read(f);
    assert.doesNotMatch(css, /999px|var\(--f-r-pill\)/, f);
  }
});

test('buttons come in the kit\'s three looks: filled primary, outlined secondary, red-outlined danger', () => {
  const css = read('transit.css');
  const danger = rules(css, '.btn.danger').at(-1);
  assert.match(danger, /background:transparent/);
  assert.match(danger, /color:var\(--mafia\)/);
  assert.match(danger, /border:3px solid var\(--mafia\)/); // the family's 3px outline (2026-12-09)
  const base = rules(css, '.btn')[0];
  assert.match(base, /border-radius:var\(--f-r-inset\)/); // 4px corners, never a pill
  assert.match(base, /border:3px solid var\(--f-ink\)/);
  assert.match(rules(css, '.btn.ghost')[0], /background:transparent/);
});

test('no gradients on content or buttons (the only gradient left is the select chevron icon)', () => {
  for (const f of WEB_CSS) {
    const hits = (read(f).match(/(repeating-)?(linear|radial|conic)-gradient\(/g) || []).length;
    if (f === 'styles.css') assert.equal(hits, 2, 'only the select chevron (two gradients in one rule) may use a gradient');
    else assert.equal(hits, 0, f);
  }
});

test('the board shows its counts as one line, not three stat boxes', () => {
  const js = read('js/app.js');
  assert.doesNotMatch(js, /class="stat"/);
  assert.match(js, /<ul class="board-foot board-counts"/);
  assert.equal((js.match(/<li><span class="lbl"/g) || []).length + (js.match(/<li><span class="lbl" title/g) || []).length >= 3, true);
  assert.doesNotMatch(read('transit.css'), /\.stat\s*\{/);
});

test('the footer holds only the low-light switch and Credits, no list of games', () => {
  const js = read('js/app.js');
  const fn = js.match(/function siteFooter\(\) \{[\s\S]*?\n\}/)?.[0];
  assert.ok(fn, 'siteFooter not found');
  assert.doesNotMatch(fn, /<nav|hatethespurs\.com/);
  assert.match(fn, /<summary>Credits<\/summary>/);
  assert.match(fn, /dimBtn\(/);
});

test('the error title is at least 4.5:1 on the light, dark and low-light page', () => {
  const css = read('redesign.css');
  const title = rules(css, '.err-title').at(-1);
  assert.match(title, /color:var\(--f-ink\)/); // ink on paper (2026-12-09)
  const s = read('styles.css');
  const pick = (block, name) => block.match(new RegExp(`--${name}:(#[0-9A-Fa-f]{6})`))?.[1];
  const light = s.match(/:root\{\s*\/\* the family's five per-game variables[\s\S]*?\n\}/)?.[0];
  const dark = s.match(/@media \(prefers-color-scheme:dark\)\{\s*:root\{[\s\S]*?\}\s*\}/)?.[0];
  const dim = s.match(/html\[data-dim="1"\]\{[\s\S]*?\}/)?.[0];
  for (const [name, block] of [['light', light], ['dark', dark], ['low light', dim]]) {
    assert.ok(block, `${name} tokens not found`);
    const ink = pick(block, 'f-ink'), bg = pick(block, 'f-bg');
    assert.ok(ink && bg, name);
    assert.ok(ratio(ink, bg) >= 4.5, `${name}: ink on paper is ${ratio(ink, bg).toFixed(2)}:1`);
  }
});
