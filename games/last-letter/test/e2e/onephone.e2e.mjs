// One phone, a full Last Letter game with non-default settings (Food, 20 seconds, three players), through the browser:
// the game resumes after a reload, Back never drops it, the Menu has the right items, Settings applies from the next
// game, the logo asks before leaving, and End game clears the save. Run: `npx wrangler dev` here, then
// `node test/e2e/onephone.e2e.mjs` (BASE, PW_CHROMIUM: see scripts/e2e-lib.mjs).
import { launch, openPhone, tap, buttons, back, reload, assert } from '../../../../scripts/e2e-lib.mjs';

const browser = await launch();
const page = await openPhone(browser);
const turnNote = () => page.locator('.ll-kind').innerText();
const menuItems = () => page.locator('#f-nav [data-menu]').evaluateAll((els) => els.map((e) => e.dataset.menu));

// home is the short template: the headline, Start game and the other ways to play, and no form
assert.equal(await page.locator('main.f-home input, main.f-home select, main.f-home textarea').count(), 0, 'no settings form on home');
await tap(page, 'Start game');
assert.equal(await page.locator('main.f-home').count(), 0, 'Start game opens the setup step');
await back(page);
assert.equal(await page.locator('main.f-home').count(), 1, 'Back from setup is home');
await tap(page, 'Start game');
const names = ['Ana', 'Ben', 'Cal'];
await tap(page, 'Add player');
const fields = page.locator('input.field');
for (let i = 0; i < names.length; i++) await fields.nth(i).fill(names[i]);
await page.selectOption('#category', 'Food');
await page.selectOption('#timer', '20');
await tap(page, 'Start game');
assert.match(await page.locator('.round-count').innerText(), /3 players left/);
assert.equal(await turnNote(), 'Food, 20 seconds a turn');
assert.equal(await page.locator('h2.turn-line').innerText(), "Ana's turn");

// reload mid-turn: home offers Resume, and it returns to the same turn
await reload(page);
assert.ok((await buttons(page)).includes('Resume game'), 'Resume game after a reload');
await tap(page, 'Resume game');
assert.equal(await page.locator('h2.turn-line').innerText(), "Ana's turn");

// the menu: only items that make sense in a game in progress
await page.locator('.f-nav-btn').click();
assert.deepEqual(await menuItems(), ['settings', 'end']); // Home and How to play are the header menu's own
await tap(page, /^Settings/, { within: '#f-nav' });
assert.ok(await page.locator('dialog.f-settings').isVisible(), 'Settings opens a sheet');
assert.equal(await page.locator('dialog.f-settings #category').count(), 1);
assert.equal(await page.locator('.round-count').count(), 1, 'the game is still on screen behind it');
await back(page);
assert.equal(await page.locator('dialog.f-settings').count(), 0, 'Back closes the Settings sheet first');
assert.equal(await page.locator('h2.turn-line').innerText(), "Ana's turn", 'and the game is still there');

// a Settings change waits for the next game: this game keeps 20 seconds
await page.locator('.f-nav-btn').click();
await tap(page, /^Settings/, { within: '#f-nav' });
await page.selectOption('dialog.f-settings #timer', '10');
await tap(page, 'Done', { within: 'dialog.f-settings' });
assert.equal(await turnNote(), 'Food, 20 seconds a turn', 'the turn in progress keeps its length');

// Back on a game screen goes home with Resume, never off the game
await back(page);
assert.ok((await buttons(page)).includes('Resume game'));
await tap(page, 'Resume game');

// the logo asks before leaving a game in progress
await page.locator('.f-header-home').click();
assert.ok(await page.locator('dialog.f-confirm').isVisible(), 'the logo asks first');
await tap(page, 'Resume', { within: 'dialog.f-confirm' });

// one good word (the referee's pick step), then referee rulings until one player is left
await tap(page, 'T');
assert.equal(await page.locator('h2.turn-line').innerText(), "Ben's turn", 'the turn passes on');
assert.match(await page.locator('.chain').innerText(), /T$/, 'the letters so far end with the new letter');
for (let n = 0; n < 40 && !(await page.locator('h2.wordmark').count()); n++) await tap(page, 'Not a word');
assert.match(await page.locator('h2.wordmark').innerText(), /wins$/);
await page.locator('.f-nav-btn').click();
assert.deepEqual(await menuItems(), ['settings', 'newRound', 'end'], 'Play again is offered once the game is over');
await page.keyboard.press('Escape');

// after the game: Settings from the menu apply to Play again
await page.locator('.f-nav-btn').click();
await tap(page, /^Settings/, { within: '#f-nav' });
await page.selectOption('dialog.f-settings #timer', '15');
await tap(page, 'Done', { within: 'dialog.f-settings' });
await page.locator('.f-nav-btn').click();
await tap(page, /^Play again/, { within: '#f-nav' });
assert.equal(await turnNote(), 'Food, 15 seconds a turn', 'Play again uses the new settings');
assert.match(await page.locator('.round-count').innerText(), /3 players left/, 'same players, fresh lives');

// End game from the menu asks, clears the save and returns home
await page.locator('.f-nav-btn').click();
await tap(page, /^End game/, { within: '#f-nav' });
await tap(page, 'End game', { within: 'dialog.f-confirm' });
await page.waitForTimeout(400);
assert.ok(!(await buttons(page)).includes('Resume game'), 'no Resume after End game');
assert.deepEqual(page.errors, []);
assert.deepEqual(page.dialogs, [], 'no browser confirm boxes');
await browser.close();
console.log('last-letter one-phone e2e: ok');
