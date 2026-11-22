// Family details shared across the sites: the Play tooltip (shape, 400ms fine-pointer delay, clamp and flip, no repeated name),
// 3px focus rings (inset where a card or the sheet clips), og: preview tags and the no-JavaScript line.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd } from './lib.mjs';
import { lintCopy } from './kit/copy-lint.mjs';

const css = rd('public/styles.css'), js = rd('public/app.js'), html = rd('public/index.html');
const rule = (sel) => { const m = new RegExp('(?:^|[}\\n])' + sel.replace(/[.()[\]]/g, '\\$&') + '\\{([^}]*)\\}').exec(css); assert.ok(m, sel); return m[1]; };

test('tooltip: the shared #tip is aria-hidden and Play is never described by it (its text repeats the aria-label)', () => {
  assert.match(html, /<div class="tip" id="tip" role="tooltip" aria-hidden="true"><\/div>/);
  assert.doesNotMatch(js, /setAttribute\('aria-describedby'/);
  assert.doesNotMatch(html, /aria-describedby/);
  assert.match(js, /go\.setAttribute\('aria-label', 'Play ' \+ card\.dataset\.name\)/, 'Play keeps its own name');
});
test('tooltip: family shape (8px corners, 6px 10px padding, weight 600)', () => {
  const t = rule('.tip');
  assert.match(t, /border-radius:calc\(var\(--f-r-field\) - 4px\)/); // 12px - 4px = 8px, on the radius tokens
  assert.match(t, /padding:6px 10px/);
  assert.match(t, /font-weight:600/);
  assert.match(rule('.tip.below'), /^transform:translate\(-50%,var\(--f-s3\)\)$/);
});
test('tooltip: mouse hover waits 400ms on fine pointers only; keyboard focus and hide do not wait', () => {
  assert.match(js, /const HOVER_DELAY = 400\b/);
  assert.match(js, /matchMedia\('\(hover:hover\) and \(pointer:fine\)'\)/);
  assert.match(js, /e\.pointerType === 'mouse' && hoverOK\.matches\) \{ clearTimeout\(tipTimer\); tipTimer = setTimeout\(showTip, HOVER_DELAY\)/);
  assert.match(js, /addEventListener\('focus', \(\) => \{ if \(go\.matches\(':focus-visible'\)\) showTip\(\); \}\)/);
  assert.match(js, /const hideTip = \(\) => \{ clearTimeout\(tipTimer\);/);
  assert.match(js, /\['blur', 'pointerdown', 'click'\]\.forEach\(\(t\) => go\.addEventListener\(t, hideTip\)\)/);
  assert.match(js, /if \(e\.key === 'Escape' && tip\.classList\.contains\('on'\)\) \{ e\.stopPropagation\(\); hideTip\(\); \}\s*\}, true\)/, 'capture phase, only the tip');
});
test('tooltip: placement is clamped to the window and flips below when there is no room above (same maths as app.js)', () => {
  // Pull the clamp/flip lines out of app.js and run them on boxes, so the test follows the shipped code.
  const body = js.slice(js.indexOf('const w = tip.offsetWidth'), js.indexOf("tip.classList.toggle('below'"));
  assert.ok(body.includes('Math.min(Math.max('));
  const place = new Function('r', 'tip', 'innerWidth', 'innerHeight', 'EDGE', 'GAP', body + 'return { x, below };');
  const tip = { offsetWidth: 140, offsetHeight: 30 };
  const box = (left, top, w = 200, h = 56) => ({ left, top, width: w, height: h, right: left + w, bottom: top + h });
  assert.deepEqual(place(box(500, 600), tip, 1280, 800, 8, 12), { x: 600, below: false }, 'centred above Play');
  assert.equal(place(box(-60, 600, 100), tip, 390, 844, 8, 12).x, 78, 'left edge: 8px + half the tip');
  assert.equal(place(box(350, 600, 100), tip, 390, 844, 8, 12).x, 312, 'right edge: 390 - 8 - 70');
  assert.equal(place(box(100, 20), tip, 390, 844, 8, 12).below, true, 'no room above: flips below');
  assert.equal(place(box(100, 20, 200, 800), tip, 390, 844, 8, 12).below, false, 'no room either side: stays above');
});
test('focus rings are 3px everywhere; the card, rail and sheet handle keep an inset offset (they clip), the rest 2-3px outside', () => {
  const rings = [...css.matchAll(/([^{}]*:focus-visible[^{}]*)\{([^}]*outline:[^}]*)\}/g)].map((m) => [m[1].trim(), m[2]]);
  assert.ok(rings.length >= 6, String(rings.length));
  for (const [sel, body] of rings) {
    assert.match(body, /outline:3px solid/, sel);
    const off = +(/outline-offset:(-?\d+)px/.exec(body) || [])[1];
    if (/\.card|\.rail|\.grab/.test(sel)) assert.ok(off < 0, `${sel} inset`); else assert.ok(off >= 2 && off <= 3, `${sel} offset ${off}`);
  }
});
test('head: og: preview tags use the existing 512 icon; a one-line <noscript> says what still works', () => {
  for (const p of ['og:type', 'og:url', 'og:title', 'og:description', 'og:image']) assert.match(html, new RegExp(`<meta property="${p}" content="[^"]+">`), p);
  assert.match(html, /<meta property="og:image" content="https:\/\/gamenight\.hatethespurs\.com\/icons\/icon-512\.png">/);
  const m = /<noscript><p class="noscript">([^<]+)<\/p><\/noscript>/.exec(html);
  assert.ok(m);
  assert.deepEqual(lintCopy(m[1]), []);
  assert.ok(html.indexOf('<noscript>') > html.indexOf('<main') && html.indexOf('<noscript>') < html.indexOf('games:start'));
});
