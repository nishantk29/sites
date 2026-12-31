// The button a first-time visitor needs is on the first screen of a small iPhone with Safari's bars showing (375x548),
// and nothing lies on top of it (owner ask 2026-12-24). Nothing is clicked: an automated click scrolls to a button by
// itself, which is how a play button below the screen reached the live site.
//   node scripts/first-screen.e2e.mjs [games/hearts ...]     default: every game with a home screen, plus SITES
// Apps listed in scripts/first-screen-known.json only warn. The list may only shrink. Env: PW_DIR, BROWSERS=chromium,webkit.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire((process.env.PW_DIR || ROOT) + '/');
const pw = require('playwright');
// Sites served straight from public/. A new one goes here with its main button.
const SITES = { 'sites/battles': '.nk-btn--primary', 'sites/over-the-line': '.nk-btn--primary' };
const GAME = '.f-home__actions button, .f-home__actions a, .f-home__continue';
const KNOWN = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/first-screen-known.json'), 'utf8'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };

const serve = (root) => new Promise((resolve) => {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(root, p);
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  }).listen(0, '127.0.0.1', () => resolve(srv));
});

const games = fs.readdirSync(path.join(ROOT, 'games')).map((g) => `games/${g}`).filter((g) => fs.existsSync(path.join(ROOT, g, 'public/index.html')));
const asked = process.argv.slice(2).map((a) => a.replace(/\/$/, ''));
const apps = [...games, ...Object.keys(SITES)].filter((a) => !asked.length || asked.includes(a));
let failed = 0;

for (const engine of (process.env.BROWSERS || 'chromium,webkit').split(',')) {
  const browser = await pw[engine].launch();
  for (const app of apps) {
    const srv = await serve(path.join(ROOT, app, 'public'));
    const context = await browser.newContext({ viewport: { width: 375, height: 548 }, serviceWorkers: 'block' });
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:${srv.address().port}/`);
    const selector = SITES[app] || GAME;
    const found = await page.waitForSelector(SITES[app] || '.f-home', { timeout: 5000 }).then(() => true).catch(() => false);
    let why = '';
    if (found) {
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(300);
      why = await page.evaluate((sel) => {
        const el = [...document.querySelectorAll(sel)].find((e) => e.checkVisibility());
        if (!el) return 'has no main button';
        const r = el.getBoundingClientRect();
        if (r.bottom > innerHeight + 1) return `main button ends at ${Math.round(r.bottom)}px, the screen at ${innerHeight}px`;
        const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return top && (el === top || el.contains(top)) ? '' : `main button is covered by ${top?.tagName.toLowerCase()}.${top?.className}`;
      }, selector);
    } else if (SITES[app]) why = `nothing matches ${selector}`;
    // A game without the shared home screen has nothing to check here.
    if (why && KNOWN[app]) console.log(`known  ${engine} ${app}: ${why} (${KNOWN[app]})`);
    else if (why) { console.log(`FAIL   ${engine} ${app}: ${why}`); failed += 1; }
    else console.log(`${found ? 'ok    ' : 'skipped'} ${engine} ${app}`);
    await context.close();
    srv.close();
  }
  // Phone Help in simple mode: Next under the first step, on the same small iPhone and on an ordinary one.
  if (!asked.length || asked.includes('sites/phone-help')) {
    const srv = await serve(path.join(ROOT, 'sites/phone-help/public'));
    for (const [width, height] of [[375, 548], [390, 664]]) {
      const context = await browser.newContext({ viewport: { width, height }, serviceWorkers: 'block', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile' });
      await context.addInitScript(() => localStorage.setItem('simple', '1'));
      const page = await context.newPage();
      await page.goto(`http://127.0.0.1:${srv.address().port}/#ring`);
      await page.waitForSelector('.bar.moves .big', { state: 'attached', timeout: 10000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(600);
      const bottom = await page.evaluate(() => Math.round([...document.querySelectorAll('.bar.moves .big')].find((e) => e.checkVisibility()).getBoundingClientRect().bottom));
      const why = bottom > height + 1 ? `Next ends at ${bottom}px, the screen at ${height}px` : '';
      console.log(`${why ? 'FAIL ' : 'ok   '} ${engine} sites/phone-help simple mode ${width}x${height}${why && ': ' + why}`);
      if (why) failed++;
      await context.close();
    }
    // The pause button never lies on a picture: every step of every answer, plain and in simple mode, and in a language read
    // from the right. In simple mode the ring round the thing to press is whole as well.
    for (const [simple, phone, lang] of [['0', 'iphone', 'en'], ['1', 'samsung', 'en'], ['0', 'google', 'ar']]) {
      const context = await browser.newContext({ viewport: { width: 360, height: 640 }, serviceWorkers: 'block', reducedMotion: 'reduce' });
      await context.addInitScript(([a, b]) => { localStorage.setItem('simple', a); localStorage.setItem('phone', b); }, [simple, phone]);
      const page = await context.newPage(), broken = [];
      page.on('pageerror', (e) => broken.push(e.message));
      await page.goto(`http://127.0.0.1:${srv.address().port}/?lang=${lang}#ring`);
      await page.waitForSelector('.trail .film', { state: 'attached', timeout: 10000 });
      const { seen, hits } = await page.evaluate(async (easy) => {
        const { FIXES } = await import('./js/fixes.js'), hits = [], wait = () => new Promise((r) => { setTimeout(r, 0); }); let seen = 0;
        for (const id of [...Object.keys(FIXES), 'ask', 'told']) for (let i = 1; i < 20; i++) {
          location.hash = id + (i > 1 ? `-${i}` : ''); await wait(); await wait();
          if (i > Math.max(1, document.querySelectorAll('.trail li').length)) break;
          const stage = document.querySelector('main .stage'), b = stage?.querySelector('.film'); if (!b || stage.hidden) continue;
          await new Promise(requestAnimationFrame); seen++;
          const q = b.getBoundingClientRect(), svg = stage.querySelector('svg'), v = svg.getBoundingClientRect(), loop = svg.querySelector('path[data-loop]'), o = loop?.getBoundingClientRect();
          const under = (r) => Math.min(r.right, v.right, q.right) - Math.max(r.left, v.left, q.left) > 1 && Math.min(r.bottom, v.bottom, q.bottom) - Math.max(r.top, v.top, q.top) > 1;
          if ([...svg.querySelectorAll('[data-phone] > path, [data-card] :is(path, rect, circle, text), [data-part] :is(path, rect, circle, text), [data-hold] :is(path, circle)')].some((e) => !e.closest('[data-hand], [opacity="0"], [opacity="0.00"]') && under(e.getBoundingClientRect()))) hits.push(`${id}-${i} covered`);
          if (easy && +loop?.getAttribute('opacity') > 0 && (o.top < v.top - 6 || o.bottom > v.bottom + 6)) hits.push(`${id}-${i} press cut off`);
        }
        return { seen, hits };
      }, simple === '1');
      const why = broken.length ? broken[0] : seen < 300 ? `only ${seen} pictures seen` : hits.length ? `${hits.length} of ${seen} pictures: ${hits.slice(0, 5).join(', ')}` : '';
      console.log(`${why ? 'FAIL ' : 'ok   '} ${engine} sites/phone-help pause button, ${phone}${simple === '1' ? ', simple mode' : ''}, ${lang}: ${why || `clear of all ${seen} pictures`}`);
      if (why) failed++;
      await context.close();
    }
    srv.close();
  }
  await browser.close();
}
process.exit(failed ? 1 : 0);
