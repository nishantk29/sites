// Computed-style guard for the "no resting shadow" rule (scripts/no-resting-shadow.mjs): starts every app with `wrangler dev --local`,
// loads every route (scripts/impeccable-pages.json, else the games' standard pages and a 404), and in Chromium AND WebKit, at 390 and
// 1280 wide, light and dark, fails if any element or ::before/::after has a box-shadow that is not none, an inset underline or a
// spread-only ring. Elements that are hidden (display:none sheets, toasts, popovers in the page's HTML) count too. On each app's home
// page it also opens the app's own buttons one by one (host, one phone, menus) and scans what they render.
//   node scripts/no-resting-shadow.e2e.mjs [games/two-truths sites/reelmap ...]     default: every app
// Env: PW_DIR (folder with playwright installed), PW_CHROMIUM (Chromium-family binary, for example Brave), SHADOW_ENGINES (default chromium,webkit),
//      SHADOW_CLICKS (buttons opened per app home page, default 14), SHARD=i/n (every n-th app from i), SHADOW_FULL=1 (all four viewport/scheme combinations; default 390 light + 1280 dark)
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { computedAllowed, layersOf } from './no-resting-shadow.mjs';
import { reporter } from './ci-report.mjs';
import { sameness } from './design-scope.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pw = createRequire((process.env.PW_DIR || ROOT) + '/')('playwright');
const PAGES = JSON.parse(fs.readFileSync(new URL('./impeccable-pages.json', import.meta.url), 'utf8'));
const ENGINES = (process.env.SHADOW_ENGINES || 'chromium,webkit').split(',');
const CLICKS = +(process.env.SHADOW_CLICKS ?? 14);
const COMBOS = process.env.SHADOW_FULL === '1'
  ? [[390, 844, 'light'], [390, 844, 'dark'], [1280, 800, 'light'], [1280, 800, 'dark']]
  : [[390, 844, 'light'], [1280, 800, 'dark']];
const GAME_PAGES = ['/', '/help', '/credits', '/nope-404'];

const apps = process.argv.slice(2).filter((a) => !a.startsWith('-'));
const all = [...fs.readdirSync(path.join(ROOT, 'games')).map((g) => `games/${g}`), ...fs.readdirSync(path.join(ROOT, 'sites')).map((s) => `sites/${s}`)]
  .filter((a) => fs.existsSync(path.join(ROOT, a, 'wrangler.jsonc')));
// SHARD=i/n runs every n-th app starting at i (CI runs two shards in parallel)
const [shardI, shardN] = (process.env.SHARD || '0/1').split('/').map(Number);
// A style rule of the Game Night family (scripts/design-scope.json): sites are exempt.
const todo = (apps.length ? apps : all).filter(sameness).filter((_, i) => i % shardN === shardI);

const freePort = () => new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });
async function startApp(app) {
  const port = await freePort();
  const child = spawn('npx', ['wrangler', 'dev', '--local', '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', String(await freePort())], { cwd: path.join(ROOT, app), stdio: 'ignore', detached: true });
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 160; i++) { try { await fetch(base + '/'); return { base, stop: () => { try { process.kill(-child.pid); } catch {} } }; } catch { await new Promise((r) => setTimeout(r, 500)); } }
  try { process.kill(-child.pid); } catch {}
  throw new Error('wrangler dev did not start in 80 seconds');
}

// every element's and pseudo-element's computed shadow that is a drop shadow
const SCAN = () => {
  const bad = []; const seen = new Set();
  const ok = window.__computedAllowed;
  const name = (el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + [...el.classList].slice(0, 3).map((c) => '.' + c).join('');
  for (const el of document.querySelectorAll('*')) {
    for (const pseudo of [null, '::before', '::after']) {
      const v = getComputedStyle(el, pseudo).boxShadow;
      if (v && v !== 'none' && !ok(v)) { const k = name(el) + (pseudo || '') + v; if (!seen.has(k)) { seen.add(k); bad.push(name(el) + (pseudo || '') + ' => ' + v); } }
    }
  }
  return bad;
};

async function scan(page, where, fails) {
  await page.mouse.move(0, 0); // nothing hovered or pressed: this is the rest state
  await page.waitForTimeout(250);
  // On a busy machine a hover shadow can still be fading then, so let every transition end before calling anything resting.
  await page.evaluate(() => Promise.race([Promise.allSettled(document.getAnimations().filter((a) => a instanceof CSSTransition).map((a) => a.finished)), new Promise((r) => setTimeout(r, 3000))]));
  const bad = await page.evaluate(SCAN);
  for (const b of bad) fails.push(`${where}: ${b}`);
}

let failures = 0; const summary = [];
const rep = reporter('No resting shadow', { docs: 'a box may have a shadow only on hover or press (scripts/no-resting-shadow.mjs)' });
const cmd = (app) => `PW_DIR=<playwright dir> node scripts/no-resting-shadow.e2e.mjs ${app}`;
const launched = {};
for (const e of ENGINES) launched[e] = await pw[e].launch(e === 'chromium' && process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
for (const app of todo) {
  console.log(`# ${app}`);
  let server;
  try { server = await startApp(app); } catch (e) { rep.fail(app, `could not start the app: ${e.message}`, cmd(app)); failures++; continue; }
  const routes = PAGES[app] || GAME_PAGES; const fails = []; let pagesScanned = 0, clicked = 0;
  try {
    for (const engine of ENGINES) {
      for (const [w, h, scheme] of COMBOS) {
        const ctx = await launched[engine].newContext({ viewport: { width: w, height: h }, colorScheme: scheme, serviceWorkers: 'block' });
        await ctx.addInitScript(`window.__computedAllowed = (() => { ${layersOf.toString()}; return ${computedAllowed.toString()}; })()`);
        const page = await ctx.newPage();
        for (const route of routes) {
          await page.goto(server.base + route, { waitUntil: 'load' }).catch(() => {});
          await scan(page, `${engine} ${w} ${scheme} ${route}`, fails); pagesScanned++;
        }
        // open the app's own controls on its home page and scan what they render
        const n = Math.min(CLICKS, await (async () => { await page.goto(server.base + routes[0], { waitUntil: 'load' }).catch((e) => fails.push(`${engine} ${w} ${scheme} ${routes[0]}: the home page did not finish loading (${String(e.message).split('\n')[0]})`)); return page.locator('button:visible, summary:visible, [role=button]:visible').count(); })());
        for (let i = 0; i < n; i++) {
          await page.goto(server.base + routes[0], { waitUntil: 'load' }).catch(() => {});
          const btn = page.locator('button:visible, summary:visible, [role=button]:visible').nth(i);
          const label = (await btn.innerText().catch(() => '')).trim().slice(0, 24);
          if (/delete|erase|reset all/i.test(label)) continue;
          try { await btn.click({ timeout: 1500 }); } catch { continue; }
          clicked++; await scan(page, `${engine} ${w} ${scheme} ${routes[0]} after "${label || 'button ' + i}"`, fails);
        }
        await ctx.close();
      }
    }
  } finally { server.stop(); }
  const uniq = [...new Set(fails)];
  summary.push(`${app}: ${pagesScanned} page loads, ${clicked} opened states, ${uniq.length ? uniq.length + ' RESTING SHADOWS' : 'clean'}`);
  for (const f of uniq.slice(0, 40)) { const i = f.indexOf(': '); rep.fail(`${app} ${i > 0 ? f.slice(0, i) : ''}`.trim(), i > 0 ? f.slice(i + 2) : f, cmd(app)); }
  if (uniq.length) failures++;
}
for (const e of ENGINES) await launched[e].close();
console.log(summary.join('\n'));
rep.done(summary.join('  \n'));
process.exit(failures ? 1 : 0);
