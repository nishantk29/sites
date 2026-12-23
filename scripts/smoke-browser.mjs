// Browser smoke test: node scripts/smoke-browser.mjs games/<name> [...]
// Serves each app's public/ folder, opens it at a phone size in Chromium, and fails on what a player would hit at once:
// a script error, a console error, a local file that 404s, or a page that scrolls sideways. Small tap targets are warnings.
// Calls to the Worker (/api, /ws, /room) are ignored because only static files are served here.
// It also enforces the design guide (AGENTS.md) with computed styles, and runs axe (WCAG 2 A/AA, contrast included).
// Why not pixel snapshots: they need identical OS and browser builds and constant baseline churn. Style rules and axe
// stay stable; screenshots are saved to SHOTS_DIR for a person to look at. Findings are warnings unless the app is
// listed in scripts/ci-strict.json, where they fail the run (a ratchet: add an app once it is clean).
// Needs playwright (and @axe-core/playwright): set PW_DIR to a folder that has it installed (CI does this), or have it resolvable from here.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { sameness } from './design-scope.mjs';

const require = createRequire((process.env.PW_DIR || process.cwd()) + '/');
const { chromium } = require('playwright');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const STRICT = new Set(JSON.parse(fs.readFileSync(new URL('./ci-strict.json', import.meta.url), 'utf8')).apps);
const SHOTS = process.env.SHOTS_DIR;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const WORKER = /^\/(api|ws|room|rooms|socket)(\/|$)/;

function serve(root) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(root, p);
      if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('not found'); }
      res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(res);
    }).listen(0, '127.0.0.1', () => resolve(srv));
  });
}

// Front-page controls that paint nothing: hiding them changes no pixel, so something is drawn over them. A shadow
// spread across the screen once hid every start button on wide layouts, and hit testing does not see shadows.
async function unpainted(page) {
  const hidden = [];
  for (const el of await page.$$('main button:visible, main a[href]:visible')) {
    await el.scrollIntoViewIfNeeded();
    const clip = await el.boundingBox();
    if (!clip || clip.width < 10 || clip.height < 10) continue;
    const shot = () => page.screenshot({ clip, animations: 'disabled' });
    const before = await shot();
    await el.evaluate((e) => { e.style.visibility = 'hidden'; });
    if (before.equals(await shot())) hidden.push((await el.textContent()).trim().slice(0, 30));
    await el.evaluate((e) => { e.style.visibility = ''; });
  }
  return hidden;
}

const problems = [];
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
for (const app of process.argv.slice(2)) {
  const pub = path.resolve(app, 'public');
  if (!fs.existsSync(path.join(pub, 'index.html'))) continue;
  const srv = await serve(pub);
  const base = `http://127.0.0.1:${srv.address().port}`;
  const bad = (m) => problems.push(`${app}: ${m}`);
  for (const [label, scheme] of [['light', 'light'], ['dark', 'dark']]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => bad(`${label}: script error: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) bad(`${label}: console error: ${m.text()}`); });
    page.on('response', (r) => { const u = new URL(r.url()); if (u.origin === base && r.status() >= 400 && !WORKER.test(u.pathname)) bad(`${label}: ${u.pathname} answered ${r.status()}`); });
    await page.goto(base + '/', { waitUntil: 'networkidle' }).catch((e) => bad(`${label}: page did not load: ${e.message}`));
    const m = await page.evaluate(() => ({
      over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      small: [...document.querySelectorAll('button, a[href], input, select')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.height < 40 || r.width < 40) && getComputedStyle(e).visibility !== 'hidden'; }).length,
      text: document.body.innerText.trim().length,
    }));
    // Design guide, from computed styles: Geist everywhere, no pill buttons, sentence-case labels, no emoji as UI,
    // no gradients on content, and 44px taps.
    const d = await page.evaluate(() => {
      const emoji = /\p{Extended_Pictographic}/u;
      const ctl = [...document.querySelectorAll('button, a.btn, [role=button], input[type=button], input[type=submit]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
      const out = { font: getComputedStyle(document.body).fontFamily, pill: [], caps: [], emoji: [], gradient: 0, tap: 0 };
      for (const e of ctl) {
        const cs = getComputedStyle(e), r = e.getBoundingClientRect(), label = (e.innerText || e.value || '').trim().slice(0, 30);
        if (parseFloat(cs.borderTopLeftRadius) >= r.height / 2 && r.height > 20 && r.width > r.height * 1.3) out.pill.push(label);
        if (cs.textTransform === 'uppercase' || (label.length > 3 && label === label.toUpperCase() && /[A-Z]/.test(label))) out.caps.push(label);
        if (emoji.test(label)) out.emoji.push(label);
        if (r.height < 44 || r.width < 44) out.tap++;
        if (!/Geist/i.test(cs.fontFamily)) out.font = cs.fontFamily;
      }
      out.gradient = [...document.querySelectorAll('main *, section *, article *, button')].filter((e) => /gradient/.test(getComputedStyle(e).backgroundImage) && getComputedStyle(e).position !== 'fixed' && getComputedStyle(e).position !== 'absolute').length;
      // Family look: the page ground is light paper in the light scheme, buttons carry a 2px ink outline (owner ask 2026-12-16; was 3px),
      // and no surface has a shadow at rest (the hard offset shadow shows on hover and press only).
      // Any CSS colour (rgb, oklch, color-mix...) through a 1px canvas, so a palette written in oklch reads right.
      const lum = (c) => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 1, 1); const [r, g, b] = x.getImageData(0, 0, 1, 1).data; return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };
      let ground = getComputedStyle(document.body).backgroundColor;
      if (/rgba\(.*, 0\)|transparent/.test(ground)) ground = getComputedStyle(document.documentElement).backgroundColor;
      out.groundLum = lum(ground);
      out.outlined = ctl.some((e) => parseFloat(getComputedStyle(e).borderTopWidth) >= 2);
      // No box has a shadow at rest (docs/design-standard.md); the offset shadow is the hover and press state only. The full per-route scan is scripts/no-resting-shadow.e2e.mjs.
      out.restShadow = [...document.querySelectorAll('body *')].some((e) => { const sh = getComputedStyle(e).boxShadow; return sh !== 'none' && !/inset|(^|, )rgb[a]?\([^)]*\) 0px 0px 0px [\d.]+px/.test(sh) && /(-?[1-9]\d*(?:\.\d+)?)px (-?[1-9]\d*(?:\.\d+)?)px 0px/.test(sh); });
      return out;
    });
    const dz = [];
    // Sameness rules (Geist, warm paper ground, 2px ink outline, no resting shadow) bind only the Game Night family
    // (scripts/design-scope.json, 2026-12-21); the rest are quality floors for every app.
    const fam = sameness(app);
    if (fam && !/Geist/i.test(d.font)) dz.push(`font is ${d.font.slice(0, 40)}, not Geist`);
    if (d.pill.length) dz.push(`pill-shaped buttons: ${d.pill.slice(0, 3).join(' | ')}`);
    if (d.caps.length) dz.push(`all-caps labels (use sentence case): ${d.caps.slice(0, 3).join(' | ')}`);
    if (d.emoji.length) dz.push(`emoji used as UI: ${d.emoji.slice(0, 3).join(' | ')}`);
    if (fam && label === 'light' && d.groundLum < 0.7) dz.push('the page ground is dark in the light scheme (the family is warm paper)');
    // Games on the table look (their own colour, nothing boxed; docs/redesign-direction.md) have no outlines.
    if (fam && !d.outlined && !fs.existsSync(path.join(pub, 'table.css'))) dz.push('no button has the 2px ink outline');
    if (fam && d.restShadow) dz.push('a surface has a shadow at rest (the offset shadow is for hover and press only)');
    if (d.gradient) dz.push(`${d.gradient} gradient(s) on content`);
    if (label === 'light' && d.tap) dz.push(`${d.tap} control(s) under 44px`);
    const ax = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze().catch(() => ({ violations: [] }));
    for (const v of ax.violations.filter((x) => ['serious', 'critical'].includes(x.impact))) dz.push(`accessibility (${v.impact}): ${v.id}, ${v.nodes.length} element(s)`);
    for (const f of dz) { if (STRICT.has(app)) bad(`${label}: design guide: ${f}`); else console.log(`::warning title=${app} (${label})::${f}`); }
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `${path.basename(app)}-${label}.png`), fullPage: false }); }
    if (m.over > 1) bad(`${label}: the page scrolls sideways by ${m.over}px at 390px wide`);
    if (m.text < 5) bad(`${label}: the page is blank`);
    await ctx.close();
  }
  // Every screen size, not just a phone: a small phone, a phone on its side, a tablet and a laptop. A page that
  // scrolls sideways at any of them is a warning (an error for strict apps); a screenshot of each is kept.
  for (const [label, width, height] of [['360', 360, 740], ['landscape', 844, 390], ['768', 768, 1024], ['1280', 1280, 800]]) {
    const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: 'light', deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto(base + '/', { waitUntil: 'networkidle' }).catch(() => {});
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth).catch(() => 0);
    if (over > 1) {
      const f = `the page scrolls sideways by ${over}px at ${width}x${height}`;
      if (STRICT.has(app)) bad(f); else console.log(`::warning title=${app} (${label})::${f}`);
    }
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${path.basename(app)}-${label}.png`), fullPage: false }).catch(() => {});
    if (app.startsWith('games/')) {
      for (const f of await unpainted(page)) bad(`at ${width}x${height} "${f}" is on the page but painted over`);
    }
    await ctx.close();
  }
  srv.close();
}
await browser.close();
if (problems.length) { console.error(`\n${problems.length} problem(s):\n- ${[...new Set(problems)].join('\n- ')}`); process.exit(1); }
console.log('smoke ok');
