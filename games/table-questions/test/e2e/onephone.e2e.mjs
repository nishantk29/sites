// One phone, a game with non-default settings (Friends, Stories, three names), through the browser: the question,
// the level and the place in the deck come back after a reload, Back never drops the game, the Host menu has the right
// items, Settings change the audience, level and names at once, Pick someone never repeats, the logo asks before
// leaving, New round and Game home work, and End game clears the game but keeps saved questions.
// Run: `npx wrangler dev` here, then `node test/e2e/onephone.e2e.mjs` (BASE, PW_CHROMIUM: see scripts/e2e-lib.mjs).
import { launch, openPhone, tap, buttons, back, reload, assert } from '../../../../scripts/e2e-lib.mjs';

const browser = await launch();
const page = await openPhone(browser);

const meta = async () => `${(await page.locator('.round-count').innerText()).replace(' questions', '')} / ${await page.locator('.level[aria-pressed="true"]').innerText()}`;
const question = () => page.locator('#question').innerText();
const menuItems = () => page.locator('dialog.f-menu [data-menu]').evaluateAll((els) => els.map((e) => e.dataset.menu));

// home is the short template: the headline, Start game and the other ways to play, and no form
assert.equal(await page.locator('main.f-home input, main.f-home select, main.f-home textarea').count(), 0, 'no settings form on home');
await tap(page, 'Start game');
await back(page);
assert.equal(await page.locator('main.f-home').count(), 1, 'Back from setup is home');
await tap(page, 'Start game');
// the setup step: Friends, Stories and three names
await tap(page, 'Friends');
await tap(page, 'Stories');
await page.locator('.who summary').click();
await page.locator('textarea[name=names]').fill('Ana\nBen\nCal');
await tap(page, 'Start game');
assert.equal(await meta(), 'Friends / Stories');

// two questions, one passed; Keep saves the one on screen
const first = await question();
await tap(page, 'Keep');
assert.equal(await page.locator('button', { hasText: /^Kept$/ }).count(), 1, 'Keep shows Kept');
await tap(page, 'Next question');
const second = await question();
assert.notEqual(second, first, 'Next question shows another question');
await tap(page, 'Pass');
const third = await question();
assert.notEqual(third, second, 'Pass shows another question');
assert.match(await page.locator('button', { hasText: /^Saved \(1\)$/ }).innerText(), /Saved \(1\)/);

// Pick someone: never the same person twice running
const picks = [];
for (let i = 0; i < 6; i++) {
  await tap(page, 'Pick someone');
  picks.push((await page.locator('.pick').innerText()).replace(/, you're up\.$/, ''));
}
for (let i = 1; i < picks.length; i++) assert.notEqual(picks[i], picks[i - 1], `no repeat at pick ${i + 1}`);
assert.ok(picks.every((p) => ['Ana', 'Ben', 'Cal'].includes(p)));

// reload mid-game: Resume brings back the same question, audience, level and the same deck place
await reload(page);
assert.ok((await buttons(page)).includes('Resume game'), 'Resume game after a reload');
await tap(page, 'Resume game');
assert.equal(await meta(), 'Friends / Stories');
assert.equal(await question(), third, 'the question on screen is the one from before the reload');
await tap(page, 'Next question');
assert.notEqual(await question(), third, 'and the deck carries on from there');

// Back on a game screen goes home with Resume, never off the game
await tap(page, 'Menu');
assert.deepEqual(await menuItems(), ['home', 'settings', 'newRound', 'help', 'end'], 'the menu items for one phone');
await page.keyboard.press('Escape');
await back(page);
assert.ok((await buttons(page)).includes('Resume game'), 'Back goes home, with Resume');
await tap(page, 'Resume game');
assert.equal(await meta(), 'Friends / Stories');

// the logo asks before leaving a game in progress
await page.locator('.f-header-home').click();
assert.ok(await page.locator('dialog.f-confirm').isVisible(), 'the logo asks first');
await tap(page, 'Keep playing', { within: 'dialog.f-confirm' });

// Settings: audience, level and names change at once; Back closes the sheet and the game stays
await tap(page, 'Menu');
await tap(page, /^Settings/, { within: 'dialog.f-menu' });
assert.ok(await page.locator('dialog.f-settings').isVisible());
await tap(page, 'Family', { within: 'dialog.f-settings' });
await tap(page, 'Deeper', { within: 'dialog.f-settings' });
await page.locator('dialog.f-settings textarea').fill('Dee\nEli');
await tap(page, 'Done');
await page.waitForTimeout(200);
assert.equal(await meta(), 'Family / Deeper', 'the new audience and level show at once');
await tap(page, 'Pick someone');
assert.match(await page.locator('.pick').innerText(), /^(Dee|Eli), you're up\.$/, 'the new names are used');
await tap(page, 'Menu');
await tap(page, /^Settings/, { within: 'dialog.f-menu' });
await back(page);
assert.equal(await page.locator('dialog.f-settings').count(), 0, 'Back closes the Settings sheet');
assert.equal(await meta(), 'Family / Deeper', 'and the game is still there');

// New round: a fresh deck, the same people and settings
await tap(page, 'Menu');
await tap(page, /^New round/, { within: 'dialog.f-menu' });
await page.waitForTimeout(200);
assert.equal(await meta(), 'Family / Deeper');
assert.equal(await page.locator('.pick').innerText(), '', 'a new round clears the pick');

// Game home asks, then goes home, and Resume still has the game
await tap(page, 'Menu');
await tap(page, /^Game home/, { within: 'dialog.f-menu' });
await tap(page, 'Leave', { within: 'dialog.f-confirm' });
await page.waitForTimeout(300);
assert.ok((await buttons(page)).includes('Resume game'), 'Game home keeps the game for Resume');
await tap(page, 'Resume game');
assert.equal(await meta(), 'Family / Deeper');

// End game asks, clears the game and keeps saved questions
await tap(page, 'Menu');
await tap(page, /^End game/, { within: 'dialog.f-menu' });
await tap(page, 'End game', { within: 'dialog.f-confirm' });
await page.waitForTimeout(300);
assert.ok(!(await buttons(page)).includes('Resume game'), 'no Resume after End game');
await tap(page, 'Saved questions');
assert.equal(await page.locator('.saved-item').count(), 1, 'the kept question is still saved');
assert.deepEqual(page.errors, []);
await browser.close();
console.log('table-questions one-phone e2e: ok');
