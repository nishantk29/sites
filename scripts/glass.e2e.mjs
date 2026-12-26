// Proof for a glass header (docs/design-standard.md, "Glass"): the name and the menu lines stay readable over everything that passes
// under them, and the plain version is plain. Scrolls each glass site's front page from top to bottom in WebKit and Chromium, light and
// dark, hides the lettering, and measures the glass behind it against the lettering's own colour. Run it by hand after changing a site's glass or its art:
// City Hall Explained is built by wrangler, so give the address it runs at: GLASS_URL=http://localhost:8787 ... promise-tracker.
//   PW_DIR=<folder with playwright> node scripts/glass.e2e.mjs [site] (needs WebKit: source scripts/layout-check-webkit.sh)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pw = createRequire(process.env.PW_DIR ? `${process.env.PW_DIR}/` : import.meta.url)('playwright');
// Reelmap is built first (npm run build in its folder); the others are served as they are, and Manuals by its own Worker.
const home = (s) => ['public', 'dist/public'].map((d) => path.join(ROOT, 'sites', s, d)).find((d) => fs.existsSync(path.join(d, 'ds/css/glass.css')) && (s === 'manuals' || fs.existsSync(path.join(d, 'index.html'))));
const GLASS = ['nyc-trains', 'battles', 'power', 'over-the-line', 'reelmap', 'manuals', 'health-care', 'phone-help'], only = process.argv[2], at = process.env.GLASS_URL, sites = at ? [only] : GLASS.filter((s) => (!only || s === only) && home(s));
const TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp', woff2: 'font/woff2' };
const STEPS = 24, NEED = 4.5;

const serve = (dir, worker) => new Promise((ok) => {
  const s = http.createServer(async (q, r) => {
    const p = decodeURIComponent(q.url.split('?')[0]), f = [p, `${p}.html`, `${p}/index.html`].map((x) => path.join(dir, x)).find((x) => x.startsWith(dir) && fs.existsSync(x) && fs.statSync(x).isFile());
    if (!f && worker) { const a = await worker.fetch(new Request(`http://localhost${q.url}`), { ASSETS: { fetch: async () => new Response('', { status: 404 }) } }, { waitUntil() {} }); r.writeHead(a.status, Object.fromEntries(a.headers)); r.end(await a.text()); return; }
    if (!f) { r.writeHead(p.startsWith('/api/') ? 503 : 404); r.end(); return; }
    r.writeHead(200, { 'content-type': TYPE[f.split('.').pop()] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
  }).listen(0, () => ok({ url: `http://localhost:${s.address().port}`, stop: () => s.close() }));
});
// The contrast of the lettering on each pixel of a picture: the worst, and the worst after leaving out one pixel in a hundred.
const measure = (page, png, ink) => page.evaluate(async ([data, letters]) => {
  const i = new Image(); i.src = `data:image/png;base64,${data}`; await i.decode();
  const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data, lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, light = (a, b, e) => 0.2126 * lin(a) + 0.7152 * lin(b) + 0.0722 * lin(e), own = light(...letters), all = [];
  for (let n = 0; n < d.length; n += 4) { const l = light(d[n], d[n + 1], d[n + 2]); all.push((Math.max(l, own) + 0.05) / (Math.min(l, own) + 0.05)); }
  all.sort((a, b) => a - b); return [all[0], all[Math.floor(all.length * 0.01)], all[Math.floor(all.length * 0.99)]];
}, [png.toString('base64'), ink]);

let bad = 0;
const servers = await Promise.all(sites.map(async (s) => [s, at ? { url: at, stop() {} } : await serve(home(s), s === 'manuals' && (await import('../sites/manuals/src/worker.js')).default)]));
await Promise.all(['webkit', 'chromium'].map(async (engine) => {
  const browser = await pw[engine].launch(), reader = await browser.newPage();
  await Promise.all(servers.flatMap(([site, { url }]) => ['light', 'dark', 'solid'].map(async (mode) => {
    const ctx = await browser.newContext({ bypassCSP: true, viewport: { width: 390, height: 664 }, colorScheme: mode === 'dark' ? 'dark' : 'light', reducedMotion: mode === 'solid' ? 'reduce' : 'no-preference' }), page = await ctx.newPage();
    await page.route('**/api/board**', (r) => { const ids = new URL(r.request().url()).searchParams.get('ids').split(','); return r.fulfill({ json: { now: Math.floor(Date.now() / 1000), stations: ids.map((id) => ({ id, status: 'unavailable', reason: 'down', groups: [] })) } }); });
    // Reelmap draws nothing without a graphics chip, so a machine without one has to say it has one.
    await page.addInitScript(() => { const get = WebGLRenderingContext.prototype.getParameter; WebGLRenderingContext.prototype.getParameter = function (k) { return k === 37446 || k === 7937 ? 'Apple GPU' : get.call(this, k); }; });
    if (mode === 'solid') await page.addInitScript(() => localStorage.setItem('solid-bars', '1'));
    await page.goto(`${url}/${site === 'nyc-trains' ? '#stops' : ''}`); await page.waitForTimeout(2500);
    const parts = await page.evaluate(() => ['.nk-top__name', '.nk-nav-btn svg'].map((q) => { const r = document.querySelector(q).getBoundingClientRect(); return { x: Math.floor(r.left), y: Math.floor(r.top), width: Math.ceil(r.width), height: Math.ceil(r.height) }; }));
// A site may have dark lettering on one piece and light on the other.
    const inks = await page.evaluate(() => ['.nk-top__name', '.nk-nav-btn svg'].map((q) => getComputedStyle(document.querySelector(q)).color.match(/[\d.]+/g).slice(0, 3).map(Number)));
    await page.addStyleTag({ content: '.nk-top__name,.nk-nav-btn svg{visibility:hidden!important}' });
    const end = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight); let worst = 99, most = 99, spread = 0, at = 0;
    for (let i = 0; i <= STEPS; i++) {
      await page.evaluate((y) => scrollTo(0, y), (end * i) / STEPS); await page.waitForTimeout(500);
      for (const [n, clip] of parts.entries()) { const [a, b, z] = await measure(reader, await page.screenshot({ clip }), inks[n]); if (b < most) { most = b; at = i; } worst = Math.min(worst, a); spread = Math.max(spread, z / b); }
    }
    const fine = most >= NEED && (mode !== 'solid' || spread < 1.6); if (!fine) bad++;
    console.log(`${fine ? 'ok  ' : 'FAIL'} ${site} ${engine} ${mode}: 99 in 100 pixels at ${most.toFixed(2)}:1 or better, worst pixel ${worst.toFixed(2)}:1 (step ${at} of ${STEPS})${mode === 'solid' ? `, unevenness ${spread.toFixed(2)}` : ''}`);
    await ctx.close();
  })));
  await browser.close();
}));
for (const [, s] of servers) s.stop();
process.exit(bad ? 1 : 0);
