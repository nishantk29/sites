// A full game on the hardest difficulty (Legend: 5 spots, 8 colors, repeats, 12 tries), through the browser:
// the chosen difficulty shows its check, the old "Mastermind" name is gone, a hint locks a spot, a reload offers
// Resume game, and 12 wrong guesses reach the result screen with the code revealed.
// Run: `npx wrangler dev` here, then `node test/e2e/legend.e2e.mjs` (BASE, PW_CHROMIUM, PW_ENGINE: see scripts/e2e-lib.mjs).
import { launch, openPhone, tap, buttons, reload, assert } from '../../../../scripts/e2e-lib.mjs';

const browser = await launch();
const page = await openPhone(browser);

const home = await page.locator('main').innerText();
assert.ok(!/Mastermind/.test(home), 'no Mastermind rank on home');
assert.match(home, /Choose a difficulty/);
assert.match(home, /Crack the secret color code\. Each guess tells you how close you are\./);
await page.locator('label.level', { hasText: 'Legend' }).click();
const shadow = await page.locator('label.level').first().evaluate((e) => getComputedStyle(e).boxShadow);
assert.equal(shadow, 'none', 'difficulty rows have no shadow');
const check = await page.locator('label.level:has(input:checked) .level-dot').evaluate((e) => getComputedStyle(e, '::after').content);
assert.notEqual(check, 'none', 'the chosen row shows a check');
assert.match(await page.locator('label.level', { hasText: 'Legend' }).innerText(), /5 spots, 8 colors, repeats allowed, 12 tries/);

await tap(page, 'Start game');
assert.equal(await page.locator('.row--active .slot').count(), 5, 'five spots');
assert.equal(await page.locator('#tray .peg-btn').count(), 8, 'eight colors');

await tap(page, 'Hint (3 left)');
assert.ok(await page.locator('.slot.is-locked').count() + await page.locator('.peg-btn.is-out').count() >= 1, 'the hint shows');

await reload(page);
assert.ok((await buttons(page)).includes('Resume game'), 'Resume game after a reload');
await tap(page, 'Resume game');
assert.match(await page.locator('.case-stats').innerText(), /Try 1 of 12/);

for (let g = 0; g < 12; g++) {
  // fill every open spot with the same color; the code is random, so this is wrong nearly every time
  for (let k = 0; k < 5 && await page.locator('[data-act="submit"][disabled]').count(); k++) await page.locator('#tray .peg-btn').first().click();
  await page.locator('[data-act="submit"]').click();
  await page.waitForTimeout(250);
  if (await page.locator('.result').count()) break;
}
await page.waitForSelector('.result', { timeout: 4000 });
assert.ok((await buttons(page)).includes('Play again') && (await buttons(page)).includes('Change difficulty'));
assert.equal(await page.locator('.reveal-peg').count(), 5, 'the five-peg code is shown');
await browser.close();
console.log('code-breaker legend e2e: ok');
