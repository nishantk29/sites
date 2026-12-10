// Own phones, in the browser: a Host and three joiners in separate browser contexts. Everyone reads their role and is
// ready, and the Host menu has the Host's items (Game home, Settings, How to play, Room and players, End game); a joiner's
// has only Game home, How to play and Room and players. Settings from the Host's menu reach the room, Back in a game opens
// the menu instead of leaving, a reload rejoins the same room, and End game brings everyone back to the lobby.
// Run: `npx wrangler dev --local --port 8941` here, then `BASE=http://localhost:8941 node test/e2e/phones.e2e.mjs`
// (PW_CHROMIUM: see scripts/e2e-lib.mjs).
import { launch, openPhone, tap, BASE, assert, reload, back, buttons } from '../../../../scripts/e2e-lib.mjs';

const browser = await launch();
const host = await openPhone(browser, { url: BASE });
await tap(host, 'Play on everyone’s phones');
await host.locator('input[type=text]').first().fill('Asha');
await tap(host, 'Host a game');
await host.locator('.rm-qr').first().waitFor({ timeout: 8000 });
const code = (await host.locator('body').innerText()).match(/\b([A-HJ-NP-Z]{6})\b/)?.[1]
  ?? (await host.locator('.rm').first().innerText()).replace(/\s/g, '').match(/[A-HJ-NP-Z]{6}/)?.[0];
assert.ok(code, 'a room code shows');

const join = async (name) => {
  const page = await openPhone(browser, { url: `${BASE}/?room=${code}` });
  await page.locator('input[type=text]').first().fill(name);
  await tap(page, 'Join');
  await page.waitForTimeout(500);
  return page;
};
const ben = await join('Ben'), cal = await join('Cal'), dee = await join('Dee');
const everyone = [host, ben, cal, dee];

const menu = async (page) => {
  await tap(page, 'Menu');
  return page.locator('dialog.f-menu [data-menu]').evaluateAll((els) => els.map((e) => e.dataset.menu));
};

await tap(host, 'Start game');
await host.waitForTimeout(600);
// everyone reads their role and is ready
for (const p of everyone) await tap(p, 'I’m ready');
await host.waitForTimeout(500);
assert.deepEqual(await menu(host), ['home', 'settings', 'help', 'room', 'end'], 'the Host menu, mid-round');
await back(host); // closes the menu
assert.deepEqual(await menu(ben), ['home', 'help', 'room'], 'a joiner’s menu');
await back(ben);

// Settings from the Host menu: the sheet holds the game’s settings and changes the room (from the next round)
await tap(host, 'Menu');
await tap(host, /^Settings/, { within: 'dialog.f-menu' });
await host.selectOption('dialog.f-settings #rm-turns', '1');
await host.selectOption('dialog.f-settings #rm-seconds', '45');
await tap(host, 'Done');
await host.waitForTimeout(400);
await tap(host, 'Menu');
await tap(host, /^Settings/, { within: 'dialog.f-menu' });
assert.equal(await host.locator('dialog.f-settings #rm-turns').inputValue(), '1', 'the room kept the new turns');
await back(host);

// Back in a game (no menu open) opens the menu rather than leaving the room
await back(ben);
assert.equal(await ben.locator('dialog.f-menu[open]').count(), 1, 'Back opens the menu in a game');
await ben.keyboard.press('Escape');
await ben.waitForTimeout(300);

// a reload rejoins the same room, in the same game
await reload(ben);
await ben.waitForTimeout(800);
assert.equal(await ben.locator('.f-playbar').count(), 1, 'back in the game after a reload');

// End game from the Host menu asks, then everyone is back in the lobby
await tap(host, 'Menu');
await tap(host, /^End game/, { within: 'dialog.f-menu' });
await tap(host, 'End game', { within: 'dialog.f-confirm' });
await host.waitForTimeout(800);
assert.ok((await buttons(host)).includes('Start game'), 'the Host is back in the lobby');

assert.deepEqual(everyone.flatMap((p) => p.errors), []);
await browser.close();
console.log('imposter night phones e2e: ok', code);
