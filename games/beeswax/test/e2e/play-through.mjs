// Plays floors from the front page to the last tile in a real browser, twice: with swipes on a phone-sized screen and
// with keys on a laptop-sized one. Then it reloads and checks that everything is still there, and reads how long each
// picture takes. The computer player (test/bot.mjs) decides; the browser gets real touches and key presses.
//   CHROMIUM_PATH=/path/to/chromium node test/e2e/play-through.mjs [folder for screenshots]
//   FLOORS=6-10 plays only those, with the ones before already finished.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { PLANS } from '../../public/js/floors/index.js';

const pw = createRequire(import.meta.url)('playwright');
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), out = process.argv[2];
const TYPES = { js: 'text/javascript', mjs: 'text/javascript', html: 'text/html', css: 'text/css', svg: 'image/svg+xml', webp: 'image/webp', woff2: 'font/woff2', png: 'image/png' };
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0]; let p = path.join(ROOT, /^\/(test|public)\//.test(u) ? '' : 'public', u); if (p.endsWith('/')) p += 'index.html'; if (!fs.existsSync(p)) p += '.html';
  if (!p.startsWith(ROOT) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[p.split('.').pop()] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});
await new Promise((ok) => srv.listen(0, ok));
const URL0 = `http://localhost:${srv.address().port}/`;
const browser = await pw.chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const [from, to] = (process.env.FLOORS || `1-${PLANS.length}`).split('-').map(Number), CHOSEN = PLANS.slice(from - 1, to);
const KEYS = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'], DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];

async function whole(name, size, touch) {
  const context = await browser.newContext({ viewport: size, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' }), page = await context.newPage(), faults = []; page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => faults.push(e.message));
  const cdp = await context.newCDPSession(page), shot = (n) => out && page.screenshot({ path: path.join(out, `${name}-${n}.png`) }), press = (sel) => (touch ? page.tap(sel) : page.click(sel));
  const steer = async (d) => {
    if (!touch) return page.keyboard.press(KEYS[d]);
    const x = size.width / 2, y = size.height / 2, at = (k) => [{ x: x + DX[d] * k, y: y + DY[d] * k }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(40) }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  await page.goto(URL0);
  await page.evaluate(async (ids) => { const { makeProgress } = await import('/js/progress.js'); const q = makeProgress(); for (const id of ids) q.finish(id, { time: 9999, used: 1, item: false }); }, PLANS.slice(0, from - 1).map((f) => f.id));
  await page.goto(`${URL0}?bench=step`); await page.evaluate(() => { Math.random = () => 0.31; }); await press('[data-act="play"]');
  for (const [n, f] of CHOSEN.entries()) {
    let end = null, turns = 0;
    for (let go = 1; go < 4 && !end?.won; go++) { // the computer player may lose a night, as anyone may; three tries
      await page.waitForFunction((id) => globalThis.beeswax?.f.id === id && globalThis.beeswax.state === 'play', f.id);
      await page.evaluate(async () => { const { makeBot } = await import('/test/bot.mjs'); const g = globalThis.beeswax; window.bot = makeBot(g.f, 0); window.asked = -1; g.step(1); });
      let half = true;
      for (;;) {
        const d = await page.evaluate(() => {
          const g = globalThis.beeswax;
          for (let k = 0; k < 3000 && g.s.state === 'play'; k++) { const c = g.s.cleaners[0], w = window.bot(g.s); if (w >= 0 && w !== c.d && w !== window.asked) { window.asked = w; return g.turn(w); } g.step(1, false); if (c.want !== window.asked) window.asked = -1; }
          return -1;
        });
        if (d < 0) break; await steer(d); turns++; await page.evaluate(() => globalThis.beeswax.step(1, false));
        if (half && await page.evaluate(() => globalThis.beeswax.s.left * 2 < globalThis.beeswax.f.polish.length)) { half = false; await page.evaluate(() => { for (let k = 0; k < 3; k++) globalThis.beeswax.step(0, 40); }); await shot(`${f.id}-half`); }
      }
      end = await page.evaluate(() => { const { s } = globalThis.beeswax; return { won: s.state === 'won', time: s.t, used: s.used, hands: document.querySelector('.bx-play').dataset.hands }; });
      await page.evaluate(() => { for (let i = 0; i < 24; i++) globalThis.beeswax.step(8, i > 22); }); await page.waitForSelector('.bx-card:not([hidden])');
      if (!end.won) await press('.bx-card .f-btn--primary');
    }
    assert.ok(end.won, `${name}: ${f.name}`); assert.equal(end.hands, touch ? 'touch' : 'keys'); await shot(`${f.id}-done`);
    console.log(`${name}: ${f.name} finished in ${(end.time / 60).toFixed(0)} s of play, ${turns} turns, ${end.used} keys used`);
    if (n < CHOSEN.length - 1) await press('.bx-card .f-btn--primary');
  }
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('gk:beeswax:save')).state), before = await read();
  await page.goto(URL0); await page.reload(); assert.deepEqual(await read(), before); assert.ok(CHOSEN.every((f) => before.floors[f.id].done));
  await press('[data-act="floors"]'); await page.waitForSelector('.bx-floors'); assert.equal(await page.locator('.bx-stop:not(:disabled)').count(), Math.min(PLANS.length, to + 1)); await shot('floors-after-reload');

  // Closed in the middle of a floor: the front page offers it, with the shine still on it.
  await page.goto(`${URL0}?bench=step`); await press('[data-act="floors"]'); await press('.bx-stop >> nth=0');
  await page.evaluate(() => globalThis.beeswax.step(1)); await steer(await page.evaluate(() => globalThis.beeswax.turn(0))); const left = await page.evaluate(() => { globalThis.beeswax.step(60); return globalThis.beeswax.s.left; });
  await press('.bx-pause'); await shot('paused'); await page.goto(`${URL0}?bench=step`); await shot('carry-on'); await press('[data-act="resume"]');
  assert.equal(await page.evaluate(() => globalThis.beeswax.s.left), left);
  assert.deepEqual(faults, []); await context.close(); console.log(`${name}: progress and the half-polished floor kept after a reload`);
}

// How long the rules and the drawing calls take per picture. This machine has no graphics chip, so the gaps between
// pictures are far worse than a phone's; the working time is the part that carries over.
async function smooth(name, size, dpr) {
  const page = await browser.newPage({ viewport: size, deviceScaleFactor: dpr });
  await page.goto(`${URL0}?bench=live`); await page.click('[data-act="play"]'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(4000);
  const r = await page.evaluate(() => { const q = (a, k) => [...a].sort((x, y) => x - y)[Math.floor(a.length * k)]; const { gaps, work } = globalThis.beeswax; return { pictures: gaps.length, gap: q(gaps, 0.5), work: q(work, 0.5), slow: q(work, 0.95), ratio: globalThis.beeswax.ratio() }; });
  console.log(`${name}: ${r.pictures} pictures in 4 s, working time ${r.work.toFixed(1)} ms (95 in 100 under ${r.slow.toFixed(1)} ms), gap ${r.gap.toFixed(1)} ms, sharpness ${r.ratio}`); await page.close();
}
await Promise.all([whole('phone, swipes', { width: 390, height: 844 }, true), whole('laptop, keys', { width: 1280, height: 720 }, false)]);
if (from === 1) { await smooth('phone size', { width: 390, height: 844 }, 2); await smooth('laptop size', { width: 1280, height: 720 }, 1); }
await browser.close(); srv.close();
