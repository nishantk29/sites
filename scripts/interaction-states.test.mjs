// Interaction states (docs/design-standard.md, "Interaction states"): one hover / press / focus / disabled spec for every game and
// site. This test drives real browsers (Chromium AND WebKit), in light and dark and under reduced motion. It hovers, presses and
// Tab-focuses one element of every kind (primary, secondary, danger, chip, toggle, icon button, link styled as a button, tappable
// card, display-only card, list row, segmented option, stepper half, input, disabled button) on a specimen page for each family
// built from the real stylesheets, then on each app's key page, and asserts the identical computed deltas everywhere.
//
// It needs Playwright and the browsers, which `npm test` does not have, so by default it SKIPS when they are missing. CI installs them
// and runs it with INTERACTION_REQUIRED=1, where a missing browser is a failure (.github/workflows/ci.yml, job interaction-states).
//   PW_DIR            folder that has playwright installed (CI), otherwise resolved from the repo
//   PW_CHROMIUM       a Chromium-family binary to use for the Chromium run (for example Brave), otherwise Playwright's own
//   INTERACTION_ENGINES  comma list, default "chromium,webkit"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const REQUIRED = process.env.INTERACTION_REQUIRED === '1';
const ENGINES = (process.env.INTERACTION_ENGINES || 'chromium,webkit').split(',').map((s) => s.trim()).filter(Boolean);

let pw = null;
try { pw = createRequire((process.env.PW_DIR || ROOT) + '/')('playwright'); } catch { /* no playwright here */ }
const FULL = REQUIRED || process.env.INTERACTION_FULL === '1'; // the per-app key pages take minutes: CI and INTERACTION_FULL=1 only
const skip = !pw && !REQUIRED ? 'playwright is not installed here; CI runs this with INTERACTION_REQUIRED=1' : false;

// ---- the spec, as the tests read it --------------------------------------------------------------------------------------------
export const SPEC = {
  hoverMove: 'matrix(1, 0, 0, 1, 0, -2)',   // lift 2px straight up (nothing slides sideways)
  softMove: 'matrix(1, 0, 0, 1, 0, -3)',    // a game tile lifts 3px straight up (Nishant, 2026-12-23: no hard edge on tiles)
  hoverShadow: [0, 6, 14],                 // one soft shadow, 6px down, 14px blur
  press: 'matrix(0.97, 0, 0, 0.97, 0, 0)',  // sink and scale .97
  pressCardShadow: [0, 2, 6],              // a tappable card or tile shows a small soft shadow on press; a control shows none
  hoverMs: '0.16s', pressMs: '0.12s',
  wash: { hover: 0.08, press: 0.14 },
  ring: { width: '3px', style: 'solid', offset: '3px' },
  disabled: '0.5',
};

// ---- specimens: every element kind of a family, on the family's real stylesheets ------------------------------------------------
const GAMES = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/kit/family.css"><style>
:root{--f-accent:#1B1A17;--f-on-accent:#F4EFE6;--f-bg:#F4EFE6;--f-ink:#1B1A17;--f-line:#1B1A17;color-scheme:light}
@media (prefers-color-scheme:dark){:root{--f-accent:#F1EBDF;--f-on-accent:#171613;--f-bg:#171613;--f-ink:#F1EBDF;--f-line:#F1EBDF;color-scheme:dark}}
body>main{display:grid;gap:20px;padding:24px;max-width:30rem}</style></head>
<body class="f-std"><main>
<button class="f-btn f-btn--primary" id="primary">Primary</button>
<button class="f-btn f-btn--secondary" id="secondary">Secondary</button>
<button class="f-btn f-btn--danger" id="danger">Danger</button>
<button class="f-btn" aria-pressed="false" id="chip">Chip</button>
<a class="f-btn f-btn--secondary" href="#x" id="linkbtn">Link styled as a button</a>
<button class="f-btn f-btn--secondary" disabled id="disabled">Disabled</button>
<button class="f-sheet__close" id="icon" aria-label="Close">x</button>
<label class="f-toggle"><input type="checkbox" role="switch" id="toggle"><span>Toggle</span></label>
<a class="f-box f-card f-tap" href="#x" id="card"><span>Tappable card</span></a>
<div class="f-box f-card" id="display"><span>Display-only card</span></div>
<ul class="f-list"><li><a class="f-row" href="#x" id="row"><span class="f-row__main">List row</span></a></li></ul>
<fieldset class="f-seg"><label class="f-seg__opt" id="seg"><input type="radio" name="s"><span>One</span></label><label class="f-seg__opt"><input type="radio" name="s"><span>Two</span></label></fieldset>
<div class="f-stepper"><button class="f-stepper__btn" id="step" aria-label="Fewer">-</button><span class="f-stepper__value">3</span><button class="f-stepper__btn" aria-label="More">+</button></div>
<input class="f-input" id="field" aria-label="Name" value="Field">
<span id="probe" style="color:var(--f-ink)">ink</span>
</main><script>document.addEventListener('click',e=>{if(e.target.closest('a'))e.preventDefault()})</script></body></html>`;

const SITES = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/ds/css/tokens.css"><link rel="stylesheet" href="/ds/css/base.css"><link rel="stylesheet" href="/ds/css/components.css">
<link rel="stylesheet" href="/ds/css/standard.css"><link rel="stylesheet" href="/ds/css/chrome.css"><style>
body{background:var(--bg);color:var(--ink)}body>main{display:grid;gap:20px;padding:24px;max-width:30rem}</style></head>
<body><main>
<button class="nk-btn nk-btn--primary" id="primary">Primary</button>
<button class="nk-btn nk-btn--secondary" id="secondary">Secondary</button>
<button class="nk-btn nk-btn--danger" id="danger">Danger</button>
<div class="nk-filters"><button id="chip" aria-pressed="false">Chip</button></div>
<a class="nk-btn nk-btn--secondary" href="#x" id="linkbtn">Link styled as a button</a>
<button class="nk-btn nk-btn--secondary" disabled id="disabled">Disabled</button>
<button class="nk-sheet__close" id="icon" aria-label="Close">x</button>
<label class="nk-toggle"><input type="checkbox" role="switch" id="toggle"><span>Toggle</span></label>
<a class="nk-card nk-tap" href="#x" id="card"><span>Tappable card</span></a>
<div class="nk-card" id="display"><span>Display-only card</span></div>
<a class="nk-tile" href="#x"><div class="nk-media" id="tile" style="height:80px"></div><span class="nk-tile__name">Tile</span></a>
<fieldset class="nk-seg"><label class="nk-seg__opt" id="seg"><input type="radio" name="s"><span>One</span></label><label class="nk-seg__opt"><input type="radio" name="s"><span>Two</span></label></fieldset>
<div class="nk-stepper"><button class="nk-stepper__btn" id="step" aria-label="Fewer">-</button><span class="nk-stepper__value">3</span><button class="nk-stepper__btn" aria-label="More">+</button></div>
<input class="nk-input" id="field" aria-label="Name" value="Field">
<a class="nk-top__icon-link" href="#x" id="row" aria-label="Help">?</a>
<span id="probe" style="color:var(--ink)">ink</span>
</main><script>document.addEventListener('click',e=>{if(e.target.closest('a'))e.preventDefault()})</script></body></html>`;

// id -> tier. raised lifts and casts a soft shadow, quiet takes an ink wash, field only shows the ring, display never moves.
const KINDS = {
  primary: 'raised', secondary: 'raised', danger: 'raised', chip: 'raised', linkbtn: 'raised', icon: 'raised', toggle: 'raised', card: 'raised',
  row: 'quiet', seg: 'quiet', step: 'quiet', field: 'field', disabled: 'disabled', display: 'display',
};
const SITES_EXTRA = { tile: 'raised' };

// ---- measuring -----------------------------------------------------------------------------------------------------------------
const nums = (s) => (s.match(/-?\d*\.?\d+(?:e-?\d+)?/g) || []).map(Number);
// A computed colour as { key, alpha }: key is the opaque colour (rgb numbers when the engine serialises rgb, rgba or color(srgb), else the
// engine's own string without alpha, as for oklch), so two colours can be compared within one engine whatever it prints.
function colour(c) {
  c = c.trim();
  const srgb = /^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)$/.exec(c);
  if (srgb) return { key: [srgb[1], srgb[2], srgb[3]].map((x) => Math.round(+x * 255)).join(','), alpha: srgb[4] === undefined ? 1 : +srgb[4] };
  if (/^rgba?\(/.test(c)) { const n = nums(c); return { key: n.slice(0, 3).join(','), alpha: n.length > 3 ? n[3] : 1 }; }
  const al = /\s*\/\s*([\d.]+%?)\)$/.exec(c);
  return { key: c.replace(/\s*\/\s*[\d.]+%?\)$/, ')'), alpha: al ? (al[1].endsWith('%') ? parseFloat(al[1]) / 100 : +al[1]) : 1 };
}
const rgba = (c) => { const x = colour(c); return x.key.split(',').map(Number).concat(x.alpha); }; // numeric form, rgb engines only
// a computed box-shadow as { x, y, blur, color } or null for none
function shadow(v) {
  if (!v || v === 'none') return null;
  const m = /^(.*?)\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+([\d.]+)px/.exec(v.trim());
  if (!m) throw new Error(`unparsed box-shadow: ${v}`);
  if (!+m[2] && !+m[3] && !+m[4]) return null; // a 0 0 0 shadow draws nothing
  const c = colour(m[1]);
  return { color: c.key, alpha: c.alpha, x: +m[2], y: +m[3], blur: +m[4] };
}

// wait for the transitions only: an ambient background may loop forever and would never finish
const settle = (page) => page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a instanceof CSSTransition).map((a) => a.finished.catch(() => {}))));
const read = (page, sel) => page.locator(sel).evaluate((el) => {
  const c = getComputedStyle(el);
  return { transform: c.transform, shadow: c.boxShadow, bg: c.backgroundColor, opacity: c.opacity, tdur: c.transitionDuration, border: c.borderTopColor + '|' + c.borderTopWidth,
    outline: { w: c.outlineWidth, s: c.outlineStyle, o: c.outlineOffset, c: c.outlineColor } };
});

// Keyboard focus: a real Tab press puts the page in keyboard modality, then focus lands on the element (as if tabbed to), so the
// engine's own :focus-visible heuristic decides. Returns false when the engine does not show :focus-visible for it.
async function tabTo(page, sel) {
  await page.evaluate(() => { document.activeElement?.blur?.(); window.scrollTo(0, 0); });
  await page.mouse.move(0, 0);
  const loc = page.locator(sel);
  await loc.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await page.keyboard.press('Tab');
  await loc.evaluate((el) => el.focus());
  return loc.evaluate((el) => el.matches(':focus-visible') || el.contains(document.activeElement) && document.activeElement.matches(':focus-visible'));
}

// Runs the spec on one element. `page` is already on a page that has it; `ink` is the page ink as 'r,g,b' (the shadow and ring colour).
async function check(t, page, sel, tier, ink, label, { reduced = false } = {}) {
  const at = `${label} [${tier}]`; if (process.env.IX_DEBUG) console.error('check', at);
  const target = sel.hover || sel; const m = sel.measure || sel;
  await page.mouse.move(0, 0); await settle(page);
  const rest = await read(page, m);
  await page.locator(target).evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await page.locator(target).hover(); await page.waitForTimeout(60); await settle(page);
  const hov = await read(page, m);
  await page.mouse.down(); await page.waitForTimeout(60); await settle(page);
  const prs = await read(page, m);
  await page.mouse.up(); await page.mouse.move(0, 0); await settle(page);
  const restShadow = shadow(rest.shadow);

  if (tier === 'raised') {
    if (reduced) {
      assert.equal(hov.transform, 'none', `${at}: reduced motion: no lift`);
      assert.ok(parseFloat(hov.tdur) <= 0.001, `${at}: reduced motion: no transition (${hov.tdur})`);
      assert.equal(prs.transform, 'none', `${at}: reduced motion: no press movement`);
    } else {
      assert.equal(hov.transform, SPEC.hoverMove, `${at}: hover lifts 2px straight up`);
      assert.equal(prs.transform, SPEC.press, `${at}: press sinks (scale .97)`);
      // Odd Card turns its own animations off on low-end devices (html.flat), which is its documented choice
      const flat = await page.evaluate(() => document.documentElement.classList.contains('flat'));
      if (!flat) assert.equal(hov.tdur, SPEC.hoverMs, `${at}: hover transition ${SPEC.hoverMs}`);
      if (!flat) assert.equal(prs.tdur, SPEC.pressMs, `${at}: press transition ${SPEC.pressMs}`);
    }
    const hs = shadow(hov.shadow);
    assert.ok(hs, `${at}: hover has a soft shadow`);
    assert.deepEqual([hs.x, hs.y, hs.blur], SPEC.hoverShadow, `${at}: hover shadow 0 6px 14px`);
    assert.ok(Math.abs(hs.alpha - 0.4) < 0.011, `${at}: hover shadow is the page ink at 40% (${hov.shadow})`);
    if (!ink.startsWith('oklch')) assert.equal(hs.color, ink, `${at}: hover shadow is the page ink (light on dark)`); // an oklch ink is mixed in sRGB by the browser
    // no box or control has a shadow at rest: the offset shadow is the hover / press state only
    assert.equal(restShadow, null, `${at}: no shadow at rest (${rest.shadow})`);
    if (/(#(card|tile)|\s\.(box|card|official|fcard))$/.test(label)) {
      const ps = shadow(prs.shadow);
      assert.ok(ps, `${at}: a tappable card shows its shadow on press`);
      assert.deepEqual([ps.x, ps.y, ps.blur], SPEC.pressCardShadow, `${at}: press shadow 0 2px 6px`);
      if (!ink.startsWith('oklch')) assert.equal(ps.color, ink, `${at}: press shadow is the page ink`);
    } else assert.equal(shadow(prs.shadow), null, `${at}: a control shows no shadow on press`);
  } else if (tier === 'soft') {
    // a tile: lifts straight up on one soft shadow, no hard edge, never a shadow at rest
    if (reduced) {
      assert.equal(hov.transform, 'none', `${at}: reduced motion: no lift`);
      assert.equal(prs.transform, 'none', `${at}: reduced motion: no press movement`);
    } else {
      assert.equal(hov.transform, SPEC.softMove, `${at}: hover lifts 3px straight up`);
      assert.equal(prs.transform, SPEC.press, `${at}: press sinks (scale .97)`);
      const flat = await page.evaluate(() => document.documentElement.classList.contains('flat'));
      if (!flat) assert.equal(hov.tdur, SPEC.hoverMs, `${at}: hover transition ${SPEC.hoverMs}`);
      if (!flat) assert.equal(prs.tdur, SPEC.pressMs, `${at}: press transition ${SPEC.pressMs}`);
    }
    const hs = shadow(hov.shadow), ps = shadow(prs.shadow);
    assert.ok(hs && hs.blur > 0 && hs.x === 0, `${at}: hover has a soft shadow, with no sideways edge (${hov.shadow})`);
    assert.ok(ps && ps.blur > 0 && ps.x === 0, `${at}: press keeps a soft shadow (${prs.shadow})`);
    assert.equal(restShadow, null, `${at}: no shadow at rest (${rest.shadow})`);
  } else if (tier === 'quiet') {
    assert.equal(hov.transform, 'none', `${at}: a quiet element never moves`);
    assert.equal(prs.transform, 'none', `${at}: a quiet element never sinks`);
    assert.equal(hov.shadow, 'none', `${at}: no shadow`);
    const hw = colour(hov.bg), pw2 = colour(prs.bg);
    assert.equal(hw.key, ink, `${at}: the wash is the page ink`);
    assert.ok(Math.abs(hw.alpha - SPEC.wash.hover) < 0.011, `${at}: hover wash ${hw.alpha}`);
    assert.ok(Math.abs(pw2.alpha - SPEC.wash.press) < 0.011, `${at}: press wash ${pw2.alpha}`);
  } else if (tier === 'field') {
    assert.equal(hov.transform, 'none', `${at}: no hover movement`);
    assert.equal(rest.shadow, 'none', `${at}: no shadow at rest`);
    assert.equal(hov.shadow, rest.shadow, `${at}: no hover shadow`);
    assert.equal(hov.border, rest.border, `${at}: no hover border change`);
  } else if (tier === 'disabled') {
    assert.equal(hov.opacity, SPEC.disabled, `${at}: one dimming`);
    assert.equal(hov.transform, 'none', `${at}: does not move`);
    assert.equal(hov.shadow, 'none', `${at}: no shadow`);
  } else if (tier === 'display') {
    assert.equal(hov.transform, 'none', `${at}: a display-only card does not animate`);
    assert.equal(rest.shadow, 'none', `${at}: a display-only card has no shadow at rest`);
    assert.equal(hov.shadow, 'none', `${at}: nor on hover`);
    assert.equal(prs.shadow, 'none', `${at}: nor on press`);
  }

  if (tier !== 'disabled' && tier !== 'display' && !reduced) {
    // keyboard focus: one ring, 3px solid ink, offset 3px; the border does not change
    const focusSel = sel.focus || target;
    if (!(await tabTo(page, focusSel))) { t.diagnostic(`${at}: could not Tab to it in this engine (skipped the ring check)`); return; }
    const f = await read(page, sel.ringOn || focusSel);
    assert.equal(f.outline.s, SPEC.ring.style, `${at}: focus ring is solid`);
    assert.equal(f.outline.w, SPEC.ring.width, `${at}: focus ring is 3px`);
    assert.ok(f.outline.o === SPEC.ring.offset || sel.ringInset, `${at}: focus ring offset ${f.outline.o}`);
    assert.equal(colour(f.outline.c).key, ink, `${at}: focus ring is the page ink`);
    if (tier === 'field') { const r = await read(page, m); assert.equal(r.border, rest.border, `${at}: the border does not change on focus`); assert.equal(r.shadow, rest.shadow, `${at}: no glow on focus`); }
  }
}

// ---- tiny static server ----------------------------------------------------------------------------------------------------------
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
function serve(handler) {
  return new Promise((resolve) => { const s = http.createServer(handler).listen(0, '127.0.0.1', () => resolve(s)); });
}
const fileServer = (root, extra = () => null) => serve((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const special = extra(p); if (special) { res.writeHead(200, { 'content-type': special.type }); return res.end(special.body); }
  let f = path.join(root, p.endsWith('/') ? p + 'index.html' : p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const specimenServer = () => serve((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  const file = p.startsWith('/kit/') ? path.join(ROOT, 'packages/game-kit', p.slice(5)) : p.startsWith('/ds/') ? path.join(ROOT, 'packages/nk-design-system', p.slice(4)) : null;
  if (p === '/games') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(GAMES); }
  if (p === '/sites') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(SITES); }
  if (file && fs.existsSync(file)) { res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'text/plain' }); return fs.createReadStream(file).pipe(res); }
  res.writeHead(404); res.end();
});

// Launches the engine. Without INTERACTION_REQUIRED a browser that is not installed skips the test instead of failing it.
async function launch(engine, t) {
  const exe = engine === 'chromium' ? process.env.PW_CHROMIUM || undefined : undefined;
  try { return await pw[engine].launch(exe ? { executablePath: exe } : {}); }
  catch (e) { if (REQUIRED) throw e; t.skip(`${engine} is not installed here`); return null; }
}

async function inkOf(page) {
  return page.locator('#probe').evaluate((el) => getComputedStyle(el).color).then((c) => colour(c).key);
}

// Real apps' key pages (static ones): the elements each app owns on its home page. A selector that is absent is skipped; an app must
// match at least one. Worker-rendered sites (Reelmap, Policy Receipts, Manuals) are covered through the family specimen, which
// loads the same shared CSS; their own one-off cards are checked by their app tests.
const APP_PAGES = [
  // the buttons in the hub's violet band take the band's ink, so the page-ink rule is read on the pick's
  ['games/hub', [['.box', 'soft'], ['.tonight .f-btn--secondary:not([disabled])', 'raised']]],
  ['sites/sites-hub', [['.nk-btn--primary', 'raised']]], // the front page has no cards; its one button is what it owns
];
const appsWithPrimary = () => fs.readdirSync(path.join(ROOT, 'games')).map((g) => `games/${g}`).filter((g) => g !== 'games/hub' && fs.existsSync(path.join(ROOT, g, 'public/index.html')));

for (const engine of ENGINES) {
  for (const scheme of ['light', 'dark']) {
    test(`interaction states: family specimens, ${engine}, ${scheme}`, { skip, timeout: 240000 }, async (t) => {
      const browser = await launch(engine, t); if (!browser) return;
      const srv = await specimenServer(); const base = `http://127.0.0.1:${srv.address().port}`;
      try {
        for (const [fam, kinds] of [['games', KINDS], ['sites', { ...KINDS, ...SITES_EXTRA }]]) {
          const ctx = await browser.newContext({ viewport: { width: 390, height: 1100 }, colorScheme: scheme, serviceWorkers: 'block' });
          const page = await ctx.newPage();
          await page.goto(`${base}/${fam}`, { waitUntil: 'load' });
          const ink = await inkOf(page);
          if (scheme === 'dark') if (/^\d/.test(ink)) assert.ok(nums(ink)[0] > 200, `${fam}: dark ink is light (${ink})`);
          for (const [id, tier] of Object.entries(kinds)) {
            const sel = id === 'tile' ? { hover: '.nk-tile', measure: '#tile', focus: '.nk-tile' } : id === 'toggle' ? { hover: '#toggle', measure: '#toggle' } : id === 'seg' ? { hover: '#seg', measure: '#seg', focus: '#seg input', ringOn: '#seg', ringInset: true } : `#${id}`;
            await check(t, page, sel, tier, ink, `${fam}/${engine}/${scheme} #${id}`);
          }
          await ctx.close();
        }
      } finally { await browser.close(); srv.close(); }
    });
  }
  test(`interaction states: reduced motion removes all movement, ${engine}`, { skip, timeout: 120000 }, async (t) => {
    const browser = await launch(engine, t); if (!browser) return;
    const srv = await specimenServer(); const base = `http://127.0.0.1:${srv.address().port}`;
    try {
      for (const fam of ['games', 'sites']) {
        const ctx = await browser.newContext({ viewport: { width: 390, height: 1100 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
        const page = await ctx.newPage(); await page.goto(`${base}/${fam}`);
        const ink = await inkOf(page);
        for (const id of ['primary', 'secondary', 'danger', 'chip', 'card']) await check(t, page, `#${id}`, 'raised', ink, `${fam}/${engine}/reduced #${id}`, { reduced: true });
        await ctx.close();
      }
    } finally { await browser.close(); srv.close(); }
  });
  for (const scheme of ['light', 'dark']) {
    test(`interaction states: each app's key page, ${engine}, ${scheme}`, { skip: skip || (!FULL && 'set INTERACTION_FULL=1 (CI runs it)'), timeout: 300000 }, async (t) => {
      const browser = await launch(engine, t); if (!browser) return;
      try {
        // CHECK_APPS="games/x sites/y" limits the key pages to those apps (CI sets it when a pull request changes only those apps'
        // folders); the family specimens above always run.
        const only = process.env.CHECK_APPS ? process.env.CHECK_APPS.split(/[\s,]+/) : null;
        const apps = [...APP_PAGES, ...appsWithPrimary().map((g) => [g, [['.f-btn--primary:not([disabled])', 'raised']]])].filter(([a]) => !only || only.includes(a));
        for (const [app, selectors] of apps) {
          const srv = await fileServer(path.join(ROOT, app, 'public')); const base = `http://127.0.0.1:${srv.address().port}`;
          const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme, serviceWorkers: 'block' });
          const page = await ctx.newPage();
          try {
            await page.addInitScript(() => addEventListener('click', (e) => { e.preventDefault(); e.stopImmediatePropagation(); }, true)); // pressing must not navigate away
            await page.goto(base + '/', { waitUntil: 'load' }).catch(() => {});
            await page.addStyleTag({ content: '*{scroll-behavior:auto!important}' });
            const ink = await page.evaluate(() => { const s = document.createElement('span'); s.style.color = getComputedStyle(document.body).color; document.body.append(s); const c = getComputedStyle(s).color; s.remove(); return c; }).then((c) => colour(c).key);
            let checked = 0;
            for (const [sel, tier] of selectors) {
              const idx = await page.locator(sel).evaluateAll((els) => els.findIndex((e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'));
              if (idx < 0) continue;
              await check(t, page, `${sel} >> nth=${idx}`, tier, ink, `${app}/${engine}/${scheme} ${sel}`); checked++;
            }
            assert.ok(checked > 0 || /games\/(?!hub)/.test(app), `${app}: found nothing to check on its key page`);
            if (!checked) t.diagnostic(`${app}: no enabled primary button on its home page`);
          } finally { await ctx.close(); srv.close(); } // a failed check must not leave a server holding the run open
        }
      } finally { await browser.close(); }
    });
  }
}
