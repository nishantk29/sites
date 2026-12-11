// Flat Geist look (2026-12-03), then the design standard (2026-12-10): one font, the kit's three button looks, sentence case, no pills, no gradients on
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
  // design standard (2026-12-10): the game draws no button of its own, it uses .f-btn and one of the three looks
  const js = ['js/app.js', 'js/table_ui.js', 'js/sheets.js', 'js/fx.js', 'js/setup_ui.js', 'js/error-screen.js'].map(read).join('\n');
  for (const m of js.matchAll(/class="(f-btn[^"$]*)/g)) assert.match(m[1], /^f-btn( f-btn--(primary|secondary|danger))?\b/, m[1]);
  assert.doesNotMatch(js, /class="[^"]*(?<![\w-])btn(?![\w-])/);
  for (const f of WEB_CSS) assert.doesNotMatch(read(f), /(^|[\s,}>+~(])\.btn[.:{\s,]/, f);
});

test('no gradients on content or buttons (the only gradient left is the select chevron icon)', () => {
  for (const f of WEB_CSS) {
    const hits = (read(f).match(/(repeating-)?(linear|radial|conic)-gradient\(/g) || []).length;
    assert.equal(hits, 0, f); // the kit draws the select (design standard, 2026-12-10)
  }
});

test('the board shows its counts as one line, not three stat boxes', () => {
  const js = read('js/app.js');
  assert.doesNotMatch(js, /class="stat"/);
  assert.match(js, /<ul class="board-foot board-counts"/);
  assert.equal((js.match(/<li><span class="lbl"/g) || []).length + (js.match(/<li><span class="lbl" title/g) || []).length >= 3, true);
  assert.doesNotMatch(read('transit.css'), /\.stat\s*\{/);
});

test('the footer is the kit footer; the low-light switch sits in the page bar, no list of games', () => {
  const js = read('js/app.js');
  const fn = js.match(/const pageBar = [\s\S]*?;\n/)?.[0];
  assert.ok(fn, 'pageBar not found');
  assert.doesNotMatch(fn, /<nav|hatethespurs\.com/);
  assert.match(read('index.html'), /<a class="f-footer-credits" href="\/credits">Credits<\/a>/);
  assert.match(fn, /dimBtn\(/);
});

test('the error title is at least 4.5:1 on the light, dark and low-light page', () => {
  // the title is the kit's ink on the kit's card (f-box), so ink on paper is the pair that matters
  for (const f of WEB_CSS) assert.doesNotMatch(read(f), /\.err-title\{[^}]*color:/, f);
  const s = read('styles.css');
  const pick = (block, name) => block.match(new RegExp(`--${name}:(#[0-9A-Fa-f]{6})`))?.[1];
  const light = s.match(/The Gilded Chamber theme[\s\S]*?:root\{[\s\S]*?\n\}/)?.[0];
  const dark = s.match(/@media \(prefers-color-scheme:dark\)\{\s*:root(?::not\(\[data-theme="light"\]\))?\{[\s\S]*?\}\s*\}/)?.[0];
  const dim = s.match(/html\[data-dim="1"\]\{[\s\S]*?\}/)?.[0];
  for (const [name, block] of [['light', light], ['dark', dark], ['low light', dim]]) {
    assert.ok(block, `${name} tokens not found`);
    const ink = pick(block, 'f-ink'), bg = pick(block, 'f-bg');
    assert.ok(ink && bg, name);
    assert.ok(ratio(ink, bg) >= 4.5, `${name}: ink on paper is ${ratio(ink, bg).toFixed(2)}:1`);
  }
});
