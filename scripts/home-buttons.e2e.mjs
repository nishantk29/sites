// A tap on a game's first button always does something, also where the browser refuses storage (owner report 2026-12-25:
// "I can't start a new game", nothing happened on tap). With storage blocked, just reading localStorage throws; one such
// read outside a try killed the setup screen, and with it the Start button, without a word. The tap is a real touch at the
// button's place on a small iPhone's screen, so a covered button fails too.
//   node scripts/home-buttons.e2e.mjs [games/hearts ...]     default: every game with a home screen
// Env: PW_DIR, BROWSERS=chromium,webkit.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pw = createRequire((process.env.PW_DIR || ROOT) + '/')('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };

const serve = (root) => new Promise((resolve) => {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    let f = path.join(root, p);
    if (!fs.existsSync(f) && fs.existsSync(`${f}.html`)) f += '.html';
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  }).listen(0, '127.0.0.1', () => resolve(srv));
});
const blockStorage = () => {
  const refuse = { get() { throw new DOMException('The operation is insecure.', 'SecurityError'); } };
  Object.defineProperty(window, 'localStorage', refuse);
  Object.defineProperty(window, 'sessionStorage', refuse);
};
// What a player would call "something happened": another page, other words, a sheet, or the page moved.
const look = () => `${location.href} ${scrollY} ${document.querySelectorAll('dialog[open]').length} ${document.querySelector('main')?.innerText ?? ''}`;

const games = fs.readdirSync(path.join(ROOT, 'games')).map((g) => `games/${g}`).filter((g) => fs.existsSync(path.join(ROOT, g, 'public/index.html')));
const asked = process.argv.slice(2).map((a) => a.replace(/\/$/, ''));
const apps = games.filter((a) => !asked.length || asked.includes(a));
let failed = 0;

for (const engine of (process.env.BROWSERS || 'chromium,webkit').split(',')) {
  const browser = await pw[engine].launch();
  const check = async (app, blocked) => {
    const srv = await serve(path.join(ROOT, app, 'public'));
    const context = await browser.newContext({ viewport: { width: 375, height: 548 }, hasTouch: true, serviceWorkers: 'block' });
    const page = await context.newPage();
    let error = '';
    page.on('pageerror', (e) => { error ||= e.message; });
    if (blocked) await page.addInitScript(blockStorage);
    await page.goto(`http://127.0.0.1:${srv.address().port}/`);
    let why = '';
    const found = await page.waitForSelector('.f-home', { timeout: 5000 }).then(() => true).catch(() => false);
    // A game without the shared home has nothing to tap here; one that only loses its home without storage is broken.
    if (!found && blocked && error) why = 'the home screen is missing';
    if (found) {
      await page.evaluate(() => document.fonts.ready);
      const at = await page.evaluate(() => {
        const el = [...document.querySelectorAll('.f-home__actions button, .f-home__actions a')].find((e) => e.checkVisibility());
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, label: el.innerText.trim() };
      });
      if (!at) why = 'has no main button';
      else {
        const before = await page.evaluate(look);
        await page.touchscreen.tap(at.x, at.y);
        const moved = await page.waitForFunction(({ fn, before }) => (0, eval)(`(${fn})()`) !== before, { fn: String(look), before }, { timeout: 8000 }).then(() => true).catch(() => false);
        if (!moved) why = `a tap on "${at.label}" does nothing`;
      }
    }
    if (why) failed += 1;
    console.log(`${why ? 'FAIL   ' : found ? 'ok     ' : 'skipped'} ${engine} ${app}${blocked ? ', storage blocked' : ''}${why ? `: ${why} ${error}` : ''}`);
    await context.close();
    srv.close();
  };
  const jobs = apps.flatMap((app) => [[app, false], [app, true]]);
  await Promise.all([0, 1, 2].map(async () => { for (let j; (j = jobs.shift());) await check(...j); }));
  await browser.close();
}
process.exit(failed ? 1 : 0);
