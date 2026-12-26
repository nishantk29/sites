// Plays a world from the front page to its last switch in a real browser, twice: with fingers on a phone-sized
// screen and with keys on a laptop-sized one. Then it reloads and checks that everything is still there, and reads how
// long each picture takes. The presses come from the solver (test/solve.js); the browser gets real touches and key presses.
//   CHROMIUM_PATH=/path/to/chromium node test/e2e/play-through.mjs [folder for screenshots]
//   WORLD=2 starts at the second world, with the first already finished. Without it every world is played, one after another.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { playThrough } from '../solve.js';
import { LEVELS, WORLDS } from '../../public/js/levels/index.js';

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
const world = +process.env.WORLD || 0, CHOSEN = world ? WORLDS[world - 1].levels : LEVELS, FIRST = LEVELS.indexOf(CHOSEN[0]);
const RUNS = CHOSEN.map((L) => ({ L, moves: playThrough(L).moves }));
const HELD = [['right'], ['right', 'jump'], [], ['jump'], ['left'], ['left', 'jump'], ['right', 'swing'], ['swing']]; // the solver's moves, in its order
const KEYS = { left: 'ArrowLeft', right: 'ArrowRight', jump: 'Space', swing: 'KeyX' };

async function hands(page, touch) {
  let held = [];
  if (!touch) return async (want) => { for (const k of held) if (!want.includes(k)) await page.keyboard.up(KEYS[k]); for (const k of want) if (!held.includes(k)) await page.keyboard.down(KEYS[k]); held = want; };
  const cdp = await page.context().newCDPSession(page), ids = { left: 1, right: 2, jump: 3, swing: 4 };
  const spots = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-press]')].map((e) => { const b = e.getBoundingClientRect(); return [e.dataset.press, { x: b.x + b.width / 2, y: b.y + b.height / 2 }]; })));
  const at = (list) => list.map((k) => ({ ...spots[k], id: ids[k] }));
  return async (want) => {
    const keep = held.filter((k) => want.includes(k));
    // the browser's test touches can only all lift at once, so a finger that stays goes straight back down
    if (keep.length < held.length) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    if (want.length && (keep.length < held.length || want.length > keep.length)) for (let i = keep.length < held.length ? 1 : keep.length + 1; i <= want.length; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at([...keep, ...want.filter((k) => !keep.includes(k))].slice(0, i)) });
    held = want;
  };
}

async function whole(name, size, touch) {
  const context = await browser.newContext({ viewport: size, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' }), page = await context.newPage(), faults = [];
  page.on('pageerror', (e) => faults.push(e.message));
  const shot = (n) => out && page.screenshot({ path: path.join(out, `${name}-${n}.png`) });
  const press = (sel) => (touch ? page.tap(sel) : page.click(sel));
  const started = () => page.waitForFunction(() => window.linesDown); // the screen comes first, the picture a frame later
  if (FIRST) { // the worlds before this one are finished already
    await page.goto(URL0); await page.evaluate(async (ids) => { const { makeProgress } = await import('/js/progress.js'); const q = makeProgress(); for (const id of ids) q.finish(id, { lit: [0], glass: [0, 0, 0], falls: 0, time: 3600, post: 0 }); }, LEVELS.slice(0, FIRST).map((L) => L.id));
  }
  await page.goto(`${URL0}?bench=step`);
  await press('[data-act="play"]'); await started();
  for (const [n, { L, moves }] of RUNS.entries()) {
    const hold = await hands(page, touch); let m = 0, last = [];
    const half = ['mill-race', 'penstock', 'turbine-hall', 'live-side', 'the-collector', 'hut-to-hut', 'whiteout', 'the-auditor', 'cable-cars', 'under-the-bridge', 'the-toll'].includes(L.id) ? Math.floor(moves.length / 2) : -1;
    for (; m < moves.length; m++) {
      const want = HELD[moves[m]]; if (want.join() !== last.join()) await hold(want); last = want;
      await page.evaluate((draw) => window.linesDown.step(8, draw), m % 12 === 0);
      if (m === half) await shot(`${L.id}-half`);
    }
    await hold([]);
    const end = await page.evaluate(() => ({ state: window.linesDown.state, falls: window.linesDown.s.falls, hands: document.querySelector('.ld-play').dataset.hands }));
    assert.deepEqual(end, { state: 'won', falls: 0, hands: touch ? 'touch' : 'keys' }, `${name}: ${L.id}`);
    await page.evaluate(() => { for (let i = 0; i < 10; i++) window.linesDown.step(15); });
    await page.waitForSelector('.ld-card:not([hidden])'); await shot(`${L.id}-lit`);
    console.log(`${name}: ${L.name} finished in ${(moves.length * 8 / 60).toFixed(0)} s of play`);
    if (n < RUNS.length - 1) { await press('.ld-card .f-btn--primary'); await started(); }
  }
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('gk:lines-down:save')).state), before = await read();
  await page.goto(URL0); await page.reload();
  assert.deepEqual(await read(), before); assert.ok(CHOSEN.every((L) => before.levels[L.id].done && before.levels[L.id].lit.length));
  await press('[data-act="levels"]'); await page.waitForSelector('.ld-route');
  assert.equal(await page.locator('.ld-stop[data-lit]').count(), FIRST + CHOSEN.length); await shot('levels-after-reload');

  // Closed in the middle of a level: the front page offers the last pole, and that is where she stands.
  await page.goto(`${URL0}?bench=step`); await press('[data-act="levels"]'); await (touch ? page.locator('.ld-stop').nth(FIRST).tap() : page.locator('.ld-stop').nth(FIRST).click()); await started();
  const hold = await hands(page, touch); let pole = 0;
  for (const m of RUNS[0].moves) { await hold(HELD[m]); pole = await page.evaluate(() => { window.linesDown.step(8, false); return window.linesDown.s.post; }); if (pole) break; }
  await page.goto(`${URL0}?bench=step`); await shot('carry-on'); await press('[data-act="resume"]'); await started();
  assert.deepEqual(await page.evaluate(() => [window.linesDown.s.post, window.linesDown.s.hero.x]), [pole, CHOSEN[0].posts[pole].x]);
  assert.deepEqual(faults, []); await context.close(); console.log(`${name}: progress and pole kept after a reload`);
}

// How long the rules and the drawing calls take per picture, and how evenly pictures come. This machine has no graphics
// chip, so the gaps here are far worse than a phone's; the working time is the part that carries over.
async function smooth(name, size, dpr) {
  const page = await browser.newPage({ viewport: size, deviceScaleFactor: dpr });
  await page.goto(`${URL0}?bench=live`); await page.click('[data-act="play"]'); await page.keyboard.down('ArrowRight'); await page.waitForTimeout(5000);
  const r = await page.evaluate(() => { const q = (a, k) => [...a].sort((x, y) => x - y)[Math.floor(a.length * k)]; const { gaps, work } = window.linesDown; return { pictures: gaps.length, gap: q(gaps, 0.5), work: q(work, 0.5), slow: q(work, 0.95), ratio: window.linesDown.ratio() }; });
  console.log(`${name}: ${r.pictures} pictures in 5 s, working time ${r.work.toFixed(1)} ms (95 in 100 under ${r.slow.toFixed(1)} ms), gap ${r.gap.toFixed(1)} ms, sharpness ${r.ratio}`); await page.close();
}
await Promise.all([whole('phone, touch', { width: 390, height: 844 }, true), whole('laptop, keys', { width: 1280, height: 720 }, false)]);
await smooth('phone size', { width: 390, height: 844 }, 2); await smooth('laptop size', { width: 1280, height: 720 }, 1);
await browser.close(); srv.close();
