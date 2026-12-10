// Browser proof for the stale-asset fix. Not part of `npm test` (it needs a browser). Run:
//   PW_DIR=/path/with/node_modules PW_CHROMIUM="/Applications/Brave Browser.app/Contents/MacOS/Brave Browser" node scripts/cache-stale.e2e.mjs
//   add --baseline to run the same check against origin/main's service workers (it must FAIL there: that is the bug).
// For each game that used to answer CSS and JS cache-first: serve its public/ with the live headers (max-age=0, must-revalidate +
// ETag), load it so the service worker installs and takes over, "deploy" a v2 (new html, css, js and a restamped sw.js), reload
// ONCE, and expect v2 styles, v2 script and v2 markup together. An old worker used to paint v2 markup with the v1 stylesheet.
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import { launch, assert } from './e2e-lib.mjs';

const ROOT = join(import.meta.dirname, '..');
const baseline = process.argv.includes('--baseline');
const GAMES = ['brass-wallet', 'quest-night', 'council-night', 'odd-card', 'code-breaker'];
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain' };

let dir;
const server = createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  let file = join(dir, p);
  if (!existsSync(file) && existsSync(file + '.html')) file += '.html';
  if (!existsSync(file) || p.startsWith('/api/')) { res.writeHead(404); return res.end('not found'); }
  const body = readFileSync(file);
  const etag = '"' + createHash('sha1').update(body).digest('hex') + '"';
  const h = { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'public, max-age=0, must-revalidate', etag };
  if (req.headers['if-none-match'] === etag) { res.writeHead(304, h); return res.end(); }
  res.writeHead(200, h);
  res.end(body);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const jsProbe = (g) => (existsSync(join(ROOT, 'games', g, 'public/js/app.js')) ? '/js/app.js' : '/app.js');
const browser = await launch();
let failed = 0;
for (const g of GAMES) {
  const v1 = mkdtempSync(join(tmpdir(), `stale-${g}-v1-`));
  const v2 = mkdtempSync(join(tmpdir(), `stale-${g}-v2-`));
  const probeJs = jsProbe(g);
  try {
    for (const d of [v1, v2]) cpSync(join(ROOT, 'games', g, 'public'), d, { recursive: true });
    if (baseline) for (const d of [v1, v2]) writeFileSync(join(d, 'sw.js'), execFileSync('git', ['show', `origin/main:games/${g}/public/sw.js`], { cwd: ROOT, encoding: 'utf8' }));
    const mark = (d, v) => {
      const css = join(d, 'styles.css'); writeFileSync(css, readFileSync(css, 'utf8') + `\n:root{--stale-probe:${v}}\n`);
      const js = join(d, probeJs); writeFileSync(js, readFileSync(js, 'utf8') + `\n;window.__stale_probe='${v}';\n`);
      const html = join(d, 'index.html'); writeFileSync(html, readFileSync(html, 'utf8').replace('</head>', `<meta name="stale-probe" content="${v}"></head>`));
    };
    mark(v1, 'v1'); mark(v2, 'v2');
    // The deploy's restamp: the new sw.js is a different file, so the browser installs it.
    const sw2 = join(v2, 'sw.js'); writeFileSync(sw2, readFileSync(sw2, 'utf8').replace(/const VERSION = '[^']+'/, "const VERSION = 'restamped-v2'"));

    dir = v1;
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.goto(base + '/');
    // A page may reload itself when the worker takes over, so every read retries across a navigation.
    const read = async (fn) => { for (let i = 0; i < 6; i++) { try { await page.waitForLoadState('load'); return await page.evaluate(fn); } catch (e) { if (!/context was destroyed|navigation/i.test(String(e))) throw e; await page.waitForTimeout(500); } } throw new Error('page kept navigating'); };
    await read(() => navigator.serviceWorker.ready.then(() => true));
    await page.waitForTimeout(2500); // precache finishes
    const first = await read(() => [getComputedStyle(document.documentElement).getPropertyValue('--stale-probe').trim(), window.__stale_probe]);
    assert.deepEqual(first, ['v1', 'v1'], `${g}: v1 did not load`);

    dir = v2; // deploy
    await page.reload(); // read straight away: the first paint of the first visit after a deploy is what a visitor sees
    const after = await page.evaluate(() => [document.querySelector('meta[name=stale-probe]')?.content, getComputedStyle(document.documentElement).getPropertyValue('--stale-probe').trim(), window.__stale_probe]);
    const ok = JSON.stringify(after) === JSON.stringify(['v2', 'v2', 'v2']);
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${g}: html, css, js after one reload = ${after.join(', ')}`);
    if (!ok) failed++;
    await ctx.close();
  } finally {
    rmSync(v1, { recursive: true, force: true }); rmSync(v2, { recursive: true, force: true });
  }
}
await browser.close();
server.close();
if (baseline) { console.log(failed ? `baseline fails for ${failed} game(s), as expected` : 'baseline passed: the e2e does not detect the bug'); process.exit(failed ? 0 : 1); }
process.exit(failed ? 1 : 0);
