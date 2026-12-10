// Own phones: a Host and two joiners, each in its own browser context. The Host menu has the Host's items (Game home,
// Settings, New round, How to play, Room and players, End game); a joiner's has Game home, How to play and Room and players.
// Settings from the menu reach every phone in the room. Back in a game opens the menu instead of leaving, and a reload
// rejoins the same room.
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
const ben = await join('Ben');
const cal = await join('Cal');
await tap(host, 'Start game');
await host.waitForTimeout(600);

const menu = async (page) => {
  await tap(page, 'Menu');
  return page.locator('dialog.f-menu [data-menu]').evaluateAll((els) => els.map((e) => e.dataset.menu));
};
assert.deepEqual(await menu(host), ['home', 'settings', 'newRound', 'help', 'room', 'end']);
await page_close(host);
assert.deepEqual(await menu(ben), ['home', 'help', 'room'], 'a joiner sees only what is theirs');
await page_close(ben);

// Settings from the Host menu: a sheet over the game, the same room. They apply from the next game, so the game in
// progress keeps its audience on every phone.
await tap(host, 'Menu');
await tap(host, /^Settings/, { within: 'dialog.f-menu' });
await tap(host, 'Friends', { within: 'dialog.f-settings' });
await tap(host, 'Done');
await host.waitForTimeout(500);
assert.equal(await host.locator('dialog.f-settings').count(), 0, 'Done closes Settings');
assert.equal(await host.locator('.round-count').innerText(), 'Family / Warm-up', 'the game in progress keeps its audience');
assert.equal(await ben.locator('.round-count').innerText(), 'Family / Warm-up', 'and so does every other phone');

// End game (Host): everyone goes back to the lobby, and the next game uses the new Settings
await tap(host, 'Menu');
await tap(host, /^End game/, { within: 'dialog.f-menu' });
await tap(host, 'End game', { within: 'dialog.f-confirm' });
await host.waitForTimeout(500);
await tap(host, 'Start game');
await host.waitForTimeout(600);
assert.equal(await host.locator('.round-count').innerText(), 'Friends / Warm-up', 'the Host sees the new game');
assert.equal(await ben.locator('.round-count').innerText({ timeout: 5000 }), 'Friends / Warm-up', 'and so does Ben, on the next game');

// Back in a game, with no menu open, opens the Host menu rather than leaving the game
await back(ben);
assert.equal(await ben.locator('dialog.f-menu[open]').count(), 1, 'Back opens the menu in a game');
await ben.keyboard.press('Escape');

// a reload rejoins the same room, with the card on screen
await reload(ben);
assert.match(await ben.locator('body').innerText(), new RegExp(code));
assert.match(await ben.locator('.qcard').innerText(), /\S/, 'the card is back after the reload');
assert.deepEqual([host, ben, cal].flatMap((p) => p.errors), []);
await browser.close();
console.log('table-questions phones e2e: ok', code);

async function page_close(page) {
  // close the menu sheet again with its own Close button, so the next step starts clean
  await page.locator('dialog.f-menu [data-menu-close]').click();
  await page.waitForTimeout(150);
}
