// A whole evening in real browsers: one TV-sized page and three phone-sized pages in one room.
//   npx wrangler dev --port 8801        (another terminal, in games/front-room)
//   node test/e2e/party.mjs http://localhost:8801 [folder for pictures]
// Env: CHROMIUM_PATH (a browser already on the machine), BROWSER=webkit, TV=1920x1080, GAMES=lines,hands (default: all), MOTION=1, STORAGE=off.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { play as playHands } from './hands.play.mjs';
import { play as playWords } from './words.play.mjs';

const require = createRequire(import.meta.url);
const pw = (() => { try { return require('playwright'); } catch { return require(process.env.PW || '/opt/node22/lib/node_modules/playwright'); } })();
const BASE = process.argv[2] || 'http://localhost:8801';
const SHOTS = process.argv[3];
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const exe = process.env.CHROMIUM_PATH;
// A live address is reached through the machine's proxy when it has one (cloud threads).
const via = process.env.HTTPS_PROXY && !/localhost|127\.0\.0\.1/.test(process.argv[2] || '') ? { proxy: { server: process.env.HTTPS_PROXY } } : {};
const browser = await (process.env.BROWSER === 'webkit' ? pw.webkit.launch(via) : pw.chromium.launch({ ...via, ...(exe ? { executablePath: exe } : {}) }));
const [TVW, TVH] = (process.env.TV || '1280x720').split('x').map(Number);
const step = (t) => console.log(`- ${t}`);
// MOTION=1 measures smoothness: frame lengths on every page for the whole run, the second phone slowed four times, and
// a film strip of the TV saved beside the screenshots.
const MOTION = !!process.env.MOTION;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];

async function page(width, height, scheme = 'light', path = '/', ctx = null) {
  ctx = ctx || await browser.newContext({ viewport: { width, height }, colorScheme: scheme, serviceWorkers: 'block', hasTouch: width < 600 });
  const p = await ctx.newPage();
  if (MOTION) await p.addInitScript(() => { // every frame's length, and every long task, for the smoothness report
    window.__frames = []; window.__long = [];
    let last = 0; const tick = (t) => { if (last) window.__frames.push(t - last); last = t; requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push(Math.round(e.duration)); }).observe({ entryTypes: ['longtask'] }); } catch {}
  });
  p.on('pageerror', (e) => errors.push(String(e)));
  // The live site's visitor counter is on a host a test machine may not reach; that is not a fault in the page.
  p.on('console', (m) => { if (m.type() === 'error' && !/cloudflareinsights/.test(m.location().url) && !(via.proxy && /Access-Control-Allow-Origin\. Status code: 403/.test(m.text()))) errors.push(`${m.text()} ${m.location().url}`); });
  // STORAGE=off: the browser refuses storage, as Safari can in private windows or with cookies blocked.
  if (process.env.STORAGE === 'off') await p.addInitScript(() => {
    const no = () => { throw new DOMException('The operation is insecure.', 'SecurityError'); };
    for (const k of ['getItem', 'setItem', 'removeItem', 'clear', 'key']) Storage.prototype[k] = no;
  });
  await p.goto(BASE + path);
  return p;
}
let shotN = 0;
const shot = async (p, name, wait = 700) => { if (SHOTS) { await sleep(wait); await p.screenshot({ path: `${SHOTS}/${String(++shotN).padStart(2, '0')}-${name}.png` }); } };
const until = async (fn, what, ms = 40000) => { const end = Date.now() + ms; for (;;) { if (await fn()) return; if (Date.now() > end) throw new Error(`waited too long: ${what}`); await sleep(100); } };
const has = (p, sel) => p.locator(sel).count().then((n) => n > 0);
const tap = (p, name) => p.getByRole('button', { name, exact: true }).click();
// Nothing on a phone may hang off the side, and the thing to press must be on the first screen without scrolling.
async function fits(p, sel, what) {
  const r = await p.evaluate((s) => {
    const el = [...document.querySelectorAll(s)].filter((e) => !e.closest('.is-leaving')).pop();
    const b = el?.getBoundingClientRect();
    return { wide: document.documentElement.scrollWidth - innerWidth, bottom: b ? Math.round(b.bottom) : null, top: b ? Math.round(b.top) : null, h: innerHeight, y: scrollY };
  }, sel);
  assert.ok(r.wide <= 0, `${what}: the page is ${r.wide}px wider than the phone`);
  assert.ok(r.bottom !== null && r.top >= 0 && r.bottom <= r.h && r.y === 0, `${what}: ${sel} is off the first screen (${JSON.stringify(r)})`);
}

// Draw a few real lines on the pad with a finger-like pointer.
async function scribble(p, k = 0) {
  const box = await p.locator('.fr-pad').boundingBox();
  if (box.width <= 200) await p.screenshot({ path: '/tmp/small-pad.png' });
  assert.ok(box.width > 200, `the pad is big enough to draw on (${Math.round(box.width)}px)`);
  const at = (x, y) => [box.x + box.width * x, box.y + box.height * y];
  const lines = [[[0.2, 0.8], [0.35, 0.3 + k * 0.05], [0.5, 0.75], [0.65, 0.3], [0.8, 0.8]], [[0.2, 0.2], [0.8, 0.2 + k * 0.1]], [[0.5, 0.45], [0.5, 0.46]]];
  for (const [i, line] of lines.entries()) {
    if (i === 1) await p.getByRole('radio', { name: 'Blue' }).click();
    await p.mouse.move(...at(...line[0]));
    await p.mouse.down();
    for (const pt of line.slice(1)) await p.mouse.move(...at(...pt), { steps: 8 });
    await p.mouse.up();
  }
}

// ---------- the room ----------
step(`the TV (${TVW} by ${TVH}) makes a room with nothing to type`);
const tv = await page(TVW, TVH);
await shot(tv, 'home-big-screen');
await tap(tv, 'Use this screen as the TV');
await tv.locator('.fr-join__code').waitFor();
const code = (await tv.locator('.fr-join__code').innerText()).trim();
assert.match(code, /^[A-Z]{6}$/);
assert.equal(await tv.locator('input').count(), 0);
await shot(tv, 'tv-lobby-empty');

step('three phones join by the link; the first one in is the Host');
const people = [['Mira', 'light', 390, 664], ['Theo', 'dark', 375, 548], ['Priyanka-Louise', 'light', 430, 800]];
const phones = [];
for (const [name, scheme, w, hgt] of people) {
  const p = await page(w, hgt, scheme, `/?room=${code}`);
  if (!phones.length) { await fits(p, 'button[type="submit"]', 'join form'); await shot(p, 'phone-join'); }
  await p.locator('#rm-join-name').fill(name);
  await tap(p, 'Join');
  await p.locator('.rm-lobby').waitFor();
  phones.push(p);
}
await until(async () => (await tv.locator('.fr-person').count()) === 3, 'three names on the TV');
if (MOTION && browser.browserType().name() === 'chromium') {
  const slow = await phones[1].context().newCDPSession(phones[1]);
  await slow.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const film = await tv.context().newCDPSession(tv);
  let n = 0;
  mkdirSync(`${SHOTS}/film`, { recursive: true });
  film.on('Page.screencastFrame', async (f) => {
    writeFileSync(`${SHOTS}/film/${String(++n).padStart(5, '0')}-${Math.round(f.metadata.timestamp * 1000)}.jpg`, Buffer.from(f.data, 'base64'));
    film.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await film.send('Page.startScreencast', { format: 'jpeg', quality: 60, maxWidth: 640, maxHeight: 360 });
}
assert.equal(await phones[0].getByRole('button', { name: 'Start game' }).count(), 1, 'the first phone in can start');
assert.equal(await phones[1].getByRole('button', { name: 'Start game' }).count(), 0);
await shot(tv, 'tv-lobby-three');
await shot(phones[0], 'phone-lobby-host');
await shot(phones[1], 'phone-lobby-guest-dark');

const GAMES = (process.env.GAMES || 'hands,words,lines').split(',');
const kit = { tv, phones, tap, until, has, shot, fits, step, sleep, assert };
const plays = { lines: playLines, hands: () => playHands(kit), words: () => playWords(kit) };
for (const [i, g] of GAMES.entries()) {
  if (i > 0) { await tap(phones[0], 'Pick another game'); await phones[0].locator('.rm-lobby').waitFor(); }
  await plays[g]();
}

// ---------- Line by Line ----------
async function playLines() {
  step('Line by Line: one round, to keep the run short');
  if (await has(phones[0], '.fr-options button:has-text("Line by Line")')) await phones[0].locator('.fr-options button:has-text("Line by Line")').click();
  await phones[0].getByRole('button', { name: 'Short', exact: true }).click();
  await until(() => phones[0].getByRole('button', { name: 'Short', exact: true }).getAttribute('aria-pressed').then((v) => v === 'true'), 'one round chosen');
  await phones[0].evaluate(() => scrollTo(0, 0)); // with a game picker the settings are further down; Start has to be there without them
  await fits(phones[0], '.rm-start .f-btn', 'Start game');
  await tap(phones[0], 'Start game');

  step('everyone draws on their phone; the TV shows who has handed in, never what');
  for (const p of phones) await p.locator('.fr-pad').waitFor();
  const prompts = [];
  for (const p of phones) prompts.push((await p.locator('.ln-ask h1').innerText()).trim());
  assert.equal(new Set(prompts).size, 3, 'three different things to draw');
  const tvText = (await tv.locator('.fr-canvas').innerText()).toLowerCase();
  for (const w of prompts) assert.ok(!tvText.includes(w.toLowerCase()), 'the TV does not show a thing to draw');
  for (const [i, p] of phones.entries()) { await fits(p, '.ln-toolrow .f-btn--primary', `pad on phone ${i + 1}`); await scribble(p, i); }
  await shot(phones[0], 'phone-pad');
  await shot(phones[1], 'phone-pad-small-dark');
  await shot(tv, 'tv-drawing');
  await tap(phones[0], 'Swap').catch(() => {});
  await tap(phones[0], 'Hand it in');
  await phones[0].locator('.ln-handed').waitFor();
  await until(async () => (await tv.locator('.fr-chip.is-on').count()) === 1, 'the TV marks one drawing in');
  await shot(phones[0], 'phone-handed-in');
  await shot(tv, 'tv-drawing-one-in');

  // With storage refused a closed page cannot know its seat again, so that mode leaves this step out.
  if (process.env.STORAGE !== 'off') {
    step('one phone drops out mid-round and comes back to its own drawing');
    const ctx1 = phones[1].context();
    await phones[1].close();
    await until(async () => (await tv.locator('.fr-chip').count()) === 3, 'the dropped player keeps their seat');
    phones[1] = await page(375, 548, 'dark', '/', ctx1);
    // Closing the page hands in what was on the pad, so nothing is lost; back in the room, they can still change it.
    await phones[1].locator('.ln-handed, .fr-pad').first().waitFor();
    if (await has(phones[1], '.ln-handed')) { await shot(phones[1], 'phone-back-in-the-room'); await tap(phones[1], 'Change it'); }
  }
  await phones[1].locator('.fr-pad').waitFor();
  await scribble(phones[1], 4);
  await tap(phones[1], 'Hand it in');
  await tap(phones[2], 'Hand it in');

  for (let n = 1; n <= 3; n++) {
    step(`drawing ${n}: the TV plays it back; two phones answer, the artist watches`);
    await until(() => has(tv, '.ln-show:not(.is-leaving):not(.is-revealed)'), `drawing ${n} on the TV`);
    await until(async () => { for (const p of phones) if (!(await has(p, '.ln-guess:not(.is-leaving), .ln-artist-wait:not(.is-leaving)'))) return false; return true; }, 'phones ready');
    const guessers = [];
    for (const p of phones) if (await has(p, '.ln-guess:not(.is-leaving)')) guessers.push(p);
    assert.equal(guessers.length, 2);
    const artist = phones.find((p) => !guessers.includes(p));
    const truth = (await artist.locator('.ln-artist-wait h1').innerText()).trim();
    await fits(guessers[0], '.ln-answers', 'six answers');
    await until(() => guessers[0].locator('.ln-answer').first().isEnabled(), 'answers open');
    if (n === 1) { await sleep(5000); await shot(tv, 'tv-playback', 0); await shot(guessers[0], 'phone-answers', 0); await shot(artist, 'phone-artist', 0); }
    await guessers[0].getByRole('button', { name: truth, exact: true }).click();
    if (n === 1) { await shot(guessers[0], 'phone-locked-in', 300); await shot(tv, 'tv-playback-one-answered', 0); }
    const wrong = guessers[1].locator('.ln-answer').filter({ hasNotText: truth }).first();
    await wrong.click();
    await until(() => has(tv, '.ln-show.is-revealed'), 'the answer on the TV');
    await until(() => has(tv, '.ln-results li'), 'results on the TV');
    assert.equal((await tv.locator('.ln-show.is-revealed h1').innerText()).trim().toLowerCase(), truth.toLowerCase());
    assert.equal(await tv.locator('.ln-results li.is-right').count(), 1);
    await until(() => has(guessers[0], '.ln-reveal.is-good'), 'the right phone hears it was right');
    if (n === 1) { await shot(tv, 'tv-answer', 900); await shot(guessers[0], 'phone-right', 0); await shot(guessers[1], 'phone-wrong', 0); await shot(artist, 'phone-artist-earned', 0); }
  }

  step('the game ends on the scores; the Host can play again');
  await until(() => has(tv, '.ln-over'), 'final scores on the TV');
  await until(() => has(phones[0], '.ln-ranks'), 'final scores on the phones');
  await shot(tv, 'tv-final', 1200);
  await shot(phones[0], 'phone-final-host');
  await shot(phones[1], 'phone-final-guest');
  await fits(phones[0], '.ln-ranks .fr-actions .f-btn--primary', 'Play again');
  const scores = (await tv.locator('.fr-rank__score').allInnerTexts()).map(Number);
  assert.ok(scores[0] > 0 && scores.every((s, i) => i === 0 || s <= scores[i - 1]), `scores in order: ${scores}`);
  await tap(phones[0], 'Play again');
  await phones[2].locator('.fr-pad').waitFor();
  step('played again: a new round is on every phone');
}

if (MOTION) {
  for (const [name, p] of [['TV', tv], ['phone 1', phones[0]], ['phone 2, four times slower', phones[1]], ['phone 3', phones[2]]]) {
    const r = await p.evaluate(() => {
      const f = window.__frames.slice().sort((a, b) => a - b), at = (q) => Math.round(f[Math.floor(f.length * q)] * 10) / 10;
      return { frames: f.length, median: at(0.5), p99: at(0.99), worst: Math.round(f.at(-1)), over34: f.filter((x) => x > 34).length, over100: f.filter((x) => x > 100).length, longTasks: window.__long.length, longest: Math.max(0, ...window.__long) };
    });
    console.log(`motion, ${name}: ${JSON.stringify(r)}`);
  }
}
assert.deepEqual(errors, [], 'no page errors');
await browser.close();
console.log('All good.');
