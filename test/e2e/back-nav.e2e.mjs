// E2E (browser, Chromium, 390 phone): Back with a game sheet open closes the sheet and keeps the hub; the next Back
// leaves. Closing by tap (scrim) or Escape adds no history, so one Back still leaves. Never trapped.
// Run: node test/e2e/back-nav.e2e.mjs                 (starts wrangler dev from this repo)
//      BASE=https://gamenight.hatethespurs.com node test/e2e/back-nav.e2e.mjs   (live, read-only)
import { fileURLToPath } from 'node:url';
import { ledger, server, launch, phone, checkPhones } from './phones.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const L = ledger('hub back-nav e2e');
const srv = await server(ROOT);
const browser = await launch();
const all = [];
const T = { timeout: 8000 };
try {
  for (const motion of ['reduce', 'no-preference']) {
    const p = await phone(browser, srv.base, `p390-${motion}`, 'p390'); all.push(p);
    const pg = p.page;
    await pg.emulateMedia({ reducedMotion: motion });
    // the page starts on about:blank, so leaving the hub lands there
    await pg.goto(srv.base + '/', { waitUntil: 'load' });
    const card = pg.locator('#games a.card').first();
    await card.waitFor(T);
    const href = await card.getAttribute('href');
    const open = async () => { await card.click(); await pg.locator('#sheet').waitFor({ state: 'visible', ...T }); };
    const shut = () => pg.locator('#sheet').waitFor({ state: 'hidden', ...T }).then(() => true, () => false);
    const atHub = () => new URL(pg.url()).pathname === '/';

    await open();
    await pg.goBack({ waitUntil: 'commit' }).catch(() => {});
    L.check(`${motion}: Back closes the game sheet`, await shut());
    L.check(`${motion}: ... and stays on the hub`, atHub(), pg.url());
    await open();
    L.check(`${motion}: the sheet opens again after a Back and Play still points at the game`, (await pg.locator('#go').getAttribute('href')) === href);
    await pg.locator('#scrim').click({ position: { x: 20, y: 20 } }); await shut();
    for (let i = 0; i < 4; i += 1) { await open(); await pg.keyboard.press('Escape'); await shut(); }
    await pg.waitForTimeout(300);
    await pg.goBack({ waitUntil: 'load' }).catch(() => {});
    L.check(`${motion}: after tap and Escape closes, one Back leaves the hub (no extra entries)`, pg.url() === 'about:blank', pg.url());
    await pg.goForward({ waitUntil: 'load' }).catch(() => {});
    await card.waitFor(T);
    L.check(`${motion}: Forward brings the hub back with the sheet shut`, atHub() && !(await pg.locator('#sheet').isVisible()), pg.url());
    await open();
    await pg.goBack({ waitUntil: 'commit' }).catch(() => {}); await shut();
    await pg.goBack({ waitUntil: 'load' }).catch(() => {});
    L.check(`${motion}: Back, Back = sheet shut, then off the hub (never trapped)`, pg.url() === 'about:blank', pg.url());
    await pg.goForward({ waitUntil: 'load' }).catch(() => {});
    await card.waitFor(T);
  }
  await checkPhones(L, all, 'after Backs');
} catch (e) {
  L.check('suite ran to the end', false, String(e && e.message || e).split('\n')[0]);
} finally {
  await browser.close(); srv.stop(); L.done();
}
