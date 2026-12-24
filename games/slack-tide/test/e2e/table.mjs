// Whole games in a real browser: a TV-sized page and two phone-sized pages in one room, then one shared screen.
//   npx wrangler dev --port 8799      (another terminal, in games/slack-tide)
//   node test/e2e/table.mjs http://localhost:8799 [folder for pictures]
import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';

const BASE = process.argv[2] || 'http://localhost:8799';
const SHOTS = process.argv[3];
const exe = process.env.CHROMIUM_PATH; // a browser already on the machine, when it isn't Playwright's own
const browser = await (process.env.BROWSER === 'webkit' ? webkit.launch() : chromium.launch(exe ? { executablePath: exe } : {}));
const step = (t) => console.log(`- ${t}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];

async function page(width, height, scheme = 'light', path = '/') {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: scheme, serviceWorkers: 'block' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(String(e)));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(`${m.text()} ${m.location().url}`); });
  await p.goto(BASE + path);
  return p;
}
const shot = async (p, name) => { if (SHOTS) { await sleep(900); await p.screenshot({ path: `${SHOTS}/${name}.png` }); } };
const until = async (fn, what, ms = 30000) => { const end = Date.now() + ms; for (;;) { if (await fn()) return; if (Date.now() > end) throw new Error(`waited too long: ${what}`); await sleep(100); } };
const overflow = (p) => p.evaluate(() => [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight]);
const tap = (p, name) => p.getByRole('button', { name, exact: true }).click();

// Make this page's move, if it has one: the deepest reachable creature of some current, then columns until it is ready.
let turns = 0;
async function move(p) {
  if (!(await p.locator('.sl-turn.is-mine, .sl-play .sl-actions').count())) return false;
  const takes = p.locator('button.sl-take');
  const n = await takes.count();
  if (!n) return false;
  turns += 1;
  await takes.nth((turns * 5) % n).click();
  const drop = p.locator('[data-key="drop"]');
  for (let i = 0; i < 4 && (await drop.isDisabled()); i += 1) {
    const cols = p.locator('.sl-col:not(:disabled)');
    await cols.nth((turns + i * 2) % (await cols.count())).click();
  }
  await drop.click();
  return true;
}

step('the TV makes a room with nothing to type');
const tv = await page(1920, 1080);
await tap(tv, 'Play on a TV');
await tv.locator('.rm-big').waitFor();
const code = (await tv.locator('.rm-big').innerText()).trim();
assert.equal(await tv.locator('input').count(), 0);
await shot(tv, '01-tv-lobby-empty');

step('two phones join by the link');
const phones = [];
for (const [name, scheme] of [['Mira', 'light'], ['Theo', 'dark']]) {
  const p = await page(390, 844, scheme, `/?room=${code}`);
  await p.locator('#rm-join-name').fill(name);
  await tap(p, 'Join');
  await p.locator('.rm-lobby').waitFor();
  phones.push(p);
}
const [mira, theo] = phones;
await tap(mira, '3');
await until(async () => (await tv.locator('.sl-tvpeople li').count()) === 3, 'the TV lists three seats');
await shot(tv, '02-tv-lobby');
await shot(mira, '03-phone-lobby-host');
await tap(mira, 'Start game');
await mira.locator('.sl-play').waitFor();
await theo.locator('.sl-play').waitFor();
await tv.locator('.sl-tvpool').first().waitFor();
assert.equal(await tv.locator('.sl-tvpool').count(), 3);
await shot(mira, '04-phone-first-turn');
await shot(theo, '05-phone-waiting-dark');

step('a move half made shows ghosts and the points it would add');
await mira.locator('button.sl-take').nth(2).click();
await mira.locator('.sl-col').nth(0).click();
await mira.locator('.sl-col').nth(0).click();
await shot(mira, '06-phone-placing');
assert.equal((await overflow(mira))[0], 0, 'no sideways scroll on a phone');

step('play: a phone reloads partway and is back in its seat');
let moved = 0, reloaded = false, dropped = false, mid = false;
const end = Date.now() + 9 * 60e3;
while (!(await tv.locator('.sl-tvend').count())) {
  if (Date.now() > end) throw new Error('the game did not finish');
  for (const p of phones) if (!p.isClosed() && (await move(p))) { moved += 1; await sleep(250); }
  if (moved >= 4 && !reloaded) {
    reloaded = true;
    await theo.reload();
    await tap(theo, `Rejoin room ${code}`);
    await theo.locator('.sl-play').waitFor();
    assert.match(await theo.locator('.sl-mine h2').innerText(), /Your pool/);
  }
  if (moved >= 7 && !mid) { mid = true; await shot(tv, '07-tv-midgame'); await shot(mira, '08-phone-midgame'); }
  if (moved >= 10 && !dropped) {
    dropped = true;
    step('a phone goes away: the computer plays for it, then it comes back');
    const ctx = theo.context();
    await theo.goto('about:blank');
    await until(async () => { if (await move(mira)) await sleep(200); return /phone away/.test(await tv.locator('.sl-tvpools').innerText()); }, 'the TV says a phone is away');
    await shot(tv, '09-tv-phone-away');
    const filled = () => tv.locator('.sl-tvpool[aria-label="Theo"] .sl-tile').count();
    const before = await filled();
    await until(async () => { await move(mira); return (await filled()) > before; }, 'a computer played for Theo', 60000);
    await theo.goto(BASE);
    await tap(theo, `Rejoin room ${code}`);
    await theo.locator('.sl-play').waitFor();
    assert.equal(theo.context(), ctx);
    await until(async () => !/phone away/.test(await tv.locator('.sl-tvpools').innerText()), 'the TV sees it back');
  }
  await sleep(300);
}
step('final scores on the TV and both phones');
await mira.locator('.sl-end').waitFor();
await theo.locator('.sl-end').waitFor();
await shot(tv, '10-tv-final');
await shot(mira, '11-phone-final');
const totals = async (p) => (await p.locator('.sl-results__total').allInnerTexts()).join();
assert.equal(await totals(tv), await totals(mira));
assert.equal(await totals(tv), await totals(theo));
assert.ok((await overflow(tv)).every((n) => n <= 0), `the TV fits one screen: ${await overflow(tv)}`);

step('four pools on a smaller TV, in the dark');
await tap(mira, 'Change players');
await mira.locator('.rm-lobby').waitFor();
await tap(mira, '4');
const tv2 = await page(1280, 720, 'dark', '/?tv');
await tv2.evaluate((c) => localStorage.setItem('slack-tide:tv', c), code);
await tv2.reload();
await until(async () => (await tv2.locator('.sl-tvpeople li').count()) === 4, 'the second TV shows the same room');
await shot(tv2, '12-tv720-lobby-dark');
await tap(mira, 'Start game');
await tv2.locator('.sl-tvpool').nth(3).waitFor();
for (let i = 0; i < 40 && (await tv2.locator('.sl-tvpool .sl-tile').count()) < 14; i += 1) { for (const p of phones) await move(p); await sleep(700); }
await shot(tv2, '13-tv720-four-dark');
assert.ok((await overflow(tv2)).every((n) => n <= 0), `the small TV fits one screen: ${await overflow(tv2)}`);
for (const p of [tv, tv2, ...phones]) await p.context().close();

step('one shared screen: a person against a computer, to the end, with a reload');
const solo = await page(1280, 800);
await shot(solo, '14-laptop-home');
await tap(solo, 'Play on this screen');
await shot(solo, '15-laptop-setup');
await tap(solo, 'Start');
await solo.locator('.sl-play').waitFor();
let mine = 0, back = false;
while (!(await solo.locator('.sl-end').count())) {
  if (await move(solo)) mine += 1;
  if (mine === 3 && !back) { back = true; await shot(solo, '16-laptop-play'); await solo.reload(); await solo.locator('[data-act="resume"]').click(); await solo.locator('.sl-play').waitFor(); }
  await sleep(300);
}
await shot(solo, '17-laptop-final');

step('phone home and help');
const ph = await page(390, 844);
await shot(ph, '18-phone-home');
assert.equal((await overflow(ph))[0], 0);
await ph.goto(`${BASE}/help`);
await shot(ph, '19-phone-help');

assert.deepEqual(errors, []);
console.log('all good');
await browser.close();
