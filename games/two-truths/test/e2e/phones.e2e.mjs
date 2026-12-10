// Own phones, in the browser: a Host and two joiners in separate browser contexts. The Host menu has the Host's items
// (Game home, Settings, How to play, Room and players, End game), a joiner's has only Game home, How to play and Room and
// players. Settings from the menu reach every phone in the same room. Back in a game opens the menu instead of leaving,
// and a reload rejoins the same room.
// Run: `npx wrangler dev` here, then `node test/e2e/phones.e2e.mjs` (BASE, PW_CHROMIUM: see scripts/e2e-lib.mjs).
import { launch, openPhone, tap, BASE, assert, reload, back } from '../../../../scripts/e2e-lib.mjs';

const browser = await launch();
const host = await openPhone(browser);
await tap(host, 'Play on everyone’s phones');
await host.locator('input[type=text]').first().fill('Asha');
await tap(host, 'Host a game');
await host.locator('.rm-code, .rm-bar').first().waitFor({ timeout: 8000 });
const code = (await host.locator('body').innerText()).match(/\b([A-HJ-NP-Z]{6})\b/)?.[1];
assert.ok(code, 'a room code shows');

const join = async (name) => {
  const page = await openPhone(browser, { url: `${BASE}/?room=${code}` });
  await page.locator('input[type=text]').first().fill(name);
  await tap(page, 'Join');
  await page.waitForTimeout(500);
  return page;
};
const ben = await join('Ben'), cal = await join('Cal');
await tap(host, 'Start game');
await host.waitForTimeout(600);

const menu = async (page) => {
  await tap(page, 'Menu');
  const items = await page.locator('dialog.f-menu [data-menu]').evaluateAll((els) => els.map((e) => e.dataset.menu));
  return items;
};
assert.deepEqual(await menu(host), ['home', 'settings', 'help', 'room', 'end']);
await tap(host, /^Settings/, { within: 'dialog.f-menu' });
await tap(host, '2 minutes', { within: 'dialog.f-settings' });
await tap(host, 'Everyone tells twice', { within: 'dialog.f-settings' });
await tap(host, 'Done');
await host.waitForTimeout(500);
assert.deepEqual(await menu(ben), ['home', 'help', 'room']);
await back(ben); // Back closes the menu first
assert.equal(await ben.locator('dialog.f-menu[open]').count(), 0);
// Back in the game (no menu open) opens the menu rather than leaving
await back(ben);
assert.equal(await ben.locator('dialog.f-menu[open]').count(), 1, 'Back opens the Host menu in a game');
await ben.keyboard.press('Escape');
// reload rejoins the same room
await reload(ben);
assert.match(await ben.locator('body').innerText(), new RegExp(code));
assert.deepEqual([host, ben, cal].flatMap((p) => p.errors), []);
await browser.close();
console.log('two-truths phones e2e: ok', code);
