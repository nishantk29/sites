// One end-to-end script for the standard host, join and lobby, run by each room game's test/e2e/lobby.e2e.mjs
// (docs/design-standard.md, "Host, join and lobby"). It needs a browser and a dev server: see scripts/e2e-lib.mjs
// (BASE, BROWSER=webkit|brave, W and H for the viewport, SCHEME).
//   host taps "Host a game", types a name, presses Enter (Safari too) -> the lobby with the code card
//   Start is disabled and says how many more players
//   the Host picks non-default settings; a SECOND browser context joins by typing the code and a name
//   both lobbies list both people (Host badge, This phone), the guest sees the settings, no text is under 15px
//   the Host starts; the guest is in the game; reloading the Host and then the guest brings each back to the same room
import { launch, openPhone, tap, BASE, assert, reload } from './e2e-lib.mjs';

// `hostPlays: false` (Clue Board, Mafia Night): the Host judges and is not listed or counted. `countListed: true` asserts that the
// "Players (n of max)" heading equals the number of player rows, on every lobby the flow looks at.
export async function lobbyFlow({ game, startLabel = 'Start game', min = 2, hostSettings = async () => {}, guestSees = async () => {}, inGame = async (page) => (await page.locator('.rm-qr').count()) === 0, guests = 1, codeLen = 6, beforeStart = async () => {}, joinPath = (code) => `/?room=${code}`, start = null, hostPlays = true, countListed = false }) {
  const startRe = startLabel instanceof RegExp ? startLabel : new RegExp(`^\\s*${startLabel}\\s*$`);
  const browser = await launch();
  const host = await openPhone(browser, { url: BASE });
  await tap(host, 'Host a game');
  assert.equal(await host.locator('#rm-host-name').count(), 1, 'the Host step asks for "Your name"');
  await host.locator('#rm-host-name').fill('Asha');
  await host.keyboard.press('Enter'); // Enter submits, in Safari too
  await host.locator('.rm-qr').first().waitFor({ timeout: 10000 });
  const code = (await host.locator('.rm-big').first().innerText()).trim();
  assert.match(code, new RegExp(`^[A-Z]{${codeLen}}$`), 'a room code shows, big');

  const startBtn = host.locator('button:visible').filter({ hasText: startRe }).first();
  if (min > 1) {
    assert.equal(await startBtn.isDisabled(), true, 'Start is disabled with one player');
    assert.match(await host.locator('.rm-status').innerText(), /Waiting for \d more players?\. This game needs/, 'and says how many more');
  } else assert.equal(await startBtn.isDisabled(), false, 'computers play the empty seats, so one person can start');
  await hostSettings(host);

  // the guest joins by typing the code, in a second browser context
  const guest = await openPhone(browser, { url: BASE });
  await tap(guest, 'Join a game');
  await guest.locator('#rm-join-code').fill('abc');
  await guest.locator('#rm-join-name').fill('Ben');
  await guest.keyboard.press('Enter');
  assert.match(await guest.locator('.rm-error').innerText(), /code is \d letters/, 'a short code says so');
  const nope = 'Z'.repeat(codeLen);
  await guest.locator('#rm-join-code').fill(nope);
  await guest.keyboard.press('Enter');
  await guest.locator('.rm-error', { hasText: new RegExp(`There is no room ${nope}`) }).waitFor({ timeout: 5000 });
  await guest.locator('#rm-join-code').fill(code.toLowerCase());
  assert.equal(await guest.locator('#rm-join-code').inputValue(), code, 'the code field upper-cases');
  await guest.keyboard.press('Enter');
  await guest.locator('.rm-qr').first().waitFor({ timeout: 10000 });

  for (const [who, page] of [['host', host], ['guest', guest]]) {
    await page.locator('.rm-player', { hasText: 'Ben' }).waitFor({ timeout: 8000 });
    const names = await page.locator('.rm-player .rm-name').allInnerTexts();
    if (hostPlays) {
      assert.ok(names.includes('Asha') && names.includes('Ben'), `the ${who}'s lobby lists both players`);
      assert.equal(await page.locator('.rm-player .rm-tag', { hasText: 'This phone' }).count(), 1, `${who}: one "This phone" tag`);
      assert.equal(await page.locator('.rm-badge', { hasText: 'Host' }).count(), 1, `${who}: one Host badge`);
    } else {
      assert.ok(names.includes('Ben') && !names.includes('Asha'), `the ${who}'s lobby lists the players, not the Host who judges`);
      assert.equal(await page.locator('.rm-badge', { hasText: 'Host' }).count(), 0, `${who}: no Host row, so no Host badge`);
    }
    if (countListed) {
      // the heading's number is the number of rows under it (Clue Board and Mafia Night list only the people who play)
      const heading = (await page.locator('.rm-side .rm-title').first().innerText()).trim();
      const m = heading.match(/^Players \((\d+) of \d+\)$/);
      assert.ok(m, `${who}: the heading counts players, got "${heading}"`);
      assert.equal(Number(m[1]), await page.locator('.rm-side .rm-player').count(), `${who}: the heading's count equals the players listed`);
    }
    const small = await page.evaluate(() => [...document.querySelectorAll('.rm *')].filter((e) => e.children.length === 0 && e.textContent.trim() && getComputedStyle(e).display !== 'none' && parseFloat(getComputedStyle(e).fontSize) < 15).map((e) => e.className + ':' + e.textContent.trim().slice(0, 20)));
    assert.deepEqual(small, [], `${who}: nothing under 15px in the lobby`);
  }
  await guestSees(guest);
  for (let i = 1; i < guests; i++) {
    const more = await openPhone(browser, { url: `${BASE}${joinPath(code)}` });
    await more.locator('#rm-join-name').fill(`Guest${i}`);
    await more.keyboard.press('Enter');
    await more.locator('.rm-qr').first().waitFor({ timeout: 10000 });
  }
  await host.waitForTimeout(600);
  await beforeStart(host);
  assert.equal(await guest.locator('button:visible').filter({ hasText: startRe }).count(), 0, 'a guest has no Start');
  assert.ok(!(await startBtn.isDisabled()), 'Start is on with enough players');

  if (start) await start(host); // a game whose Host sets up in steps (Quest Night, The Gilded Chamber) walks them here
  else await startBtn.click();
  await guest.waitForFunction(() => !document.querySelector('.rm-qr'), null, { timeout: 8000 });
  await host.waitForFunction(() => !document.querySelector('.rm-qr'), null, { timeout: 8000 });
  assert.ok(await inGame(guest), 'the guest sees the game');

  // a reload rejoins the same room: Host, then guest
  await reload(host); await host.waitForTimeout(800);
  assert.equal(await host.locator('.rm-qr').count(), 0, 'the Host is back in the game, not at home');
  await reload(guest); await guest.waitForTimeout(800);
  assert.ok(await inGame(guest), 'the guest is back in the game after a reload');
  assert.deepEqual([...host.errors, ...guest.errors], []);
  await browser.close();
  console.log(`${game} lobby e2e: ok`, code, process.env.BROWSER || 'chromium', process.env.W || 390);
}
