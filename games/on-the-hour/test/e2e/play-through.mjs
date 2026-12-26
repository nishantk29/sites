// Plays levels from the front page to the clock at the end in a real browser, twice: with touches on a phone-sized screen
// and with keys on a laptop-sized one. Then it reloads and checks that everything is still there, and reads how long each
// picture takes. The presses are the ordinary player's (test/solve.js); the browser gets real touches and key presses.
//   CHROMIUM_PATH=/path/to/chromium node test/e2e/play-through.mjs [folder for screenshots]
//   LEVELS=4-6 plays only those, with the ones before already finished.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { stroll } from '../solve.js';
import { LEVELS } from '../../public/js/levels/index.js';

const pw = createRequire(import.meta.url)('playwright');
const PUB = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../public'), out = process.argv[2];
const TYPES = { js: 'text/javascript', html: 'text/html', css: 'text/css', svg: 'image/svg+xml', webp: 'image/webp', woff2: 'font/woff2', png: 'image/png' };
const srv = http.createServer((q, r) => {
  let p = path.join(PUB, q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; if (!fs.existsSync(p)) p += '.html';
  if (!p.startsWith(PUB) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[p.split('.').pop()] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});
await new Promise((ok) => srv.listen(0, ok));
const URL0 = `http://localhost:${srv.address().port}/`;
const browser = await pw.chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const [a, b = a] = (process.env.LEVELS || `1-${LEVELS.length}`).split('-').map(Number), FIRST = a - 1, CHOSEN = LEVELS.slice(FIRST, b);
// what is held, and for how many steps
const RUNS = CHOSEN.map((L) => { const runs = []; for (const k of stroll(L, { leans: true }).taken) { if (runs.length && runs.at(-1)[0] === k) runs.at(-1)[1]++; else runs.push([k, 1]); } return { L, runs }; });

// 1 is Jump, 2 is Tuck, 3 is both
async function hands(page, touch, size) {
  let held = 0; const has = (v, bit) => (v & bit) > 0;
  if (!touch) return async (want) => { for (const [bit, key] of [[1, 'Space'], [2, 'ArrowDown']]) if (has(want, bit) !== has(held, bit)) await page.keyboard[has(want, bit) ? 'down' : 'up'](key); held = want; };
  const cdp = await page.context().newCDPSession(page), spot = (bit) => ({ x: size.width * (bit === 1 ? 0.8 : 0.2), y: size.height * 0.6, id: bit });
  return async (want) => {
    // the browser's test touches can only all lift at once, so a finger that stays goes straight back down
    if (held) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const down = []; for (const bit of [2, 1]) if (has(want, bit)) { down.push(spot(bit)); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: down }); }
    held = want;
  };
}

async function whole(name, size, touch) {
  const context = await browser.newContext({ viewport: size, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' }), page = await context.newPage(), faults = [];
  page.on('pageerror', (e) => faults.push(e.message));
  const shot = (n) => out && page.screenshot({ path: path.join(out, `${name}-${n}.png`) }), press = (sel) => (touch ? page.tap(sel) : page.click(sel));
  const started = () => page.waitForFunction(() => window.onTheHour); // the screen comes first, the picture a frame later
  if (FIRST) { await page.goto(URL0); await page.evaluate(async (ids) => { const { makeProgress } = await import('/js/progress.js'); const q = makeProgress(); for (const id of ids) q.finish(id, { door: [0], clock: 1, secs: 9, falls: 0, knocks: 0, time: 3600 }); }, LEVELS.slice(0, FIRST).map((L) => L.id)); }
  await page.goto(`${URL0}?bench=step`); await press('[data-act="play"]'); await started();
  for (const [n, { L, runs }] of RUNS.entries()) {
    const hold = await hands(page, touch, size); let k = 0;
    for (const [want, steps] of runs) { await hold(want); await page.evaluate(([s, draw]) => window.onTheHour.step(s, draw), [steps, ++k % 30 === 0]); if (k === Math.floor(runs.length / 2)) await shot(`${L.id}-half`); }
    await hold(0);
    const end = await page.evaluate(() => ({ state: window.onTheHour.state, hands: document.querySelector('.oh-play').dataset.hands }));
    assert.deepEqual(end, { state: 'won', hands: touch ? 'touch' : 'keys' }, `${name}: ${L.id}`);
    await page.evaluate(() => { for (let i = 0; i < 10; i++) window.onTheHour.step(14); });
    await page.waitForSelector('.oh-card:not([hidden])'); await shot(`${L.id}-end`); console.log(`${name}: ${L.name} finished`);
    if (n < RUNS.length - 1) { await press('.oh-card .f-btn--primary'); await started(); }
  }
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('gk:on-the-hour:save')).state), before = await read();
  await page.goto(URL0); await page.reload();
  assert.deepEqual(await read(), before); assert.ok(CHOSEN.every((L) => before.levels[L.id].done && before.levels[L.id].door.length));
  await press('[data-act="levels"]'); await page.waitForSelector('.oh-route'); assert.equal(await page.locator('.oh-stop[data-done]').count(), FIRST + CHOSEN.length); await shot('hours-after-reload');

  // Closed in the middle of a level: the front page offers the last street clock, and that is where he stands.
  await page.goto(`${URL0}?bench=step`); await press('[data-act="levels"]'); await (touch ? page.locator('.oh-stop').nth(FIRST).tap() : page.locator('.oh-stop').nth(FIRST).click()); await started();
  const hold = await hands(page, touch, size); let at = 0;
  for (const [want, steps] of RUNS[0].runs) { await hold(want); at = await page.evaluate((s) => { window.onTheHour.step(s, false); return window.onTheHour.s.clock; }, steps); if (at) break; }
  await page.goto(`${URL0}?bench=step`); await shot('carry-on'); await press('[data-act="resume"]'); await started();
  assert.deepEqual(await page.evaluate(() => [window.onTheHour.s.clock, window.onTheHour.s.x]), [at, CHOSEN[0].clocks[at].x]);
  assert.deepEqual(faults, []); await context.close(); console.log(`${name}: progress and clock kept after a reload`);
}

// How long the rules and the drawing calls take per picture. This machine has no graphics chip, so the gaps between
// pictures are far worse than a phone's; the working time is the part that carries over.
async function smooth(name, size, dpr) {
  const page = await browser.newPage({ viewport: size, deviceScaleFactor: dpr });
  await page.goto(`${URL0}?bench=live`); await page.click('[data-act="play"]'); await page.waitForTimeout(5000);
  const r = await page.evaluate(() => { const q = (l, k) => [...l].sort((x, y) => x - y)[Math.floor(l.length * k)]; const { gaps, work } = window.onTheHour; return { pictures: gaps.length, gap: q(gaps, 0.5), work: q(work, 0.5), slow: q(work, 0.95), ratio: window.onTheHour.ratio() }; });
  console.log(`${name}: ${r.pictures} pictures in 5 s, working time ${r.work.toFixed(1)} ms (95 in 100 under ${r.slow.toFixed(1)} ms), gap ${r.gap.toFixed(1)} ms, sharpness ${r.ratio}`); await page.close();
}
await Promise.all([whole('phone, touch', { width: 390, height: 844 }, true), whole('laptop, keys', { width: 1280, height: 720 }, false)]);
if (!process.env.LEVELS || FIRST === 0) { await smooth('phone size', { width: 390, height: 844 }, 2); await smooth('laptop size', { width: 1280, height: 720 }, 1); }
await browser.close(); srv.close();
