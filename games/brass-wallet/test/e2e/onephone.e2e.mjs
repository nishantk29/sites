// One phone: a reload offers the saved table and Resume brings the same wallets back; Back closes a sheet, then steps to the
// screen before, and never loses the table; the header logo asks before leaving a game in progress.
// Run: `npx wrangler dev --local --port 18811` here, then `BASE=http://localhost:18811 BROWSER=webkit node test/e2e/onephone.e2e.mjs`.
import { launch, openPhone, tap, back, reload, BASE, assert } from '../../../../scripts/e2e-lib.mjs';

const browser = await launch();
const p = await openPhone(browser, { url: BASE });
const text = (sel) => p.locator(sel).first().innerText();
const bal = async () => (await text('.bal')).trim();

await tap(p, 'Play on one phone');
assert.equal(await p.locator('.rm-qr').count(), 0, 'one phone has no code card');
await p.locator('.rm-player', { hasText: 'Host' }).count().then((n) => assert.equal(n, 0, 'no Host badge on one phone'));
await tap(p, 'Add a seat on this phone');
await tap(p, 'Start the canal era');
await p.locator('.bal').waitFor();
assert.equal(await bal(), '£17');
await tap(p, /Canal link/);
assert.equal(await bal(), '£14', 'a link costs £3');

// a reload offers the saved table, and Resume restores it
await reload(p);
assert.equal(await p.locator('.bal').count(), 0, 'a reload lands on home');
const resume = p.locator('button:visible', { hasText: /^Resume game$/ });
assert.equal(await resume.count(), 1, 'home offers Resume game, first');
assert.match(await p.locator('.f-home__note').first().innerText(), /Asha|Player|Canal era/, 'and names the table');
await resume.click();
await p.locator('.bal').waitFor();
assert.equal(await bal(), '£14', 'the same wallet is back');

// Back closes the Menu first, then steps back through screens; the table is never lost
await p.locator('.f-menu-btn').click();
assert.equal(await p.locator('dialog.f-menu[open]').count(), 1);
await back(p);
assert.equal(await p.locator('dialog.f-menu[open]').count(), 0, 'Back closes the Menu');
assert.equal(await bal(), '£14', 'and stays on the wallet');
await p.locator('.f-menu-btn').click();
await p.locator('[data-menu="help"]').click();
await p.locator('h1', { hasText: 'How to play' }).waitFor();
await back(p);
await p.locator('.bal').waitFor();
assert.equal(await bal(), '£14', 'Back from How to play returns to the wallet');
await p.locator('.f-menu-btn').click();
await p.locator('[data-menu="log"]').click();
await p.locator('h1', { hasText: 'Table log' }).waitFor();
await back(p);
await p.locator('.bal').waitFor();

// Seat options sheet: Back closes it
await p.locator('button[data-act="fixSheet"], .link', { hasText: 'Fix wallet' }).first().click();
assert.equal(await p.locator('dialog.sheet').count(), 1, 'the Fix wallet sheet opens');
await back(p);
assert.equal(await p.locator('dialog.sheet').count(), 0, 'Back closes the sheet');
assert.equal(await bal(), '£14');

// Back out of the table: home, with Resume (the table is saved)
await back(p);
await p.waitForTimeout(300);
assert.equal(await p.locator('.bal').count(), 0, 'Back from the wallet reaches home');
await p.locator('button:visible', { hasText: /^Resume game$/ }).click();
await p.locator('.bal').waitFor();
assert.equal(await bal(), '£14', 'Resume brings the table back after Back');

// the header logo asks before leaving a game in progress
await p.locator('.f-header-home').click();
await p.locator('dialog.f-confirm[open]').waitFor();
await tap(p, 'Keep playing');
assert.equal(await bal(), '£14', 'Keep playing stays on the wallet');
await p.locator('.f-header-home').click();
await tap(p, 'Leave');
await p.waitForTimeout(500);
assert.equal(await p.locator('.bal').count(), 0, 'Leave goes home');
await p.locator('button:visible', { hasText: /^Resume game$/ }).waitFor();

// End game (Menu) deletes the table, after a confirm
await p.locator('button:visible', { hasText: /^Resume game$/ }).click();
await p.locator('.bal').waitFor();
await p.locator('.f-menu-btn').click();
await p.locator('[data-menu="end"]').click();
await p.locator('dialog.f-confirm[open]').waitFor();
await tap(p, 'Keep playing');
assert.equal(await bal(), '£14', 'Keep playing keeps the table');
await p.locator('.f-menu-btn').click();
await p.locator('[data-menu="end"]').click();
await tap(p, 'End game');
await p.waitForTimeout(400);
assert.equal(await p.locator('button:visible', { hasText: /^Resume game$/ }).count(), 0, 'End game removes the saved table');
assert.deepEqual(p.errors, []);
await browser.close();
console.log('brass-wallet one-phone e2e: ok', process.env.BROWSER || 'chromium', process.env.W || 390);
