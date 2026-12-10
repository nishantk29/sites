// One phone, a full game with non-default settings (2 minutes, everyone tells twice, 3 players), through the browser:
// the game resumes after a reload, Back never drops it, the Host menu has the right items, Settings changes apply to the
// next game, the logo asks before leaving, and every round is played to the final standings.
// Run: `npx wrangler dev` here, then `node test/e2e/onephone.e2e.mjs` (BASE, PW_CHROMIUM: see scripts/e2e-lib.mjs).
import { launch, openPhone, tap, buttons, back, reload, assert } from '../../../../scripts/e2e-lib.mjs';

const browser = await launch();
const page = await openPhone(browser);

await tap(page, 'New game');
const names = ['Ana', 'Ben', 'Cal'];
const fields = page.locator('input.field');
for (let i = 0; i < names.length; i++) await fields.nth(i).fill(names[i]);
await tap(page, '2 minutes');
await tap(page, 'Everyone tells twice');
await tap(page, 'Start game');
assert.match(await page.locator('.round-count').innerText(), /Round 1 of 6/);

// reload mid-round: home offers Resume, and it returns to the same round
await tap(page, 'Start the timer');
await reload(page);
assert.ok((await buttons(page)).includes('Resume game'), 'Resume game after a reload');
await tap(page, 'Resume game');
assert.match(await page.locator('.round-count').innerText(), /Round 1 of 6/);
assert.match(await page.locator('#clock').innerText(), /^[12]:\d\d$/, 'the 2 minute clock is running');

// the menu: only items that make sense; Settings is a sheet, and Back closes it first
await tap(page, 'Menu');
const items = await page.locator('dialog.f-menu [data-menu]').evaluateAll((els) => els.map((e) => e.dataset.menu));
assert.deepEqual(items, ['home', 'settings', 'help', 'end']);
await tap(page, /^Settings/, { within: 'dialog.f-menu' });
assert.ok(await page.locator('dialog.f-settings').isVisible());
await back(page);
assert.equal(await page.locator('dialog.f-settings').count(), 0, 'Back closes the Settings sheet');
assert.ok(await page.locator('.round-count').isVisible(), 'and the game is still there');

// Back on a game screen goes home with Resume, never off the game; the game is still saved
await back(page);
assert.ok((await buttons(page)).includes('Resume game'));
await tap(page, 'Resume game');

// the logo asks before leaving a game in progress
await page.locator('.f-header-home').click();
assert.ok(await page.locator('dialog.f-confirm').isVisible(), 'the logo asks first');
await tap(page, 'Keep playing');

// play all six rounds
for (let round = 1; round <= 6; round++) {
  if (round > 1) await tap(page, 'Start the timer');
  else assert.match(await page.locator('h2.screen-title').innerText(), /Ask questions/);
  await tap(page, 'Ready to vote');
  await tap(page, 'Count the guesses');
  await tap(page, 'Score the round'); // nobody guessed right
  await tap(page, round === 6 ? 'See final standings' : 'Next round');
}
assert.match(await page.locator('h2.screen-title').innerText(), /Final standings/);
// final standings: the menu offers Play again; Settings from the menu change the next game
await tap(page, 'Menu');
assert.deepEqual(await page.locator('dialog.f-menu [data-menu]').evaluateAll((els) => els.map((e) => e.dataset.menu)), ['home', 'settings', 'newRound', 'help', 'end']);
await tap(page, /^Settings/, { within: 'dialog.f-menu' });
await tap(page, '60 seconds'.replace('60 seconds', '1 minute'));
await tap(page, 'Done');
await tap(page, 'Menu');
await tap(page, /^Play again/, { within: 'dialog.f-menu' });
await page.waitForTimeout(400);
assert.match(await page.locator('.round-count').innerText(), /Round 1 of 6/, 'same players, still twice each');
await tap(page, 'Start the timer');
assert.match(await page.locator('#clock').innerText(), /^1:0\d$|^0:59$/, 'the new game uses the 1 minute setting');

// End game from the menu asks, clears the save and returns home
await tap(page, 'Menu');
await tap(page, /^End game/, { within: 'dialog.f-menu' });
await tap(page, 'End game', { within: 'dialog.f-confirm' });
await page.waitForTimeout(400);
assert.ok(!(await buttons(page)).includes('Resume game'), 'no Resume after End game');
assert.deepEqual(page.errors, []);
await browser.close();
console.log('two-truths one-phone e2e: ok');
