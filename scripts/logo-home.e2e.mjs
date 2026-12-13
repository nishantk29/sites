// Browser proof that the header logo goes to each game's HOME screen (Nishant: "clicking the logo doesn't take you to the
// main page"). Not part of `npm test` (it needs WebKit and wrangler). Run: node scripts/logo-home.e2e.mjs [game ...]
// For each game it serves the game with `wrangler dev`, opens it in WebKit at 390x844 and 1280x800, starts something (hosts a
// room, or starts a one-phone game), clicks the logo, answers the leave question if one appears, and expects the home
// screen again: the same action buttons as the first paint, no open sheet, the URL back at "/" with no route.
//   SHOTS=/some/dir  also saves a screenshot per step.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { webkit } = require('playwright');
const ROOT = join(import.meta.dirname, '..');
const GAMES = ['bluff-dice', 'brass-wallet', 'clue-board', 'code-breaker', 'council-night', 'eights-wild', 'imposter-night', 'last-letter', 'mafia-night', 'number-path', 'odd-card', 'property-deal', 'quest-night', 'rare-answer', 'table-questions', 'two-truths', 'whodunit-grid', 'word-ladder'];
const want = process.argv.slice(2);
const SHOTS = process.env.SHOTS;
const SIZES = [[390, 844], [1280, 800]];
const START = /^(host a game|host|new game|start new case|start game|start a game|play on this phone|play on one phone|pass the phone|play offline)/i;

async function serve(game, port) {
  const p = spawn('npx', ['wrangler', 'dev', '--port', String(port), '--ip', '127.0.0.1'], { cwd: join(ROOT, 'games', game), stdio: ['ignore', 'pipe', 'pipe'] });
  await new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error(`${game}: wrangler did not start`)), 150000);
    const on = (d) => { if (/Ready on/.test(String(d))) { clearTimeout(t); res(); } };
    p.stdout.on('data', on); p.stderr.on('data', on);
  });
  return p;
}

const BODY = 'body button:not(header *, footer *), body a:not(header *, footer *)';
const buttonsOf = (page) => page.$$eval(BODY, (els) => els.filter((e) => e.offsetParent).map((e) => (e.innerText || '').trim().replace(/\s+/g, ' ')).filter(Boolean));

async function scenario(browser, base, game, [w, h], mode) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(base, { waitUntil: 'networkidle' });
  const homeButtons = (await buttonsOf(page)).filter((t) => t.length < 40);
  const homeText = await page.locator('body').innerText();
  const shot = (n) => SHOTS && page.screenshot({ path: join(SHOTS, `logo-${game}-${w}-${mode}-${n}.png`) });
  await shot('1-home');
  // start something: the first start-like button on home (a one-phone game or a hosted room)
  const labels = await page.$$eval(BODY, (els) => els.filter((e) => e.offsetParent).map((e) => (e.innerText || '').trim().split('\n')[0].trim()));
  const pick = mode === 'room' ? labels.find((t) => /^host|everyone|phones/i.test(t)) : labels.find((t) => START.test(t) && !/^host/i.test(t));
  if (!pick) { await ctx.close(); return { skipped: `no ${mode} start button among ${JSON.stringify(labels.slice(0, 8))}` }; }
  await page.locator('button:visible:not(header *, footer *), a:visible:not(header *, footer *)').filter({ hasText: pick }).first().click();
  await page.waitForTimeout(600);
  // keep going: fill every empty name box, press the forward button (a wizard has steps; a one-phone game needs players)
  const FORWARD = mode === 'room' ? /^(host|create|continue|next|start|open)/i : /^(start|deal|next|begin|continue|play|deal the dice|start game)/i;
  for (let i = 0; i < (mode === 'room' ? 4 : 6); i++) {
    const boxes = page.locator('input[type=text]:visible, input:not([type]):visible, textarea:visible');
    const n = await boxes.count();
    for (let k = 0; k < n; k++) {
      const box = boxes.nth(k);
      if (!(await box.inputValue().catch(() => 'x'))) await box.fill(mode === 'room' ? 'Ana' : `Player ${k + 1}`).catch(() => {});
    }
    const go = page.locator('button:visible:not(header *, footer *)').filter({ hasText: FORWARD }).first();
    if (!(await go.isEnabled({ timeout: 800 }).catch(() => false))) break;
    await go.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(900);
    if (mode === 'room' && i === 0 && !(await boxes.count())) break;
  }
  const before = await page.locator('body').innerText();
  await shot('2-started');
  const moved = before !== homeText;
  // a first-run tip that covers the page (Mafia's host tour) is skipped, as a player would
  const skip = page.locator('button:visible').filter({ hasText: /^skip$/i }).first();
  if (await skip.isVisible().catch(() => false)) { await skip.click(); await page.waitForTimeout(300); }
  await page.locator('.f-header-home').first().click();
  await page.waitForTimeout(500);
  let asked = null;
  const sheet = page.locator('dialog[open]');
  if (await sheet.count()) {
    asked = (await sheet.locator('h2').first().innerText()).trim();
    await shot('3-asked');
    await sheet.locator('button[data-ok]').click();
    await page.waitForTimeout(800);
  }
  await shot('4-after');
  const after = await buttonsOf(page);
  const url = new URL(page.url());
  // a saved game turns the first action into Resume, so home is: every first-paint button, or a Resume next to the rest
  const missing = homeButtons.filter((t) => !after.includes(t));
  const isHome = !missing.length || (after.some((t) => /^resume/i.test(t)) && missing.length < homeButtons.length);
  await ctx.close();
  return { moved, asked, missing, isHome, path: url.pathname, hash: url.hash, errors };
}

const browser = await webkit.launch();
let port = Number(process.env.PORT0 || 9350), failed = 0;
for (const game of GAMES.filter((g) => !want.length || want.includes(g))) {
  const srv = await serve(game, port);
  const base = `http://127.0.0.1:${port++}/`;
  try {
    for (const size of SIZES) for (const mode of ['phone', 'room']) {
      const tag = `${game} ${size[0]} ${mode}`;
      const r = await scenario(browser, base, game, size, mode).catch((e) => ({ crashed: String(e).split('\n')[0] }));
      if (r.crashed) { console.log(`FAIL  ${tag}: ${r.crashed}`); failed++; continue; }
      if (r.skipped) { console.log(`skip  ${tag}: ${r.skipped}`); continue; }
      const bad = [];
      if (!r.moved) bad.push('start did not leave home');
      if (!r.isHome) bad.push(`home buttons missing after logo: ${JSON.stringify(r.missing)}`);
      if (r.path !== '/' || (r.hash && r.hash !== '#/')) bad.push(`url ${r.path}${r.hash}`);
      if (r.errors.length) bad.push(`page errors ${r.errors.join('; ')}`);
      console.log(`${bad.length ? 'FAIL' : 'ok  '}  ${tag}${r.asked ? ` (asked "${r.asked}")` : ''}${bad.length ? ': ' + bad.join(' | ') : ''}`);
      if (bad.length) failed++;
    }
  } finally { srv.kill(); }
}
await browser.close();
process.exit(failed ? 1 : 0);
