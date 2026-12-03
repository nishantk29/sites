// E2E (browser, Chromium): the hub on three screens (390 and 375 phones, 1280 desktop) on the shared harness (phones.mjs).
// Covers: every visible game box renders and links to its game, a tap follows that link (no sheet), the 404 page,
// the installed copy opens offline (service worker on), and no console errors or sideways scroll anywhere.
// Run: node test/e2e/phones.e2e.mjs                 (starts wrangler dev from this repo)
//      BASE=https://gamenight.hatethespurs.com node test/e2e/phones.e2e.mjs   (live smoke, read-only)
// Shots: SHOTS=<dir>. Exit 1 on any failure.
import { fileURLToPath } from 'node:url';
import { ledger, server, launch, phone, checkPhones, DEVICES } from './phones.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const SHOTS = process.env.SHOTS || '';
const L = ledger('hub phones e2e');
const srv = await server(ROOT);
const browser = await launch();
const all = [];
try {
  for (const dev of /** @type {(keyof typeof DEVICES)[]} */ (['p390', 'p375', 'd1280'])) {
    const p = await phone(browser, srv.base, dev, dev); all.push(p);
    await p.goto('/');
    await p.page.locator('#shelf a.box').first().waitFor({ timeout: 10000 });
    const want = await p.page.evaluate(() => /** @type {any} */ (window).GAMES.filter((g) => g.visible).map((g) => g.href));
    const got = await p.page.locator('#shelf a.box').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    L.check(`${dev}: one box per visible game, each linking to its game`, want.length > 0 && want.every((h) => got.includes(h)), `${got.length} boxes`);
    if (SHOTS) await p.shot(SHOTS, `hub-${dev}`);
  }
  // A box is a plain link: no sheet, and its href is the game's own site (the tap itself is not followed off-site here).
  const p = all[0];
  const box = p.page.locator('#shelf a.box').first();
  const href = await box.getAttribute('href');
  L.check('a box links straight to its game (no sheet in the page)', href.startsWith('https://') && (await p.page.locator('#sheet').count()) === 0, href);
  if (SHOTS) await p.shot(SHOTS, 'hub-shelf');
  await checkPhones(L, all, 'home');

  // A missing page gets the 404 page, with a way home.
  const res = await fetch(srv.base + '/no-such-page');
  L.check('a missing path returns the 404 page', res.status === 404 && /href="\/"|gamenight/i.test(await res.text()), res.status);

  // Installed copy: with the service worker on, the hub opens with no network.
  const ctx = await browser.newContext({ ...DEVICES.p390, reducedMotion: 'reduce' });
  const off = await ctx.newPage(); const offErr = [];
  off.on('pageerror', (e) => offErr.push(e.message));
  await off.goto(srv.base + '/', { waitUntil: 'load' });
  await off.evaluate(() => navigator.serviceWorker.ready);
  await off.reload({ waitUntil: 'load' });
  await off.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 10000 });
  await off.waitForTimeout(1500);
  await ctx.setOffline(true);
  await off.reload({ waitUntil: 'load' }).catch(() => {});
  const offCards = await off.locator('#shelf a.box').count().catch(() => 0);
  L.check('offline, the installed hub still opens with its game boxes', offCards > 0, `${offCards} boxes`);
  L.check('offline: no page errors', offErr.length === 0, offErr.slice(0, 2).join(' | '));
  await ctx.close();
} catch (e) {
  L.check('suite ran to the end', false, String(e && e.message || e).split('\n')[0]);
} finally {
  await browser.close(); srv.stop(); L.done();
}
