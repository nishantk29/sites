// Every page of every app, at a small iPhone, a large iPhone and a laptop, in Safari's engine: no line may stop while the
// next word would have fitted (rules and exemptions in scripts/line-stops.mjs); on the small iPhone, no text box or its
// button may sit behind the keyboard and nothing may stop a swipe scrolling the page (scripts/touch-check.mjs). The pages are read from each app's own
// public/ folder, so a new page cannot be left out, plus the worker-rendered pages the layout check lists; scripts/lines-pages.mjs adds screens that only a script draws.
//   PW_DIR=<dir with playwright> node scripts/lines-check.mjs [sites/<name> games/<name> ...]   (no names: every app)
//   PW_DIR=... node scripts/lines-check.mjs --live sites/<name> ...                              (the released pages)
// SHARD=i/n takes every n-th app. There is no list of known faults: any finding fails.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { startApp } from './start-app.mjs';
import { lineStops, HEADING_FULL } from './line-stops.mjs';
import { standInKeyboard, swipeHeld, hiddenByKeyboard, DRAGGED } from './touch-check.mjs';
import { extraPages } from './lines-pages.mjs';
import { pagesFor } from './layout-ci.mjs';
import { liveHost } from './layout-ci.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SIZES = [{ width: 375, height: 667, phone: true }, { width: 390, height: 844, phone: true }, { width: 430, height: 932, phone: true }, { width: 1280, height: 720, phone: false }];

export const allApps = () => ['games', 'sites'].flatMap((d) => fs.readdirSync(path.join(ROOT, d)).map((n) => `${d}/${n}`))
  .filter((a) => fs.existsSync(path.join(ROOT, a, 'wrangler.jsonc')));

// Every HTML file the app serves, as the address it is served at.
export function htmlPages(app, dir = path.join(ROOT, app, 'public'), at = '/') {
  if (!fs.existsSync(dir)) return at === '/' ? ['/'] : [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.isDirectory()) return /^(vendor|node_modules|ds|i18n)$/.test(e.name) ? [] : htmlPages(app, path.join(dir, e.name), `${at}${e.name}/`);
    if (!e.name.endsWith('.html') || /gallery|^offline/.test(e.name)) return [];
    return [e.name === 'index.html' ? at : `${at}${e.name.slice(0, -5)}`];
  });
}

export const pagesOf = async (app) => [...new Set([...htmlPages(app), ...pagesFor(app), ...(await extraPages(app))])];

async function checkApp(browser, app, base, pages) {
  const found = new Map();
  for (const size of SIZES) for (const simple of size.width === 375 ? [false, true] : [false]) {
    const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height }, isMobile: size.phone, hasTouch: size.phone, serviceWorkers: 'block', reducedMotion: 'reduce' });
    const touch = size.width === 375 && !simple;
    if (touch) await ctx.addInitScript(standInKeyboard, !process.env.NO_KEYBOARD_FIX);
    if (simple) await ctx.addInitScript(() => { try { localStorage.setItem('simple', 'on'); } catch { /* private mode */ } });
    if (/127\.0\.0\.1/.test(base)) {
      await ctx.route((u) => u.hostname !== '127.0.0.1', (r) => r.abort());
      await ctx.route('**/*', async (route) => { // WebKit upgrades 127.0.0.1 to https under a site's policy
        if (route.request().resourceType() !== 'document') return route.fallback();
        const res = await route.fetch(); const headers = res.headers();
        if (headers['content-security-policy']) headers['content-security-policy'] = headers['content-security-policy'].replace(/;?\s*upgrade-insecure-requests/, '');
        return route.fulfill({ response: res, headers });
      });
    }
    const page = await ctx.newPage();
    for (const at of pages) {
      const where = `${size.width}${simple ? ' simple' : ''}`;
      try {
        await page.goto('about:blank');
        await page.goto(base + at, { waitUntil: 'load', timeout: 30000 });
        await page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => {});
        await page.evaluate(() => document.fonts.ready.then(() => new Promise((r) => setTimeout(r, 250))));
        const add = (list, screen = '') => { for (const [kind, what] of list) {
          const key = `${at}${screen} | ${kind} | ${what}`;
          if (!found.has(key)) found.set(key, []);
          found.get(key).push(where);
        } };
        add(await page.evaluate(lineStops, HEADING_FULL));
        if (!touch) continue;
        add(await page.evaluate(swipeHeld, DRAGGED));
        add(await hiddenByKeyboard(page));
        // A game's name and room code are asked for on screens behind these buttons.
        for (const label of app.startsWith('games/') && at === '/' ? ['Host a game', 'Join a game', 'Play on one phone'] : []) {
          await page.goto('about:blank');
          await page.goto(base + at, { waitUntil: 'load', timeout: 30000 });
          const button = page.getByRole('button', { name: label, exact: true }).first();
          if (!(await button.isVisible().catch(() => false))) continue;
          await button.click();
          await page.waitForTimeout(600);
          add(await page.evaluate(lineStops, HEADING_FULL), ` > ${label}`);
          add(await hiddenByKeyboard(page), ` > ${label}`);
        }
      } catch (e) { found.set(`${at} | did not load | ${e.message.split('\n')[0]}`, [where]); }
    }
    await ctx.close();
  }
  return found;
}

async function main(args) {
  const live = args.includes('--live');
  args = args.filter((a) => a !== '--live');
  const [shard, shards] = (process.env.SHARD || '0/1').split('/').map(Number);
  const apps = (args.length ? args.filter((a) => fs.existsSync(path.join(ROOT, a, 'wrangler.jsonc'))) : allApps()).filter((_, n) => n % shards === shard);
  const pw = createRequire(path.join(process.env.PW_DIR || ROOT, 'x.js'))('playwright');
  const browser = await pw.webkit.launch(live && process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {});
  let failed = 0, faulty = 0, checked = 0;
  for (const app of apps) {
    let stop = () => {}, base;
    try {
      // A released app gets its front page only, so the check does not spend the day's free requests.
      if (live) { if (!liveHost(app)) continue; base = `https://${liveHost(app)}`; }
      else {
        const cwd = path.join(ROOT, app);
        if (JSON.parse(fs.readFileSync(path.join(cwd, 'package.json'), 'utf8')).scripts?.build) execFileSync('npm', ['run', 'build'], { cwd, stdio: 'ignore' });
        if (app.startsWith('sites/')) execFileSync('npm', ['run', 'sync-ds'], { cwd: ROOT, stdio: 'ignore' });
        ({ base, stop } = await startApp(cwd));
      }
      const pages = live ? ['/'] : await pagesOf(app);
      const found = await checkApp(browser, app, base, pages);
      checked += pages.length;
      faulty += new Set([...found.keys()].map((k) => k.split(' | ')[0])).size;
      failed += found.size;
      console.log(`== ${app}: ${pages.length} pages, ${found.size} faults`);
      for (const [key, wheres] of found) console.log(`::error title=Lines ${app}::${key} (${wheres.join(', ')})`);
    } catch (e) { console.log(`::error title=Lines::${app}: ${e.message.split('\n')[0]}`); failed++; } finally { stop(); }
  }
  await browser.close();
  console.log(`\n${checked} pages checked, ${faulty} with a line that stops early, ${failed} faults.`);
  return failed ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(await main(process.argv.slice(2)));
