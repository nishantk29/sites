// Plays locks from the front page to the open door in a real browser, twice: with a thumb and two buttons on a phone-sized
// screen, and with keys on a laptop-sized one. The test player (test/bot.mjs) looks at the game and decides; the page only
// ever sees pointers and key presses. Then it reloads and checks that everything is still there.
//   CHROMIUM_PATH=/path/to/chromium node test/e2e/play-through.mjs [folder for screenshots]
//   LOCKS=4-6 plays only those, with the ones before already open.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { LOCKS } from '../../public/js/locks/index.js';

const pw = createRequire(import.meta.url)('playwright');
const HERE = path.dirname(fileURLToPath(import.meta.url)), PUB = path.join(HERE, '../../public'), out = process.argv[2];
const TYPES = { js: 'text/javascript', mjs: 'text/javascript', html: 'text/html', css: 'text/css', svg: 'image/svg+xml', webp: 'image/webp', woff2: 'font/woff2', png: 'image/png' };
const srv = http.createServer((q, r) => {
  const url = q.url.split('?')[0]; let p = url === '/test/bot.mjs' ? path.join(HERE, '../bot.mjs') : path.join(PUB, url.replace(/^\/public\//, '/')); if (p.endsWith('/')) p += 'index.html'; if (!fs.existsSync(p)) p += '.html';
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[p.split('.').pop()] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});
await new Promise((ok) => srv.listen(0, ok));
const URL0 = `http://localhost:${srv.address().port}/`;
const browser = await pw.chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const [a, b = a] = (process.env.LOCKS || `1-${LOCKS.length}`).split('-').map(Number), FIRST = a - 1, CHOSEN = LOCKS.slice(FIRST, b);

// in the page: turns what the test player wants into a thumb on the glass or keys going down and up
async function player(touch) {
  const { hands } = await import('/test/bot.mjs'), down = new Set(); let mind = {}, of = null, thumb = false;
  const key = (code, on) => { if (down.has(code) === on) return; on ? down.add(code) : down.delete(code); dispatchEvent(Object.assign(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, bubbles: true, cancelable: true }))); };
  const point = (el, type, x, y, id) => el.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true }));
  const press = { use: false, tool: false };
  window.turns = (n) => {
    const g = window.wards; if (of !== g) { of = g; mind = {}; thumb = false; down.clear(); press.use = press.tool = false; } const field = document.querySelector('.wd-field');
    for (let i = 0; i < n && g.state === 'play'; i++) {
      const w = hands(g.p, g.s, mind, !touch);
      if (touch) {
        const go = Math.hypot(w.x, w.y) > 0.02; if (go && !thumb) { point(field, 'pointerdown', 100, 500, 1); thumb = true; } if (go) point(field, 'pointermove', 100 + w.x * 46, 500 + w.y * 46, 1); if (!go && thumb) { point(field, 'pointerup', 100, 500, 1); thumb = false; }
        for (const [k, id] of [['use', 2], ['tool', 3]]) if (!!w[k] !== press[k]) { press[k] = !!w[k]; point(document.querySelector(`[data-press="${k}"]`), press[k] ? 'pointerdown' : 'pointerup', 300, 700, id); }
      } else { const far = 0.38; key('ArrowRight', w.x > far); key('ArrowLeft', w.x < -far); key('ArrowDown', w.y > far); key('ArrowUp', w.y < -far); key('Space', !!w.use); key('KeyK', !!w.tool); }
      g.step(1, false); if (g.s.events.some((e) => e.k === 'again')) mind.plan = null;
    }
    g.step(0); return { state: g.state, falls: g.s.falls, t: g.s.t, lost: mind.lost };
  };
}

async function whole(name, size, touch) {
  const context = await browser.newContext({ viewport: size, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' }), page = await context.newPage(), faults = [];
  page.on('pageerror', (e) => faults.push(e.message));
  const shot = (n) => out && page.screenshot({ path: path.join(out, `${name}-${n}.png`) }), press = (sel) => (touch ? page.tap(sel) : page.click(sel));
  const started = () => page.waitForFunction(() => window.wards); // the screen comes first, the picture a frame later
  if (FIRST) { await page.goto(URL0); await page.evaluate(async (ids) => { const { makeProgress } = await import('/js/progress.js'); const q = makeProgress(); for (const id of ids) q.finish(id, 3600, 0); }, LOCKS.slice(0, FIRST).map((L) => L.id)); }
  await page.goto(`${URL0}?bench=step`); await page.evaluate(player, touch); await press('[data-act="play"]'); await started();
  for (const [n, L] of CHOSEN.entries()) {
    let r; for (let k = 0; k < 90; k++) { r = await page.evaluate(() => window.turns(600)); if (k === 1) await shot(`${L.id}-rooms`); if (r.state !== 'play' || r.lost) break; }
    assert.equal(r.state, 'won', `${name}: ${L.id} ${JSON.stringify(r)}`); assert.equal(await page.evaluate(() => document.querySelector('.wd-play').dataset.hands), touch ? 'touch' : 'keys');
    await page.evaluate(() => window.wards.step(100)); await page.waitForSelector('.wd-card:not([hidden])'); await shot(`${L.id}-end`); console.log(`${name}: ${L.name} opened in ${Math.round(r.t / 60)} s, sent back ${r.falls} times`);
    if (n < CHOSEN.length - 1) { await press('.wd-card .f-btn--primary'); await started(); }
  }
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('gk:wards:save')).state), before = await read();
  await page.goto(URL0); await page.reload(); assert.deepEqual(await read(), before); assert.ok(CHOSEN.every((L) => before.levels[L.id].done));
  await press('[data-act="levels"]'); await page.waitForSelector('.wd-route'); assert.equal(await page.locator('.wd-stop:not([disabled])').count(), Math.min(LOCKS.length, FIRST + CHOSEN.length + 1)); await shot('locks-after-reload');

  // Closed in the middle of a lock: the front page offers the last mat or door, and that is where Odo stands. The hint works there.
  await page.goto(`${URL0}?bench=step`); await page.evaluate(player, touch); await press('[data-act="levels"]'); const first = page.locator('.wd-stop').nth(FIRST); await (touch ? first.tap() : first.click()); await started();
  let at = null; for (let k = 0; k < 400 && !at; k++) at = await page.evaluate(() => { window.turns(20); const { s } = window.wards; return s.mark >= 0 || s.at ? [s.mark, s.at, JSON.stringify(s.save.L.dials)] : null; });
  assert.ok(at, 'reached a mat or a door'); await page.goto(`${URL0}?bench=step`); await shot('carry-on'); await press('[data-act="resume"]'); await started();
  assert.deepEqual(await page.evaluate(() => [window.wards.s.mark, window.wards.s.at, JSON.stringify(window.wards.s.L.dials)]), at);
  await page.evaluate(() => window.wards.step(200)); await press('[aria-label="Hint"]'); await page.waitForFunction(() => { window.wards.step(1, false); const w = document.querySelector('.wd-sign').textContent; return w && w !== 'Thinking' && !w.startsWith('Saved'); }, null, { timeout: 30000 });
  console.log(`${name}: the hint says "${await page.textContent('.wd-sign')}"`); await page.evaluate(() => window.wards.step(20)); await shot('hint');
  assert.deepEqual(faults, []); await context.close(); console.log(`${name}: progress and mat kept after a reload`);
}

// How long the rules and the drawing calls take per picture. This machine may have no graphics chip, so the gaps between
// pictures are far worse than a phone's; the working time is the part that carries over.
async function smooth(name, size, dpr) {
  const page = await browser.newPage({ viewport: size, deviceScaleFactor: dpr });
  await page.goto(`${URL0}?bench=live`); await page.click('[data-act="play"]'); await page.waitForTimeout(5000);
  const r = await page.evaluate(() => { const q = (l, k) => [...l].sort((x, y) => x - y)[Math.floor(l.length * k)]; const { gaps, work } = window.wards; return { pictures: gaps.length, gap: q(gaps, 0.5), work: q(work, 0.5), slow: q(work, 0.95), ratio: window.wards.ratio() }; });
  console.log(`${name}: ${r.pictures} pictures in 5 s, working time ${r.work.toFixed(1)} ms (95 in 100 under ${r.slow.toFixed(1)} ms), gap ${r.gap.toFixed(1)} ms, sharpness ${r.ratio}`); await page.close();
}
await Promise.all([whole('phone, touch', { width: 390, height: 844 }, true), whole('laptop, keys', { width: 1280, height: 720 }, false)]);
if (FIRST === 0) { await smooth('phone size', { width: 390, height: 844 }, 2); await smooth('laptop size', { width: 1280, height: 720 }, 1); }
await browser.close(); srv.close();
