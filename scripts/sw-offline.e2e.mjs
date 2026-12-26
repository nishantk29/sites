// Browser proof of the offline policy (scripts/cache-policy.test.mjs, packages/game-kit/sw-core.js). Not part of `npm test`.
//   PW_DIR=/path/with/node_modules node scripts/sw-offline.e2e.mjs [game ...]     (default: hearts waystone; WebKit only)
//   SHOTS=/some/dir  also saves a 390-wide screenshot of the home screen while offline
// Per game, in WebKit at phone size: (1) load online so the service worker installs and precaches, (2) go offline (the
// server refuses connections), reload, expect the home screen and start a game, (3) a link that
// hangs (the server accepts and never answers): the cached page must be on screen in under 3.5 s.
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, extname } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const require = createRequire((process.env.PW_DIR || process.cwd()) + '/');
const { webkit } = require('playwright');
const games = process.argv.slice(2).length ? process.argv.slice(2) : ['hearts', 'waystone'];
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain' };

let mode = 'up'; // up | down (connection refused) | hang (accepted, never answered)
let pub;
const sockets = new Set();
const server = createServer((req, res) => {
  if (mode === 'hang') return; // never answer
  if (mode === 'down') return req.socket.destroy(); // Playwright's own offline switch fails every page load in WebKit
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  if (p.endsWith('.html') && p !== '/index.html') { res.writeHead(307, { location: p.slice(0, -5) }); return res.end(); } // like the asset server
  let file = join(pub, p);
  if (!existsSync(file) && existsSync(file + '.html')) file += '.html';
  if (!existsSync(file) || p.startsWith('/api/')) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'public, max-age=0, must-revalidate' });
  res.end(readFileSync(file));
});
server.on('connection', (s) => { sockets.add(s); s.on('close', () => sockets.delete(s)); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const base = `http://127.0.0.1:${port}`;
const cut = () => { for (const s of sockets) s.destroy(); };

let failed = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) failed++; };
const browser = await webkit.launch();

for (const g of games) {
  pub = join(ROOT, 'games', g, 'public');
  mode = 'up';
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(base + '/');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  const want = readFileSync(join(pub, 'sw.js'), 'utf8').split('const PRECACHE = [')[1].split('];')[0].match(/'[^']+'/g).length;
  let have = 0;
  for (let i = 0; i < 60 && have < want; i++) { have = await page.evaluate(async () => { const k = await caches.keys(); return k.length ? (await (await caches.open(k[0])).keys()).length : 0; }); if (have < want) await page.waitForTimeout(250); }
  check(have >= want, `${g}: precached ${have} of ${want} files while online`);

  // Offline.
  mode = 'down'; cut();
  await page.reload({ waitUntil: 'load' });
  const primary = page.locator('main button, main a.f-btn, main .f-btn').first();
  await primary.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
  check(await primary.isVisible(), `${g}: home screen renders offline after a reload (${(await primary.textContent().catch(() => '')).trim()})`);
  if (process.env.SHOTS) { mkdirSync(process.env.SHOTS, { recursive: true }); await page.screenshot({ path: join(process.env.SHOTS, `${g}-home-offline-390.png`) }); }
  const before = await page.evaluate(() => document.body.innerText);
  await primary.click();
  await page.waitForTimeout(1500);
  const after = await page.evaluate(() => document.body.innerText);
  const started = after !== before ? after.replace(/\s+/g, ' ').slice(0, 40) : '';
  const help = await page.goto(base + '/help', { waitUntil: 'load' }).then((r) => r && r.ok()).catch(() => false);
  check(Boolean(started) && !errors.length, `${g}: Start works offline, screen now "${started}" (${errors.length} page errors${errors[0] ? ': ' + errors[0] : ''})`);
  check(help, `${g}: /help renders offline`);

  // A link that hangs.
  mode = 'hang';
  const t0 = Date.now();
  await page.goto(base + '/', { waitUntil: 'commit', timeout: 20000 });
  await page.locator('main button, main a.f-btn, main .f-btn').first().waitFor({ state: 'visible', timeout: 20000 });
  const ms = Date.now() - t0;
  check(ms < 3500, `${g}: cached home on screen in ${ms} ms with a network that never answers`);
  await ctx.close();
}
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
