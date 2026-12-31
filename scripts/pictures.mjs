// iPhone pictures of every page type (scripts/page-types.json) a change alters, beside the released ones, so that
// somebody looks before it goes out (owner, 2026-12-31). "Released" is the base commit, started the same way.
//   PW_DIR=<dir with playwright> node scripts/pictures.mjs [--base origin/main] [--out DIR] games/<name> sites/<name> [...]
// Writes one picture for each changed page type (released on the left, new on the right) and changed.txt, their names.
// A page type that looks the same is skipped, so the list is only what the change touched.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { startApp } from './start-app.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/page-types.json'), 'utf8'));
export const typesFor = (app, types = TYPES) => types[app] || types[app.split('/')[0]];

// The apps whose looks a list of changed files could alter: an app's own files, or every app when shared code changed.
// Tests and write-ups alter nothing anyone sees.
export function lookApps(files, apps) {
  const seen = files.filter((f) => !/(^|\/)(test|tests|e2e|docs)\/|\.md$|\.test\.[a-z]+$/.test(f));
  return seen.some((f) => f.startsWith('packages/')) ? apps : apps.filter((a) => seen.some((f) => f.startsWith(`${a}/`)));
}

const PHONE = { width: 390, height: 664 };
const KEYBOARD = 300;

// The same day and the same dice every time, so that only the change makes two pictures differ.
function steady() {
  let n = 1;
  window.__dice = () => { n = 1; }; // thrown again before each tap, however many times the page has thrown them by then
  Math.random = () => (n = (n * 16807) % 2147483647) / 2147483647;
  crypto.getRandomValues = (a) => { for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 2 ** 32); return a; };
  crypto.randomUUID = () => '00000000-0000-4000-8000-000000000000';
}

async function shoot(browser, base, type) {
  const ctx = await browser.newContext({ viewport: PHONE, isMobile: true, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: 'block', reducedMotion: 'reduce', timezoneId: 'America/New_York' });
  try {
    await ctx.clock.setFixedTime(new Date('2027-01-15T12:00:00-05:00'));
    await ctx.addInitScript(steady);
    if (type.simple) await ctx.addInitScript(() => { try { localStorage.setItem('simple', 'on'); } catch { /* private mode */ } });
    await ctx.route((u) => u.hostname !== '127.0.0.1', (r) => r.abort());
    await ctx.route('**/*', async (route) => { // WebKit upgrades 127.0.0.1 to https under a site's policy
      if (route.request().resourceType() !== 'document') return route.fallback();
      const res = await route.fetch().catch(() => null);
      if (!res) return route.abort(); // the local server has gone; the page load fails and is tried again
      const headers = res.headers();
      if (headers['content-security-policy']) headers['content-security-policy'] = headers['content-security-policy'].replace(/;?\s*upgrade-insecure-requests/, '');
      return route.fulfill({ response: res, headers });
    });
    const page = await ctx.newPage();
    await page.goto(base + type.path, { waitUntil: 'load', timeout: 30000 });
    await page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => {});
    for (const step of type.steps || []) {
      const at = step.button ? page.getByRole('button', { name: step.button, exact: true }) : page.locator(step.click || step.type);
      if (!(await at.first().isVisible().catch(() => false))) return null; // this app has no such screen
      await page.evaluate(() => window.__dice());
      if (step.type) await at.first().fill(step.text); else await at.first().click();
      await page.waitForTimeout(500);
    }
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(700);
    // What the keyboard leaves in sight.
    const options = { animations: 'disabled', ...(type.keyboard && { clip: { x: 0, y: 0, width: PHONE.width, height: PHONE.height - KEYBOARD } }) };
    const shown = await page.screenshot(options);
    // A moving part (live trains on a map) is shown but not compared, or the page would look changed every time.
    const compared = type.moving ? await page.screenshot({ ...options, mask: [page.locator(type.moving)] }) : shown;
    return { shown, compared };
  } finally { await ctx.close(); }
}

// Returns '' when the two look the same, else the two side by side.
async function beside(page, before, after) {
  if (before && after) {
    const where = await differ(page, before.compared, after.compared);
    if (!where) return '';
    console.log(`differs: ${where}`);
  } else if (!before && !after) return '';
  const url = (png) => (png ? `data:image/png;base64,${png.toString('base64')}` : '');
  await page.setContent('<style>body{margin:0;background:#c00;font:28px sans-serif;color:#fff}figure{margin:0}main{display:flex;gap:16px;width:max-content;align-items:start}img{width:390px;display:block}</style><main></main>');
  await page.evaluate(async (srcs) => {
    for (const [n, src] of srcs.entries()) {
      const f = document.createElement('figure'); f.append(n ? 'New' : 'Released');
      if (src) { const i = new Image(); i.src = src; await i.decode(); f.append(i); } else f.append(': no such screen');
      document.querySelector('main').append(f);
    }
  }, [url(before?.shown), url(after?.shown)]);
  return page.locator('main').screenshot();
}

function differ(page, a, b) {
  return page.evaluate(async (srcs) => {
    const [x, y] = await Promise.all(srcs.map(async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; }));
    if (x.width !== y.width || x.height !== y.height) return true;
    const data = (i) => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; };
    const d = data(x), e = data(y);
    const box = [x.width, x.height, 0, 0];
    let off = 0;
    for (let k = 0; k < d.length; k += 4) {
      if (Math.abs(d[k] - e[k]) + Math.abs(d[k + 1] - e[k + 1]) + Math.abs(d[k + 2] - e[k + 2]) <= 24) continue;
      off++;
      const px = (k / 4) % x.width, py = Math.floor(k / 4 / x.width);
      box[0] = Math.min(box[0], px); box[1] = Math.min(box[1], py); box[2] = Math.max(box[2], px); box[3] = Math.max(box[3], py);
    }
    // a stray anti-aliased dot is not a change
    return off >= 40 && `${off} dots, from ${box[0] / 2},${box[1] / 2} to ${box[2] / 2},${box[3] / 2}`;
  }, [a, b].map((png) => `data:image/png;base64,${png.toString('base64')}`));
}

// The app built and served from one copy of the repo, the way a release builds it.
async function serve(root, app) {
  const cwd = path.join(root, app);
  if (!fs.existsSync(path.join(cwd, 'wrangler.jsonc'))) return null;
  try {
    if (JSON.parse(fs.readFileSync(path.join(cwd, 'package.json'), 'utf8')).scripts?.build) execFileSync('npm', ['run', 'build'], { cwd, stdio: 'ignore' });
    if (app.startsWith('sites/')) execFileSync('npm', ['run', 'sync-ds'], { cwd: root, stdio: 'ignore' });
    return await startApp(cwd);
  } catch (e) { console.log(`${app} did not start at ${root === ROOT ? 'the new' : 'the released'} version: ${e.message.split('\n')[0]}`); return null; }
}

// A second copy of the repo at the released commit, borrowing this one's installed packages.
function releasedCopy(base, apps) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'released-'));
  execFileSync('git', ['worktree', 'add', '--detach', dir, base], { cwd: ROOT, stdio: 'ignore' });
  for (const at of ['', ...apps]) {
    const mine = path.join(ROOT, at, 'node_modules'), theirs = path.join(dir, at, 'node_modules');
    if (fs.existsSync(mine) && fs.existsSync(path.dirname(theirs))) fs.symlinkSync(mine, theirs);
  }
  return { dir, remove: () => execFileSync('git', ['worktree', 'remove', '--force', dir], { cwd: ROOT, stdio: 'ignore' }) };
}

async function main(args) {
  const take = (flag, or) => { const i = args.indexOf(flag); return i < 0 ? or : args.splice(i, 2)[1]; };
  const out = path.resolve(take('--out', 'pictures')), base = take('--base', 'origin/main');
  const touched = execFileSync('git', ['diff', '--name-only', `${base}...HEAD`], { cwd: ROOT }).toString() + execFileSync('git', ['diff', '--name-only', 'HEAD'], { cwd: ROOT }).toString();
  const apps = lookApps(touched.split('\n'), args.filter((a) => fs.existsSync(path.join(ROOT, a, 'wrangler.jsonc'))));
  fs.mkdirSync(out, { recursive: true });
  const changed = [];
  const released = releasedCopy(base, apps);
  const pw = createRequire(path.join(process.env.PW_DIR || ROOT, 'x.js'))('playwright');
  const browser = await pw.webkit.launch();
  const sheet = await (await browser.newContext({ deviceScaleFactor: 2 })).newPage();
  let failed = 0;
  try {
    for (const app of apps) {
      const roots = { now: ROOT, was: released.dir }, up = {};
      for (const side of ['now', 'was']) up[side] = await serve(roots[side], app);
      // A local server now and then drops on a CI runner, so a picture that fails gets one more go with a new one.
      const picture = async (side, type) => {
        if (!up[side]) return null;
        try { return await shoot(browser, up[side].base, type); } catch (e) {
          console.log(`${app}:${type.name}: ${e.message.split('\n')[0]} (trying again)`);
          up[side].stop(); up[side] = await serve(roots[side], app);
          return up[side] ? shoot(browser, up[side].base, type) : null;
        }
      };
      try {
        if (!up.now) { failed++; continue; }
        for (const type of typesFor(app)) {
          const id = `${app}:${type.name}`;
          const after = await picture('now', type).catch((e) => { console.log(`::error title=Pictures::${id}: ${e.message.split('\n')[0]}`); failed++; return null; });
          // The released page is taken twice. A page that moves by itself looks like one of the two; a real change like neither.
          let pair = '';
          for (let go = 0; go < 2; go++) {
            const before = await picture('was', type).catch(() => null);
            pair = await beside(sheet, before, after);
            if (!pair) break;
          }
          if (!pair) continue;
          fs.writeFileSync(path.join(out, `${id.replace(/[/:]/g, '--')}.png`), pair);
          changed.push(id);
        }
      } finally { up.now?.stop(); up.was?.stop(); }
    }
  } finally { await browser.close(); released.remove(); }
  fs.writeFileSync(path.join(out, 'changed.txt'), changed.map((c) => `${c}\n`).join(''));
  console.log(`\n${changed.length} page types look different. Pictures in ${out}:\n${changed.join('\n')}`);
  return failed ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(await main(process.argv.slice(2)));
