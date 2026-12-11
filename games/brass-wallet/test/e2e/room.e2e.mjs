// A room: a reload in the lobby rejoins the same room, Game home keeps the seat and home offers Rejoin, Back in a room opens the
// Menu (never leaves), the logo asks first, and Leave game on a guest opens their seat.
// Run: `npx wrangler dev --local --port 18811` here, then `BASE=http://localhost:18811 BROWSER=webkit node test/e2e/room.e2e.mjs`.
import { launch, openPhone, tap, back, reload, BASE, assert } from '../../../../scripts/e2e-lib.mjs';

const browser = await launch();
const host = await openPhone(browser, { url: BASE });
await tap(host, 'Host a game');
await host.locator('#rm-host-name').fill('Asha');
await host.keyboard.press('Enter');
await host.locator('.rm-qr').first().waitFor();
const code = (await host.locator('.rm-big').first().innerText()).trim();

// a reload in the lobby comes back to the same room
await reload(host); await host.waitForTimeout(800);
await host.locator('.rm-qr').first().waitFor();
assert.equal((await host.locator('.rm-big').first().innerText()).trim(), code, 'the Host’s reload rejoins the same room');

const guest = await openPhone(browser, { url: `${BASE}/?room=${code}` });
assert.equal(await guest.locator('#rm-join-code').count(), 0, 'a link hides the code field');
await guest.locator('#rm-join-name').fill('Ben');
await guest.keyboard.press('Enter');
await guest.locator('.rm-qr').first().waitFor();
await reload(guest); await guest.waitForTimeout(800);
await guest.locator('.rm-player', { hasText: 'Ben' }).waitFor();
assert.equal(await guest.locator('.rm-tag', { hasText: 'This phone' }).count(), 1, 'the guest’s reload in the lobby rejoins as the same player');
await host.locator('.rm-player', { hasText: 'Ben' }).waitFor();
await tap(host, 'Start the canal era');
await host.locator('.bal').waitFor();

// Game home keeps the seat: home offers Rejoin, and it brings the same table back
await host.locator('.f-menu-btn').click();
await host.locator('[data-menu="home"]').click();
await host.locator('dialog.f-confirm[open]').waitFor();
await tap(host, 'Leave');
await host.waitForTimeout(500);
assert.equal(await host.locator('.bal').count(), 0, 'Game home goes home');
const rejoin = host.locator('button:visible', { hasText: `Rejoin room ${code}` });
assert.equal(await rejoin.count(), 1, 'home offers Rejoin room CODE');
await reload(host); await host.waitForTimeout(600);
assert.equal(await host.locator('.bal').count(), 0, 'a reload at home does not drag the phone back into the room');
await host.locator('button:visible', { hasText: `Rejoin room ${code}` }).click();
await host.locator('.bal').waitFor({ timeout: 8000 });
assert.match(await host.locator('.bar p').first().innerText(), new RegExp(code), 'the same room');

// Back at the top of a room's table opens the Menu, never leaves
await back(host);
await host.locator('dialog.f-menu[open]').waitFor({ timeout: 3000 });
await back(host);
assert.equal(await host.locator('dialog.f-menu[open]').count(), 0, 'Back closes the Menu');
assert.equal(await host.locator('.bal').count(), 1, 'and the table stays');

// the header logo asks before leaving
await host.locator('.f-header-home').click();
await host.locator('dialog.f-confirm[open]').waitFor();
await tap(host, 'Keep playing');
assert.equal(await host.locator('.bal').count(), 1);

// a guest's Leave game: confirm, then home with no Rejoin, and the seat opens
await guest.locator('.bal').waitFor();
await guest.locator('.f-menu-btn').click();
await guest.locator('[data-menu="leave"]').click();
await guest.locator('dialog.f-confirm[open]').waitFor();
await tap(guest, 'Leave');
await guest.waitForTimeout(600);
assert.equal(await guest.locator('.bal').count(), 0);
assert.equal(await guest.locator('button:visible', { hasText: /Rejoin room/ }).count(), 0, 'a guest who left has nothing to rejoin');
await host.waitForTimeout(500);
assert.match(await host.locator('.bar-menu').count() ? await host.locator('body').innerText() : '', /Ben/, 'the Host still sees Ben’s seat');
assert.deepEqual([...host.errors, ...guest.errors], []);
await browser.close();
console.log('brass-wallet room e2e: ok', process.env.BROWSER || 'chromium', process.env.W || 390);
