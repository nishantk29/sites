// A game started on the old address opens on the new one, ready to resume, and is still on the old one too. Both addresses
// are answered from public/ here; nothing reaches the network.
//   PW_DIR=<folder with playwright> node games/property-deal/test/e2e/moved.e2e.mjs     Env: BROWSERS=chromium,webkit
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public');
const pw = createRequire((process.env.PW_DIR || ROOT) + '/')('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const OLD = 'https://propertydeal.hatethespurs.com', NEW = 'https://rooftops.hatethespurs.com';
const KEY = 'gk:property-deal:save';
let failed = 0;

for (const engine of (process.env.BROWSERS || 'chromium,webkit').split(',')) {
  const browser = await pw[engine].launch();
  try {
    const context = await browser.newContext({ viewport: { width: 375, height: 548 }, hasTouch: true, serviceWorkers: 'block' });
    let newIsUp = false;
    await context.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.origin === NEW && !newIsUp) return route.abort();
      const f = path.join(ROOT, url.pathname === '/' ? 'index.html' : url.pathname);
      if (![OLD, NEW].includes(url.origin) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const press = (label) => page.locator('#app button:visible', { hasText: label }).first().tap();
    const save = () => page.evaluate((k) => localStorage.getItem(k), KEY);

    // the new address is not up yet: the old one plays on
    await page.goto(`${OLD}/`);
    await press('Pass the phone, or change level');
    await press('Pass the phone');
    await press('Deal the cards');
    for (let turn = 0; turn < 4; turn += 1) { await press('show my cards'); await press('End my turn'); if (await page.locator('.pd-counter').count()) break; }
    const before = await save();
    assert.equal(new URL(page.url()).origin, OLD);
    assert.ok(JSON.parse(before).state.game.turns > 1, 'a game some turns in');

    // it is up: the same visit lands there with the game
    newIsUp = true;
    await page.goto(`${OLD}/`);
    await page.waitForURL(`${NEW}/`);
    await page.locator('[data-act="resume"]').waitFor();
    assert.equal(await save(), before, 'the whole game came over');
    await press('Resume game');
    assert.ok(await page.locator('.pd-curtain, .pd-table').count(), 'and it plays');

    // the old copy is still there
    newIsUp = false;
    await page.goto(`${OLD}/`);
    assert.equal(await save(), before, 'the old copy is untouched');
    assert.deepEqual(errors, []);
    console.log(`ok     ${engine} moved, ${before.length} characters of saved game`);
  } catch (e) { failed += 1; console.log(`FAIL   ${engine} moved: ${e.message.split('\n')[0]}`); }
  await browser.close();
}
process.exit(failed ? 1 : 0);
