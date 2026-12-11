// Own phones in the browser: a Host and five joiners (SIX phones, the most a room holds) in separate browser contexts, a
// seventh refused. The Host's menu has the Host's items, a joiner's only Game home, How to play and Room and players.
// Everyone sees only their own dice; the player to move calls exact (Calza) and every phone sees the cups and the result.
// Back in a game opens the menu instead of leaving, and a reload rejoins the same room.
// Run: `npx wrangler dev` here, then `node test/e2e/phones.e2e.mjs` (BASE, PW_CHROMIUM, PW_ENGINE: scripts/e2e-lib.mjs).
import { launch, openPhone, tap, BASE, assert, reload, back } from '../../../../scripts/e2e-lib.mjs';

const browser = await launch();
const host = await openPhone(browser);
await tap(host, 'Play on everyone’s phones');
assert.match(await host.locator('main').innerText(), /2 to 6 players/);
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
const joiners = [];
for (const n of ['Ben', 'Cal', 'Dee', 'Eve', 'Fay']) joiners.push(await join(n));
const late = await join('Gus'); // the seventh phone
assert.match(await late.locator('body').innerText(), /full/i, 'a seventh phone is refused');
const [ben] = joiners;
const all = [host, ...joiners];
await tap(host, 'Deal the dice');
await host.waitForTimeout(800);
assert.equal(await host.locator('.counts li').count(), 6);

const menu = async (page) => {
  await tap(page, 'Menu');
  return page.locator('dialog.f-menu [data-menu]').evaluateAll((els) => els.map((e) => e.dataset.menu));
};
assert.deepEqual(await menu(host), ['home', 'help', 'room', 'end']);
await back(host);
assert.deepEqual(await menu(ben), ['home', 'help', 'room']);
await back(ben); // Back closes the menu first
assert.equal(await ben.locator('dialog.f-menu[open]').count(), 0);
await back(ben); // Back in the game, no menu open: opens the menu rather than leaving
assert.equal(await ben.locator('dialog.f-menu[open]').count(), 1, 'Back opens the Host menu in a game');
await ben.keyboard.press('Escape');

// the first bidder bids; the next phone calls exact; every phone sees the cups and the call
const turnPage = async () => {
  for (const p of all) if (/Your turn/.test(await p.locator('h1.say').innerText())) return p;
  throw new Error('nobody has the turn');
};
const opener = await turnPage();
assert.equal(await opener.locator('.faces .face').first().isDisabled(), true, 'ones are not offered as an opening bid');
await tap(opener, /^Bid 1 two$/);
await opener.waitForTimeout(500);
const caller = await turnPage();
assert.notEqual(caller, opener);
assert.ok((await caller.locator('button:visible').allInnerTexts()).map((t) => t.trim()).includes('Call exact'));
await tap(caller, 'Call exact');
await caller.waitForTimeout(600);
for (const p of all) {
  assert.match(await p.locator('h1.say').innerText(), /called exact/);
  assert.equal(await p.locator('ul.cups li').count(), 6, 'every cup is on every phone');
}
await tap(host, 'Next round');
await host.waitForTimeout(600);
for (const p of all) assert.match(await p.locator('.progress').first().innerText(), /Round 2/);

// reload rejoins the same room
await reload(ben);
assert.match(await ben.locator('body').innerText(), new RegExp(code));
assert.deepEqual(all.concat(late).flatMap((p) => p.errors), []);
await browser.close();
console.log('bluff-dice phones e2e: ok');
