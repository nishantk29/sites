// WebKit proof for the three hash-routed games (Mafia Night, Quest Night, The Gilded Chamber). Not part of `npm test` (needs WebKit
// and wrangler). Run: node scripts/hash-games.e2e.mjs [mafia-night|quest-night|council-night ...]   SHOTS=dir saves screenshots.
// At 390x844 and 1280x800 it checks: the home has no rules block and no horizontal scroll; Enter in the host name opens the room
// (the field is gone, URL is the room); a host dashboard with players has no clipped or overflowing buttons; Gilded's sun/moon
// icon swaps, is remembered after a reload and leaves no empty bar; Mafia's print page does not scroll sideways.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { webkit } = require('playwright');
const ROOT = join(import.meta.dirname, '..');
const ALL = ['mafia-night', 'quest-night', 'council-night'];
const want = process.argv.slice(2).length ? process.argv.slice(2) : ALL;
const SHOTS = process.env.SHOTS;
const PORT0 = Number(process.env.PORT0 || 9600);
const SIZES = [[390, 844], [1280, 800]];

async function serve(game, port) {
  const p = spawn('npx', ['wrangler', 'dev', '--port', String(port), '--ip', '127.0.0.1', '--inspector-port', String(port + 100)], { cwd: join(ROOT, 'games', game), stdio: ['ignore', 'pipe', 'pipe'] });
  await new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error(`${game}: wrangler did not start`)), 150000);
    const on = (d) => { if (/Ready on/.test(String(d))) { clearTimeout(t); res(); } };
    p.stdout.on('data', on); p.stderr.on('data', on);
  });
  return p;
}
const overflow = (page) => page.evaluate(() => {
  const vw = innerWidth;
  const bad = [...document.querySelectorAll('main *, header *, nav *')].filter((e) => !e.closest('svg') && !e.closest('[hidden]') && (() => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.right > vw + 1 || b.left < -1); })()).slice(0, 4).map((e) => `${e.tagName}.${String(e.className).slice(0, 24)}`);
  const clipped = [...document.querySelectorAll('button, a.f-btn')].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1).slice(0, 4).map((e) => e.textContent.trim().slice(0, 20));
  return { sideways: document.documentElement.scrollWidth - vw, bad, clipped };
});

async function run(game, base, [w, h]) {
  const ctx = await webkit.launch().then((b) => b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' }));
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  const shot = (n) => SHOTS && page.screenshot({ path: join(SHOTS, `hash-${game}-${w}-${n}.png`), fullPage: true });
  await page.goto(base, { waitUntil: 'networkidle' });
  const o = await overflow(page);
  assert.equal(o.sideways, 0, `${game} ${w}: home scrolls sideways`);
  assert.deepEqual(o.bad.concat(o.clipped), [], `${game} ${w}: home overflow/clipped`);
  assert.equal(await page.locator('main ol:not(.hq-list), main .f-rules').count(), 0, `${game} ${w}: the home carries a rules list`);
  await shot('home');
  if (game === 'mafia-night') {
    assert.equal(await page.getByRole('button', { name: /^Host/ }).count(), 1, 'one Host entry on the home');
    const pr = await ctx.newPage(); await pr.setViewportSize({ width: w, height: h });
    await pr.goto(`${base}/print.html`, { waitUntil: 'networkidle' });
    assert.equal(await pr.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `mafia print ${w}: scrolls sideways`);
  } else {
    await page.locator('[data-a=goHost]').click();
    const name = page.locator('input[data-i=hostName]');
    await name.fill('Ana'); await name.press('Enter');
    await page.waitForFunction(() => /#\/(play|host)\/[A-Z]{6}/.test(location.hash) && !document.querySelector('input[data-i=hostName]'), null, { timeout: 8000 });
    // add players, then look at the Host tab
    for (const n of ['Ben', 'Cal', 'Dee']) { await page.getByPlaceholder(/add a name/i).fill(n); await page.getByRole('button', { name: /^Add$/ }).click(); await page.waitForTimeout(250); }
    // the Host menu: the kit's sheet in the play bar, Settings opens the Host tab, Game home leaves the table
    await page.locator('.f-menu-btn').click();
    const items = await page.locator('dialog.f-menu .f-menu__label').allInnerTexts();
    for (const want of ['Game home', 'Host tools and roles', 'How to play', 'End game']) assert.ok(items.includes(want), `${game} ${w}: menu lacks ${want} (${items})`);
    await page.locator('dialog.f-menu [data-menu="settings"]').click();
    await page.waitForTimeout(400);
    assert.ok(await page.locator('text=Host dashboard').first().isVisible(), `${game} ${w}: Settings did not open the host tools`);
    await page.waitForTimeout(500);
    const d = await overflow(page);
    assert.equal(d.sideways, 0, `${game} ${w}: room scrolls sideways`);
    assert.deepEqual(d.bad.concat(d.clipped), [], `${game} ${w}: room overflow/clipped`);
    await shot('host');
  }
  if (game === 'council-night') {
    await page.goto(base, { waitUntil: 'networkidle' });
    const btn = page.locator('[data-theme-toggle]');
    assert.equal(await btn.count(), 1, 'sun/moon button');
    assert.equal(await page.locator('.page-bar, .dim-switch').count(), 0, 'no separate bar or Low light word button');
    const box = await btn.boundingBox(); assert.ok(box.width >= 44 && box.height >= 44, `tap size ${box.width}x${box.height}`);
    const label = () => btn.getAttribute('aria-label'); const first = await label();
    await btn.click(); const second = await label();
    assert.notEqual(first, second, 'icon/label swap'); assert.equal(await btn.getAttribute('aria-pressed'), second === 'Switch to light mode' ? 'true' : 'false');
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await page.locator('[data-theme-toggle]').getAttribute('aria-label'), second, 'remembered after reload');
    await shot('theme');
  }
  assert.deepEqual(errs, [], `${game} ${w}: page errors`);
  await ctx.browser().close();
}

let fail = 0; let port = PORT0;
for (const game of want) {
  const srv = await serve(game, port); const base = `http://127.0.0.1:${port++}`;
  for (const size of SIZES) { try { await run(game, base, size); console.log(`ok    ${game} ${size[0]}`); } catch (e) { fail++; console.log(`FAIL  ${game} ${size[0]}: ${String(e.message).split('\n')[0]}`); } }
  srv.kill();
}
process.exit(fail ? 1 : 0);
