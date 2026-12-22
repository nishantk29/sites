// Four real pages in one Hearts room, two of them phones and two of them laptops, light and dark: open, join by link, pass,
// play, reload in the middle of a trick, lose the network and get it back, a phone that goes away, and a whole game.
//   cd games/hearts && npx wrangler dev --port 8787     (another terminal)
//   BROWSER=webkit node test/e2e/together.e2e.mjs        SHOTS=<folder> also saves a picture of every screen
//   GAMES=3 plays three whole games in the same room; in each, someone else drops out and comes back
import { launch, tap, assert, BASE } from '../../../../scripts/e2e-lib.mjs';

const SHOTS = process.env.SHOTS;
const browser = await launch();
const step = (t) => console.log(`- ${t}`);
const LOOKS = [
  { tag: '390-light', width: 390, height: 844, scheme: 'light' },
  { tag: '390-dark', width: 390, height: 844, scheme: 'dark' },
  { tag: '1280-light', width: 1280, height: 800, scheme: 'light' },
  { tag: '1280-dark', width: 1280, height: 800, scheme: 'dark' },
];

const NAMES = ['Nia', 'Ben', 'Cleo', 'Dev'];

async function phone(look, url = BASE) {
  const ctx = await browser.newContext({ viewport: { width: look.width, height: look.height }, colorScheme: look.scheme, serviceWorkers: 'block' });
  // Keeps hold of the page's sockets, so a test can cut one the way a tunnel would.
  await ctx.addInitScript(() => { const W = window.WebSocket; window.sockets = []; window.WebSocket = class extends W { constructor(...a) { super(...a); window.sockets.push(this); } }; });
  const page = await ctx.newPage();
  page.look = look; page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(url);
  return page;
}
const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(700); await page.screenshot({ path: `${SHOTS}/${name}-${page.look.tag}.png`, fullPage: false }); } };
const h1 = (page) => page.locator('h1:visible').first().innerText();
const wide = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const until = async (fn, what, ms = 20000) => { const end = Date.now() + ms; for (;;) { if (await fn()) return; if (Date.now() > end) throw new Error(`waited too long: ${what}`); await new Promise((r) => setTimeout(r, 60)); } };
const handIds = (page) => page.locator('.ht-hand [data-id]').evaluateAll((els) => els.map((e) => e.dataset.id));

// Do whatever this page is being asked to do. Returns what it did, or null.
async function act(page) {
  const what = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('.ht-hand button.ht-card--ok')];
    const head = document.querySelector('h1')?.textContent || '';
    if (/the game$/.test(head)) return 'over';
    if ([...document.querySelectorAll('button')].some((b) => b.textContent === 'Next hand')) return 'next';
    if (/^Pass three/.test(head) && cards.length) return 'pass';
    return head === 'Your turn' && cards.length ? 'play' : null;
  });
  const pick = async (i) => page.locator('.ht-hand button.ht-card--ok').nth(i).click({ position: { x: 12, y: 24 } });
  if (what === 'next') await tap(page, 'Next hand');
  if (what === 'pass') { for (const i of [0, 4, 8]) await pick(i); await tap(page, /^Pass to /); }
  if (what === 'play') { await pick(0); await page.locator('.ht-actions button', { hasText: 'Play' }).click(); }
  return what;
}

step('home, and the solo game is untouched by rooms');
for (const look of LOOKS) {
  const p = await phone(look);
  const loaded = [];
  p.on('request', (r) => loaded.push(new URL(r.url()).pathname));
  await p.reload();
  await p.waitForTimeout(300);
  assert.ok(!loaded.some((u) => /^\/rooms\/|online\.js|\/api\/|\/ws\//.test(u)), 'home loads no room code');
  await shot(p, '01-home');
  assert.ok(await wide(p) <= 0);
  await p.context().close();
}

step('the host types a name and is in the room');
let host = null;
for (const look of [LOOKS[1], LOOKS[2], LOOKS[3], LOOKS[0]]) {
  const p = await phone(look);
  await tap(p, 'Host a game');
  await p.locator('#rm-host-name').waitFor();
  await shot(p, '02-host-name');
  await p.locator('#rm-host-name').fill('Nia');
  await p.keyboard.press('Enter');
  await p.locator('.rm-big').waitFor();
  assert.equal(await p.locator('.rm-qr svg').count(), 1);
  await shot(p, '02-lobby-host-alone');
  if (host) await host.context().close();
  host = p;
}
const code = await host.locator('.rm-big').innerText();
assert.match(code, /^[A-Z]{6}$/);

step('guests open the link and are asked only for a name');
const guests = [];
for (const [i, name] of NAMES.slice(1).entries()) {
  const p = await phone(LOOKS[i + 1], `${BASE}/?room=${code}`);
  await p.locator('#rm-join-name').waitFor();
  assert.equal(await p.locator('input:visible').count(), 1);
  if (i !== 1) await shot(p, '03-join');
  await p.locator('#rm-join-name').fill(name);
  await tap(p, 'Join');
  await p.getByText('The Host starts the game').waitFor();
  guests.push(p);
  if (i === 0) { await shot(host, '04-lobby-host-two'); await shot(p, '05-lobby-guest'); }
}
const all = [host, ...guests];
for (const p of all) { await until(async () => (await p.locator('.rm-player').count()) === 4 && !(await p.getByText('Open seat').count()), 'four people in the lobby'); await shot(p, '06-lobby-full'); }

step('the host starts; everyone passes at once');
await tap(host, 'Start game');
for (const p of all) await until(async () => /^Pass three/.test(await h1(p)), 'the pass');
const hands = await Promise.all(all.map(handIds));
assert.equal(new Set(hands.flat()).size, 52, 'four different hands');
for (const p of all) await shot(p, '07-pass');
for (const [i, p] of all.entries()) {
  const html = await p.content();
  for (const [j, hand] of hands.entries()) if (i !== j) assert.ok(!hand.some((id) => html.includes(`data-id="${id}"`)), 'no one else’s card is on this page');
}
await act(all[0]); await act(all[1]);
await until(async () => (await h1(all[0])) === 'Cards passed', 'the first passer waits');
for (const p of all.slice(0, 2)) await shot(p, '08-pass-waiting');
await act(all[2]); await act(all[3]);
for (const p of all) await until(async () => !/pass/i.test(await h1(p)), 'the first trick');

const turn = async () => { for (const p of all) if (!p.isClosed() && (await h1(p)) === 'Your turn') return p; return null; };
step('exactly one page has the turn, and it says so');
await until(turn, 'someone’s turn');
await act(await turn());
await until(turn, 'the next turn');
for (const p of all) await until(async () => (await p.locator('.ht-trick .ct-card').count()) >= 1, 'the card on every page');

step('a reload in the middle of a trick comes back to the same table');
let up = await turn();
const before = { hand: await handIds(up), trick: await up.locator('.ht-trick .ct-card').count() };
await up.reload();
await until(async () => (await h1(up)) === 'Your turn', 'the same turn after a reload');
assert.deepEqual(await handIds(up), before.hand);
assert.equal(await up.locator('.ht-trick .ct-card').count(), before.trick);
await act(up);

const seen = new Set();
for (let i = 0; i < 60 && seen.size < 4; i += 1) {
  const p = await turn();
  if (p && !seen.has(p)) { seen.add(p); await shot(p, '09-your-turn'); for (const o of all) if (o !== p && !o.waited) { o.waited = true; await shot(o, '10-not-your-turn'); } }
  if (p) await act(p);
  await host.waitForTimeout(80);
}

step('losing the network shows a small line, and the card tapped meanwhile is played when it comes back');
await until(turn, 'a turn');
up = await turn();
// setOffline does not cut an open WebSocket in every engine, so the socket is closed by hand.
await up.context().setOffline(true);
await up.evaluate(() => window.sockets.at(-1).close());
await up.getByText('Your seat is kept.', { exact: false }).waitFor();
await shot(up, '10b-offline');
const left = (await handIds(up)).length;
await act(up);
assert.equal((await handIds(up)).length, left - 1, 'the card moves at once');
await up.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); // the phone is locked and unlocked meanwhile
await up.waitForTimeout(500);
assert.equal((await handIds(up)).length, left - 1, 'and stays on the table while there is no connection');
await up.context().setOffline(false);
await until(async () => (await turn()) && (await turn()) !== up || (await h1(up)) === 'Your turn', 'the game goes on', 30000);
assert.equal((await handIds(up)).length, left - 1, 'played once');

step('someone drops: they are marked away, a computer plays for them, and they get their seat back');
// Closing the page is what a flat battery or a closed tab looks like; the phone keeps what it had stored.
async function leaveAndLater(i) {
  const old = all[i], kept = await old.context().storageState();
  const errors = old.errors;
  await old.context().close();
  return async () => {
    const ctx = await browser.newContext({ viewport: { width: old.look.width, height: old.look.height }, colorScheme: old.look.scheme, serviceWorkers: 'block', storageState: kept });
    const p = await ctx.newPage();
    p.look = old.look; p.errors = errors;
    p.on('pageerror', (e) => p.errors.push(String(e)));
    await p.goto(BASE);
    await until(async () => (await p.locator('.ht-hand [data-id], .ht-scores').count()) > 0, `${NAMES[i]} is back at the table`);
    all[i] = p;
    return p;
  };
}
await until(turn, 'a turn');
for (let i = 0; i < 6 && (await turn()) !== all[1]; i += 1) { const p = await turn(); if (p) await act(p); await host.waitForTimeout(200); await until(turn, 'a turn'); }
const benBack = await leaveAndLater(1);
await until(async () => (await host.getByText('away', { exact: true }).count()) > 0, 'Ben is marked away');
await host.getByText('Ben’s phone is away.', { exact: false }).waitFor();
for (const p of [all[0], all[2], all[3]]) await shot(p, '11-someone-away');
await until(async () => (await turn()) !== null, 'a computer plays Ben’s card after the grace period', 40000);
await benBack();
await until(async () => (await host.getByText('away', { exact: true }).count()) === 0, 'and no longer away');

// Everyone's final scores by name, so four phones can be compared.
const finals = (page, me) => page.locator('.ht-score').evaluateAll((rows, name) => rows.map((r) => `${r.querySelector('.ht-score__name').textContent.replace(/^You$/, name)}: ${r.querySelector('.ht-score__total').textContent}`).sort().join(', '), me);

let shotHand = false;
async function playOut(game) {
  // In each game one guest vanishes in the second hand and comes back while the others play on.
  const goer = 1 + (game % 3);
  let comeBack = null, left = false, away = 0;
  const end = Date.now() + Number(process.env.GAME_MS || 480000);
  for (;;) {
    const did = [];
    for (const [i, p] of all.entries()) {
      if (p.isClosed()) { did.push('gone'); continue; }
      const what = await p.evaluate(() => ([...document.querySelectorAll('button')].some((b) => b.textContent === 'Next hand') ? 'scores' : ''));
      if (what && !shotHand) {
        shotHand = true;
        for (const q of all) { await until(async () => (await q.getByText('Scores so far').count()) > 0, 'hand scores'); await shot(q, '12-hand-scores'); }
        await tap(all[2], 'Next hand'); await shot(all[2], '13-hand-scores-waiting');
      }
      did.push(await act(all[i]));
    }
    if (!left && (await host.getByText(/Hand 2, pass/).count())) { left = true; away = Date.now(); comeBack = await leaveAndLater(goer); }
    if (comeBack && Date.now() - away > 25000) { await comeBack(); comeBack = null; }
    if (did.every((d) => d === 'over')) break;
    if (Date.now() > end) throw new Error('the game did not finish');
    await host.waitForTimeout(20);
  }
  assert.ok(left && !comeBack, 'someone really did leave and come back');
  const cards = await Promise.all(all.map((p, i) => finals(p, NAMES[i])));
  assert.equal(new Set(cards).size, 1, `every phone shows the same scores: ${cards.join(' | ')}`);
  for (const p of all) { if (!game) await shot(p, '14-final-scores'); assert.ok(await wide(p) <= 0, 'nothing sticks out sideways'); }
  console.log(`  game ${game + 1}, ${NAMES[goer]} left and came back: ${cards[0]}`);
}

const GAMES = Number(process.env.GAMES || 1);
for (let game = 0; game < GAMES; game += 1) {
  step(`game ${game + 1} of ${GAMES}, to the final scores`);
  await playOut(game);
  if (game + 1 < GAMES) { await tap(host, 'Play again'); for (const p of all) await until(async () => /^Pass three/.test(await h1(p)), 'a new game'); }
}

step('the host starts another with the same people');
await tap(host, 'Play again');
for (const p of all) await until(async () => /^Pass three/.test(await h1(p)), 'a new game');

step('the host leaves and the others play on');
await host.getByRole('button', { name: 'Menu' }).click();
await tap(host, /^Leave game/);
await tap(host, 'Leave game', { within: 'dialog[open].f-confirm' }).catch(() => {});
await tap(host, 'Leave', { within: 'dialog[open]' }).catch(() => {});
await host.getByText('Host a game').waitFor();
const others = all.slice(1);
for (const p of others) await act(p);
await until(async () => { for (const p of others) if (!/pass/i.test(await h1(p))) return true; return false; }, 'the pass goes through without the host');
for (const p of all) assert.deepEqual(p.errors, []);
await browser.close();
console.log('ok');
