// One phone, a full game with non-default settings (4 players, three turns each, first to 3 points), through the browser:
// the game resumes after a reload, Back never drops it, the Host menu has the right items, Settings changes apply from
// the next round, the logo asks before leaving, and the game is played to the final standings.
// Run: `npx wrangler dev --local --port 8941` here, then `BASE=http://localhost:8941 node test/e2e/onephone.e2e.mjs`
// (BASE, PW_CHROMIUM: see scripts/e2e-lib.mjs).
import { launch, openPhone, tap, buttons, back, reload, assert } from '../../../../scripts/e2e-lib.mjs';

const browser = await launch();
const page = await openPhone(browser);
const menuItems = () => page.locator('dialog.f-menu [data-menu]').evaluateAll((els) => els.map((e) => e.dataset.menu));
const has = async (name) => (await buttons(page)).includes(name);
const barText = () => page.locator('.f-playbar .round-count').innerText();

// setup: four players, three turns each, first to seven points, Food
await tap(page, 'Play on one phone');
const names = ['Ana', 'Ben', 'Cal', 'Dee'];
await page.selectOption('#cfg-count', '4');
for (let i = 0; i < names.length; i++) await page.locator(`#name-${i}`).fill(names[i]);
await page.selectOption('#cfg-turns', '3');
await page.selectOption('#cfg-seconds', '30');
await page.selectOption('#cfg-cat', 'Food');
await page.selectOption('#cfg-target', '7');
await tap(page, 'Start game');
assert.match(await barText(), /Round 1/);
assert.deepEqual(await (async () => { await tap(page, 'Menu'); const i = await menuItems(); await back(page); return i; })(), ['home', 'settings', 'help', 'end'], 'mid-round: no Play again');

// reload mid-game: home offers Resume, and it returns to the same game
await reload(page);
assert.ok((await buttons(page)).includes('Resume game'), 'Resume game after a reload');
await tap(page, 'Resume game');
assert.match(await barText(), /Round 1/);

// Settings from the menu: a sheet, never the setup screen; it changes the next round, not this one
await tap(page, 'Menu');
await tap(page, /^Settings/, { within: 'dialog.f-menu' });
assert.ok(await page.locator('dialog.f-settings').isVisible());
assert.equal(await page.locator('dialog.f-settings #set-turns').count(), 1, 'the sheet has the game’s own settings');
await page.selectOption('dialog.f-settings #set-turns', '2');
await page.selectOption('dialog.f-settings #set-seconds', '45');
await tap(page, 'Done');
await page.waitForTimeout(200);

// Back closes an open sheet first, and then the game is still there
await tap(page, 'Menu');
await tap(page, /^Settings/, { within: 'dialog.f-menu' });
await back(page);
assert.equal(await page.locator('dialog.f-settings').count(), 0, 'Back closes the Settings sheet');
assert.match(await barText(), /Round 1/, 'and the game is still on screen');

// the logo asks before leaving a game in progress
await page.locator('.f-header-home').click();
assert.ok(await page.locator('dialog.f-confirm').isVisible(), 'the logo asks first');
await tap(page, 'Keep playing');

// Back from the game goes home with Resume, never off the game
await back(page);
assert.ok((await buttons(page)).includes('Resume game'), 'Back from a game screen is home, with Resume');
await tap(page, 'Resume game');

// play every turn of the first round. The turn label counts every turn in the game: 4 players x 3 turns each = 12
let firstTurn = null;
const round = async () => {
  for (let i = 0; i < 1500; i++) {
    if (await page.locator('.verdict').isVisible().catch(() => false)) return;
    const turn = page.locator('.turnhead .label');
    const label = (await turn.count()) ? await turn.first().innerText({ timeout: 500 }).catch(() => '') : '';
    if (label && firstTurn === null) firstTurn = label;
    if (await has('Hide and pass on')) await tap(page, 'Hide and pass on');
    else if (await has('See my role')) await tap(page, 'See my role');
    else if (await has('Start my turn')) await tap(page, 'Start my turn');
    else if (await has('Done')) {
      await tap(page, 'Place a sticker');
      await page.locator('.canvas').click({ position: { x: 120, y: 120 } });
      await tap(page, 'Done');
    } else if (await has('Start my vote')) await tap(page, 'Start my vote');
    else if (await has('Lock in vote')) {
      if (await page.locator('.vote[aria-pressed="true"]').count() === 0) await page.locator('.vote').first().click();
      await tap(page, 'Lock in vote');
    } else if (await has('Make my guess')) await tap(page, 'Make my guess');
    else if (await page.locator('#guess-text').isVisible().catch(() => false)) {
      await page.locator('#guess-text').fill('a guess');
      await tap(page, 'Lock in guess');
    } else await page.waitForTimeout(200);
  }
  throw new Error('the round did not finish');
};
await round();
assert.equal(firstTurn, 'Turn 1 of 12', 'the game in progress keeps the turns it was dealt (4 x 3)');

// the Host menu after a round: Play again is offered, and the game is not over yet
await tap(page, 'Menu');
assert.deepEqual(await menuItems(), ['home', 'settings', 'newRound', 'help', 'end']);
await back(page);
const playToEnd = async () => {
  while (await page.locator('section[aria-label="Game over"]').count() === 0) {
    await tap(page, 'Next round');
    await round();
  }
};
// the next round uses the settings the sheet set: two turns each
assert.equal(await page.locator('section[aria-label="Game over"]').count(), 0, 'the game is still going after one round');
await tap(page, 'Next round');
firstTurn = null;
await round();
assert.equal(firstTurn, 'Turn 1 of 8', 'the next round uses the new turns (4 x 2)');
await playToEnd();
assert.match(await page.locator('.f-playbar .round-count').innerText(), /Final standings/);

// final standings: Play again starts a new game with the scores back at 0
await tap(page, 'Menu');
await tap(page, /^Play again/, { within: 'dialog.f-menu' });
await page.waitForTimeout(400);
assert.match(await barText(), /Round 1/);

// End game asks, clears the save and returns home
await tap(page, 'Menu');
await tap(page, /^End game/, { within: 'dialog.f-menu' });
await tap(page, 'End game', { within: 'dialog.f-confirm' });
await page.waitForTimeout(400);
assert.ok(!(await buttons(page)).includes('Resume game'), 'no Resume after End game');
assert.deepEqual(page.errors, []);
await browser.close();
console.log('imposter night one-phone e2e: ok');
