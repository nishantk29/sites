// Browser proof that a phone holding an old copy of a game gets the new one by itself, and never a mix of the two.
// Not part of `npm test` (it needs a browser). Run:
//   PW_DIR=/path/with/node_modules BROWSER=webkit node scripts/cache-stale.e2e.mjs [games/hearts ...]     default: every app with a service worker
// Per app: serve its public/ marked v1 in every page, stylesheet and script, open it so the worker installs, then release a v2
// and open it again in the same tab (packages/game-kit/sw-core.js):
//   - a good connection: the very next visit is v2 in full
//   - a page left open while the new build takes over keeps getting v1's files
//   - the server fails on scripts (503): the whole of v1, never a mix and never an empty page; v2 in full once it recovers
//   - no connection at all after that: v2 in full
// Until 2026-12-26 single new files were written into the old build's copy, and a half-arrived build could take over; the old
// test started from a clean copy with every request answered, so it saw neither.
import { createServer } from 'node:http';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync, statSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import { launch } from './e2e-lib.mjs';
import { appsWithSw } from './sync-sw.mjs';

const ROOT = join(import.meta.dirname, '..');
const asked = process.argv.slice(2).map((a) => a.replace(/\/$/, ''));
const apps = appsWithSw().map((a) => a.folder).filter((f) => (asked.length ? asked.includes(f) : !f.startsWith('packages/')));
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain' };

let dir, failing = false;
// Rooftops loads itself again when a new build takes over while nobody is playing (its public/js/fresh.js).
const RELOADS = ['games/property-deal'];
const server = createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  let file = join(dir, p);
  if (!existsSync(file) && existsSync(file + '.html')) file += '.html';
  if (failing && /\.js$/.test(p) && p !== '/sw.js') { res.writeHead(503); return res.end(); }
  if (!existsSync(file) || statSync(file).isDirectory() || p.startsWith('/api/')) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'public, max-age=0, must-revalidate' });
  res.end(readFileSync(file));
});
// No connection is a server that is gone: Playwright's own offline switch fails every page load in WebKit, worker or not.
const listen = (port) => new Promise((r) => server.listen(port, '127.0.0.1', r));
const gone = () => new Promise((r) => { server.close(r); server.closeAllConnections(); });
await listen(0);
const { port } = server.address(), base = `http://127.0.0.1:${port}`;

const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
function build(app, v) {
  const out = mkdtempSync(join(tmpdir(), `stale-${v}-`));
  cpSync(join(ROOT, app, 'public'), out, { recursive: true });
  for (const f of walk(out)) {
    const add = (t) => writeFileSync(f, readFileSync(f, 'utf8') + t);
    if (f.endsWith('sw.js')) writeFileSync(f, readFileSync(f, 'utf8').replace(/const VERSION = '[^']+'/, `const VERSION = 'test-${v}'`));
    else if (f.endsWith('.js')) add(`\n;(globalThis.__builds ??= {})['${v}'] = 1;\n`);
    else if (f.endsWith('.css')) add(`\n:root{--build-${v}:1}\n`);
    else if (f.endsWith('.html')) writeFileSync(f, readFileSync(f, 'utf8').replace('</head>', `<meta name="build" content="${v}"></head>`));
  }
  return out;
}
// Every build a page is made of, and whether it drew anything.
const seen = () => {
  const css = getComputedStyle(document.documentElement);
  const all = new Set([document.querySelector('meta[name=build]')?.content, ...Object.keys(window.__builds || {}), ...['v1', 'v2'].filter((v) => css.getPropertyValue(`--build-${v}`))]);
  return { builds: [...all].sort().join('+'), drawn: Boolean(document.querySelector('main')?.innerText.trim()) };
};

const browser = await launch();
let failed = 0;
for (const app of apps) {
  const v1 = build(app, 'v1'), v2 = build(app, 'v2');
  const start = async () => {
    dir = v1; failing = false;
    const context = await browser.newContext({ viewport: { width: 390, height: 664 } });
    const page = await context.newPage();
    await page.goto(base);
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    return { context, page };
  };
  // A game may load itself again when a new build takes over on its front page (Rooftops), which cuts a visit short.
  const visit = async (page) => { await page.goto(base).catch(() => page.goto(base)); await page.waitForTimeout(500); return page.evaluate(seen); };
  const expect = (what, got, builds) => {
    const ok = got.builds === builds && got.drawn;
    if (!ok) failed++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${app}, ${what}: ${got.builds || 'nothing'}${got.drawn ? '' : ', an empty page'}`);
  };
  try {
    let { context, page } = await start();
    dir = v2;
    expect('the first visit after a release', await visit(page), 'v2');
    await context.close();

    // A page that is open, or still opening, when the new build takes over must not get that build's files.
    ({ context, page } = await start());
    await page.reload(); // now the worker opened it
    dir = v2;
    const late = await page.evaluate(async () => {
      const taken = new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }));
      (await navigator.serviceWorker.getRegistration()).update();
      await taken;
      return fetch('/family.css').then((r) => r.text());
    }).catch((e) => { if (RELOADS.includes(app)) return ''; throw e; });
    if (!RELOADS.includes(app)) expect('a page left open through a release', { builds: ['v1', 'v2'].filter((v) => late.includes(`--build-${v}`)).join('+'), drawn: true }, 'v1');
    expect('its next visit', await visit(page), 'v2');
    await context.close();

    ({ context, page } = await start());
    dir = v2; failing = true;
    expect('a release whose scripts fail to arrive', await visit(page), 'v1');
    expect('the visit after that', await visit(page), 'v1');
    failing = false;
    await visit(page); await page.waitForTimeout(1500); // a slow machine may need this visit to fetch it
    await gone();
    expect('once it arrived, with no connection', await visit(page), 'v2');
    await listen(port);
    await context.close();
  } catch (e) { failed++; console.log(`FAIL ${app}: ${e.message.split('\n')[0]}`); if (!server.listening) await listen(port); }
  for (const d of [v1, v2]) rmSync(d, { recursive: true, force: true });
}
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
