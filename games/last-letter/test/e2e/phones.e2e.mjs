// Own phones, in the browser: a Host and two joiners in separate browser contexts. The header menu (the one-row header's
// button) puts the game's own items on top: the Host's are Settings, Room and players, End game; a joiner's only Room and
// players. Home, How to play and the family links are the header's own rows. Settings from the Host's menu change the turn length for the next game, and Back in a game opens the menu
// instead of leaving. A reload rejoins the same room. Run: `npx wrangler dev` here, then
// `node test/e2e/phones.e2e.mjs` (BASE, PW_CHROMIUM: see scripts/e2e-lib.mjs).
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
  await page.locator('.f-nav-btn').click();
  await page.locator('#f-nav:popover-open').waitFor({ timeout: 4000 });
  return page.locator('#f-nav .f-nav__game [data-menu]').evaluateAll((els) => els.map((e) => e.dataset.menu));
};
assert.deepEqual(await menu(host), ['settings', 'room', 'end']);
await tap(host, /^Settings/, { within: '#f-nav' });
await host.selectOption('dialog.f-settings #rm-timer', '30');
await tap(host, 'Done', { within: 'dialog.f-settings' });
await host.waitForTimeout(500);
assert.deepEqual(await menu(ben), ['room']);
await back(ben); // Back closes the menu first
assert.equal(await ben.locator('#f-nav:popover-open').count(), 0, 'Back closes the header menu');
// Back in the game (no menu open) opens the menu rather than leaving
await back(ben);
assert.equal(await ben.locator('#f-nav:popover-open').count(), 1, 'Back opens the menu in a game');
await ben.keyboard.press('Escape');
// reload rejoins the same room
await reload(ben);
assert.match(await ben.locator('body').innerText(), /players left/, 'the reload lands back in the running game');
// the room code is behind "Room and players" now, not on the play screen
await ben.locator('.f-nav-btn').click();
await ben.locator('#f-nav [data-menu="room"]').click();
await ben.getByRole('button', { name: /Back to the game/ }).waitFor({ timeout: 4000 });
// the Room screen no longer prints the code: the same three names, with this phone still Ben, prove the same room
const roomText = await ben.locator('body').innerText();
for (const who of ['Asha', 'Ben', 'Cal']) assert.match(roomText, new RegExp(who), `the reload rejoined the same room (${who} is in it)`);
assert.match(roomText, /Ben\s*\nThis phone/, 'this phone is still Ben');
assert.deepEqual([host, ben, cal].flatMap((p) => p.errors), []);
await browser.close();
console.log('last-letter phones e2e: ok', code);
