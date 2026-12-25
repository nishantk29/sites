// Races tracks from the front page to the finish in a real browser, twice: with touches on a phone-sized screen and with
// keys on a laptop-sized one. Then it reloads and checks that everything is still there, and reads how long each picture
// takes. The driving is the computer driver's (core/bot.js); the browser gets it as a real thumb or real keys.
//   CHROMIUM_PATH=/path/to/chromium node test/e2e/play-through.mjs [folder for screenshots]
//   TRACKS=4-6 races only those, with the ones before already finished. HANDS=touch or HANDS=keys does one of the two.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { TRACKS } from '../../public/js/tracks/index.js';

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
const [a, b = a] = (process.env.TRACKS || `1-${TRACKS.length}`).split('-').map(Number), FIRST = a - 1, CHOSEN = TRACKS.slice(FIRST, b);

// what the driver wants, given to the browser as fingers or keys. Decided a dozen times a second, like a person would.
async function hands(page, touch, size) {
  if (!touch) { const down = {}; const key = async (k, on) => { if (!!down[k] !== on) { await page.keyboard[on ? 'down' : 'up'](k); down[k] = on; } }; return async (h) => { await key('ArrowLeft', h.steer < -0.3); await key('ArrowRight', h.steer > 0.3); await key('Space', h.slide); await key('ArrowDown', h.brake); if (h.use) await page.keyboard.press('ArrowUp'); }; }
  const cdp = await page.context().newCDPSession(page), send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints }), slideAt = { x: size.width - 74, y: size.height - 78, id: 2 }; let sliding = false; const thumb = { x: 90, y: size.height - 80, id: 1 }; await send('touchStart', [thumb]);
  return async (h) => {
    if (sliding && !h.slide) { await send('touchEnd', []); await send('touchStart', [{ ...thumb }]); thumb.x = 90; } sliding = h.slide;
    const at = { ...thumb, x: 90 + Math.sign(h.steer) * (Math.abs(h.steer) ** 0.8 * 0.94 + 0.06) * 51, y: thumb.y + (h.brake ? 80 : 0) }; if (sliding) await send('touchStart', [at, slideAt]); await send('touchMove', sliding ? [at, slideAt] : [at]); thumb.x = at.x;
  };
}

async function whole(name, size, touch) {
  const context = await browser.newContext({ viewport: size, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' }), page = await context.newPage(), faults = [];
  page.on('pageerror', (e) => faults.push(e.message)); page.setDefaultTimeout(15000);
  const shot = (n) => out && page.screenshot({ path: path.join(out, `${name}-${n}.png`) }), press = (sel) => (touch ? page.tap(sel) : page.click(sel));
  if (FIRST) { await page.goto(URL0); await page.evaluate(async (ids) => { const { makeProgress } = await import('/js/progress.js'); const q = makeProgress(); for (const id of ids) q.finish(id, { place: 2, time: 6000, clean: false }); }, TRACKS.slice(0, FIRST).map((t) => t.id)); }
  await page.goto(`${URL0}?bench=step`); await press('[data-act="play"]'); await press('.er-setup__go .f-btn--primary');
  for (const [n, t] of CHOSEN.entries()) {
    await page.waitForFunction((id) => window.earlyRound?.T.id === id, t.id); const act = await hands(page, touch, size); let k = 0, place = 0;
    for (;;) {
      const q = await page.evaluate(([steps, draw]) => { const g = window.earlyRound; g.step(steps, draw); const me = g.s.carts[g.focus], h = g.bots[g.focus](g.s); return { state: g.state, done: me.done, place: g.s.order.indexOf(g.focus) + 1, steer: h.steer, slide: !!h.slide, brake: !!h.brake, use: !!h.use }; }, [5, ++k % 40 === 0]);
      if (q.state === 'over') { place = q.place; break; } assert.ok(k < 3000, `${name}: ${t.name} never ended`); if (!q.done) await act(q); if (k === 260) await shot(`${t.id}-half`);
    }
    assert.equal(await page.evaluate(() => document.querySelector('.er-play').dataset.hands), touch ? 'touch' : 'keys'); await page.waitForSelector('.er-card:not([hidden])'); await shot(`${t.id}-end`); console.log(`${name}: ${t.name}, home in place ${place}`);
    if (n === CHOSEN.length - 1) break;
    const next = page.locator('.er-card .f-btn', { hasText: 'Next track' }); if (await next.count()) { await (touch ? next.tap() : next.click()); continue; }
    // outside the first three: open the next one by hand, so that every track is raced
    await page.evaluate(async (id) => { const { makeProgress } = await import('/js/progress.js'); makeProgress().finish(id, { place: 3, time: 9000, clean: false }); }, t.id); await page.goto(`${URL0}?bench=step`); await press('[data-act="tracks"]'); await press(`.er-tracks li:nth-child(${FIRST + n + 2}) button`); await press('.er-setup__go .f-btn--primary');
  }
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('gk:early-round:save')).state), before = await read();
  await page.goto(URL0); await page.reload(); assert.deepEqual(await read(), before); assert.ok(CHOSEN.every((t) => before.tracks[t.id].time > 0));
  await press('[data-act="tracks"]'); await page.waitForSelector('.er-tracks'); assert.ok(await page.locator('.er-stop:not(:disabled)').count() >= FIRST + CHOSEN.length); await shot('tracks-after-reload');
  assert.deepEqual(faults, []); await context.close(); console.log(`${name}: progress kept after a reload`);
}

// How long the rules and the drawing calls take per picture. A machine with no graphics chip shows gaps between pictures
// far worse than a phone's; the working time is the part that carries over.
async function smooth(name, size, dpr) {
  const page = await browser.newPage({ viewport: size, deviceScaleFactor: dpr });
  await page.goto(`${URL0}?bench=live`); await page.click('[data-act="play"]'); await page.click('.er-setup__go .f-btn--primary'); await page.waitForTimeout(6000);
  const r = await page.evaluate(() => { const q = (l, k) => [...l].sort((x, y) => x - y)[Math.floor(l.length * k)], { gaps, work } = window.earlyRound; return { pictures: gaps.length, gap: q(gaps, 0.5), work: q(work, 0.5), slow: q(work, 0.95), ratio: window.earlyRound.ratio() }; });
  console.log(`${name}: ${r.pictures} pictures in 6 s, working time ${r.work.toFixed(1)} ms (95 in 100 under ${r.slow.toFixed(1)} ms), gap ${r.gap.toFixed(1)} ms, sharpness ${r.ratio}`); await page.close();
}
const which = process.env.HANDS;
await Promise.all([which !== 'keys' && whole('phone, touch', { width: 390, height: 844 }, true), which !== 'touch' && whole('laptop, keys', { width: 1280, height: 720 }, false)]);
if (FIRST === 0 && !which) { await smooth('phone size', { width: 390, height: 844 }, 2); await smooth('laptop size', { width: 1280, height: 720 }, 1); }
await browser.close(); srv.close();
