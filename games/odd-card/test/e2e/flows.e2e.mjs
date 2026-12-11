// One-phone play, Resume, Back and the Menu on The Odd Card (WebKit and Brave). Run with a dev server:
//   BASE=http://localhost:18821 BROWSER=webkit node test/e2e/flows.e2e.mjs   (also BROWSER=brave, W=1280 H=800)
import { launch, openPhone, tap, back, reload, assert, BASE } from '../../../../scripts/e2e-lib.mjs';

const browser = await launch();
const text = (p) => p.locator('body').innerText();
const turns = (t) => (t.match(/Clue (\d+) of (\d+)/) || []).slice(1).map(Number);
const dock = (p) => p.locator('.dock [data-act="next"]');
async function hold(p) {
  const card = p.locator('.holdcard').first(); await card.waitFor({ state: 'visible', timeout: 8000 });
  const b = await card.boundingBox();
  await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.waitForTimeout(450); await p.mouse.up(); await p.waitForTimeout(80);
}

// ---- Back from Host a game and Join a game returns home ----
const page = await openPhone(browser, { url: BASE });
for (const label of ['Host a game', 'Join a game']) {
  await tap(page, label);
  assert.equal(await page.locator('main.rm-entrypage').count(), 1, `${label}: the shared entry step shows`);
  await back(page);
  assert.equal(await page.locator('.f-home').count() + await page.locator('[data-act="host"]').count() > 0, true, `${label}: Back returns to the game home`);
}

// ---- Play on one phone: 4 players, laps counted, Menu, reload, Resume ----
await tap(page, 'Play on one phone');
assert.match(await text(page), /Who’s at the table\?/);
const small = await page.evaluate(() => [...document.querySelectorAll('.su h1, .su p, .su li, .su button, .su input')].filter((e) => parseFloat(getComputedStyle(e).fontSize) < 15).map((e) => e.textContent.trim().slice(0, 20)));
assert.deepEqual(small, [], 'setup step 1: nothing under 15px');
for (const n of ['Bo', 'Cy', 'Di']) { await page.locator('#su-add').fill(n); await page.keyboard.press('Enter'); await page.waitForTimeout(200); }
await tap(page, /Next: Round/); await tap(page, /Next: Start/); await tap(page, 'Start round 1');
await page.waitForTimeout(500);
// Menu: Game home, Settings, How to play, Seat order, Round history, End game
await page.locator('.f-menu-btn').first().click();
const rows = await page.locator('dialog[open] button').allInnerTexts();
for (const want of ['Game home', 'Settings', 'How to play', 'Seat order', 'End game']) assert.ok(rows.some((r) => r.includes(want)), `Menu has ${want}: ${rows.join(' | ')}`);
await back(page); // Back closes the Menu and stays in the game
assert.equal(await page.locator('dialog[open]').count(), 0, 'Back closes the Menu');
assert.equal(await page.locator('.bar .f-menu-btn').count(), 1, 'and stays in the game');

// play the clues: laps default 2 -> 8 turns
const seen = [];
for (let i = 0; i < 120; i++) {
  const t = await text(page); const m = turns(t);
  if (m.length) { seen.push(m); await dock(page).click(); await page.waitForTimeout(80); continue; }
  if (await page.locator('.holdcard').count()) { await hold(page); await dock(page).click(); await page.waitForTimeout(80); continue; }
  if (/Vote/.test(t) && !(await dock(page).count())) break;
  if (await dock(page).count()) { await dock(page).click(); await page.waitForTimeout(80); continue; }
  break;
}
assert.equal(seen.length, 8, `2 laps of 4 players is 8 clue turns: ${JSON.stringify(seen.at(-1))}`);

// Resume after a reload: home offers Resume game
await reload(page);
assert.equal(await page.getByRole('button', { name: 'Resume game' }).count(), 1, 'home offers Resume game after a reload');
await tap(page, 'Resume game');
assert.equal(await page.locator('.bar .f-menu-btn').count(), 1, 'Resume returns to the game');
// leaving through the Menu keeps the game
await page.locator('.f-menu-btn').first().click(); await tap(page, /Game home/);
await page.locator('dialog[open]').getByRole('button', { name: /^(Leave game|Leave|Game home|Yes.*)$/ }).first().click().catch(() => {});
await page.waitForTimeout(300);
assert.equal(await page.getByRole('button', { name: 'Resume game' }).count(), 1, 'Game home keeps the game (Resume)');
assert.deepEqual(page.errors, [], 'no page errors');
await browser.close();
console.log(`odd-card flows e2e: ok ${process.env.BROWSER || 'chromium'} ${process.env.W || 390}`);
