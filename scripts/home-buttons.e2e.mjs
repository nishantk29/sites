// A tap on a game's first button always does something, also where the browser refuses storage (owner report 2026-12-25:
// "I can't start a new game", nothing happened on tap). With storage blocked, just reading localStorage throws; one such
// read outside a try killed the setup screen, and with it the Start button, without a word. The tap is a real touch at the
// button's place on a small iPhone's screen, so a covered button fails too.
// The same goes for the extras a browser inside another app may refuse or never answer: history, full screen, sound, screen
// lock, view transitions, service workers (owner report 2026-12-26: Play moved nothing on until a reload). There the tap
// must also run to its end: a game that shows its board and then stops on an error is as stuck as a dead button.
// And when all else fails, the safety net (packages/game-kit/trace.js) must catch the player: a tap the game never answers, or
// a picture that stays frozen, ends in a reload that presses the button again; if that is lost too, in a message, not a loop.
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
// refused: every extra throws or rejects. silent: every extra takes the call and never answers.
const noExtras = (how) => {
  const refuse = () => { throw new DOMException('Refused.', 'SecurityError'); };
  const act = how === 'refused' ? { now: refuse, later: () => Promise.reject(new DOMException('Refused.', 'NotAllowedError')) }
    : { now: () => {}, later: () => new Promise(() => {}) };
  const set = (on, name, value) => { if (on) Object.defineProperty(on, name, { configurable: true, value }); };
  for (const name of ['pushState', 'replaceState', 'go', 'back']) set(History.prototype, name, act.now);
  for (const name of ['requestFullscreen', 'webkitRequestFullscreen']) set(Element.prototype, name, act.later);
  for (const name of ['play', 'load']) set(HTMLMediaElement.prototype, name, name === 'play' ? act.later : act.now);
  for (const AC of [window.AudioContext, window.webkitAudioContext]) for (const name of ['resume', 'suspend', 'close']) set(AC?.prototype, name, act.later);
  if (how === 'refused') for (const name of ['AudioContext', 'webkitAudioContext']) set(window, name, function AudioContext() { refuse(); });
  set(window.ScreenOrientation?.prototype, 'lock', act.later);
  set(navigator, 'wakeLock', { request: act.later });
  set(navigator, 'vibrate', act.now);
  set(navigator, 'serviceWorker', { register: act.later, ready: new Promise(() => {}), getRegistration: act.later, controller: null, addEventListener() {} });
  delete Document.prototype.startViewTransition;
};
// Broken until the page is loaded again, as on the owner's phone. lost: the game never hears the tap (dead: not after the reload either). frozen: nothing is drawn.
const brokenOnce = (how) => {
  if (how !== 'dead' && sessionStorage.getItem('test:broken')) return;
  addEventListener('DOMContentLoaded', () => document.body.addEventListener('click', (e) => {
    if (how !== 'frozen' && e.target.textContent !== 'Load again') e.stopImmediatePropagation(); else window.requestAnimationFrame = () => 0;
    sessionStorage.setItem('test:broken', '1');
  }, true));
};
// Notes when a game starts to build its picture before the screen the tap asked for has been drawn: on a slow phone the old
// screen stays up all that time and Play looks dead (On the Hour took over 8 s on a slow machine, 2026-12-26).
const watchOrder = () => {
  let waiting = false;
  addEventListener('click', () => { waiting = true; requestAnimationFrame(() => setTimeout(() => { waiting = false; })); }, true);
  const real = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function getContext(kind, ...rest) {
    if (waiting && /webgl/.test(kind)) window.builtTooSoon = true;
    return real.call(this, kind, ...rest);
  };
};
// What a player would call "something happened": another page, other words, a sheet, or the page moved.
const look = () => `${location.href} ${scrollY} ${document.querySelectorAll('dialog[open]').length} ${(document.querySelector('main')?.innerText ?? '').replace(/\s+/g, ' ')}`;

const games = fs.readdirSync(path.join(ROOT, 'games')).map((g) => `games/${g}`).filter((g) => fs.existsSync(path.join(ROOT, g, 'public/index.html')));
const asked = process.argv.slice(2).map((a) => a.replace(/\/$/, ''));
const apps = games.filter((a) => !asked.length || asked.includes(a));
let failed = 0;

for (const engine of (process.env.BROWSERS || 'chromium,webkit').split(',')) {
  const browser = await pw[engine].launch();
  const check = async (app, missing) => {
    const blocked = missing === 'storage blocked';
    const srv = await serve(path.join(ROOT, app, 'public'));
    const context = await browser.newContext({ viewport: { width: 375, height: 548 }, hasTouch: true, serviceWorkers: 'block' });
    const page = await context.newPage();
    let error = '';
    page.on('pageerror', (e) => { error ||= e.message; });
    const net = /^(tap|picture) /.test(missing);
    if (!net) await page.addInitScript(watchOrder);
    if (blocked) await page.addInitScript(blockStorage);
    else if (net) await page.addInitScript(brokenOnce, missing.split(' ')[1]);
    else if (missing) await page.addInitScript(noExtras, missing.split(' ')[1]);
    await page.goto(`http://127.0.0.1:${srv.address().port}/`);
    let why = '';
    const found = await page.waitForSelector('.f-home', { timeout: 5000 }).then(() => true).catch(() => false);
    // A game without the shared home has nothing to tap here; one that only loses its home without storage is broken.
    if (!found && error) why = 'the home screen is missing';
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
        const again = net && page.waitForEvent('load', { timeout: 30000 }).then(() => true).catch(() => false);
        await page.touchscreen.tap(at.x, at.y);
        if (missing === 'tap dead') {
          if (!(await again)) why = 'the page is not loaded again';
          else if (!(await page.waitForSelector('#gk-stuck', { timeout: 15000 }).catch(() => null))) why = 'a second lost tap says nothing';
          else if (await page.waitForEvent('load', { timeout: 5000 }).catch(() => null)) why = 'it goes on loading by itself';
        } else if (net && !(await again)) why = 'the page is not loaded again';
        const moved = await page.waitForFunction(({ fn, before }) => (0, eval)(`(${fn})()`) !== before, { fn: String(look), before }, { timeout: 30000 }).then(() => true).catch(() => false);
        if (why || missing === 'tap dead') { /* already judged */ } else if (!moved) why = `a tap on "${at.label}" does nothing`;
        else if (await page.evaluate(() => window.builtTooSoon)) why = `a tap on "${at.label}" builds the picture before showing the next screen`;
        else if (missing) {
          await page.waitForTimeout(700); // what follows the tap: the map, the sound, the first frame
          if (error) why = `a tap on "${at.label}" stops on an error`;
        }
      }
    }
    if (why) failed += 1;
    console.log(`${why ? 'FAIL   ' : found ? 'ok     ' : 'skipped'} ${engine} ${app}${missing ? `, ${missing}` : ''}${why ? `: ${why} ${error}` : ''}`);
    await context.close();
    srv.close();
  };
  const jobs = apps.flatMap((app) => ['', 'storage blocked', 'extras refused', 'extras silent', 'tap lost', 'tap dead', 'picture frozen'].map((missing) => [app, missing]));
  await Promise.all([0, 1, 2].map(async () => { for (let j; (j = jobs.shift());) await check(...j); }));
  await browser.close();
}
process.exit(failed ? 1 : 0);
