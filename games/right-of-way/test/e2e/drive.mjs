// Drives the whole route in a real browser: with a thumb on a phone-sized screen and with the keyboard on a laptop-sized
// one. Run by hand (it takes a few minutes): node test/e2e/drive.mjs [folder for pictures] [phone|laptop ...]
// The frame rate it prints is a software renderer's on a shared machine, so it is a floor, not what a phone will do.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { points, makeRoad } from '../../public/js/core/road.js';
import { drive } from '../bot.js';

const require = createRequire(join(execSync('npm root -g').toString().trim(), '/'));
const { chromium } = require('playwright');
const root = fileURLToPath(new URL('../../public/', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  let path = req.url.split('?')[0];
  if (path.endsWith('/')) path += 'index.html';
  if (!extname(path)) path += '.html';
  try { const body = await readFile(join(root, path)); res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/?bench=1&fps=1`;

const [out = '/tmp/right-of-way', ...only] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const road = makeRoad(points(JSON.parse(readFileSync(join(root, 'data/dubai.json'), 'utf8')).route));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const sizes = { phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, laptop: { viewport: { width: 1280, height: 800 } } };
let failed = false;

for (const [name, size] of Object.entries(sizes)) {
  if (only.length && !only.includes(name)) continue;
  const context = await browser.newContext({ ...size, serviceWorkers: 'block' });
  const page = await context.newPage(), errors = [], rates = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(url);
  const hand = name === 'phone' ? await thumbs(context, page) : keys(page);
  if (name === 'phone') await page.tap('[data-act="play"]'); else await page.click('[data-act="play"]');
  await page.waitForFunction(() => globalThis.rightOfWay);
  const began = Date.now();
  let shots = 0, state;
  for (;;) {
    state = await page.evaluate(() => rightOfWay.state);
    if (state.done || Date.now() - began > 420_000) break;
    await hand(drive(road, state));
    if (state.s > [200, 1200, 2400, 3300, Infinity][shots]) { await page.screenshot({ path: join(out, `${name}-${++shots}.png`) }); rates.push(await page.textContent('.row-fps')); }
    await page.waitForTimeout(40);
  }
  await hand({ steer: 0, brake: false, end: true });
  await page.waitForTimeout(600);
  await page.screenshot({ path: join(out, `${name}-finish.png`) });
  const card = await page.evaluate(() => document.querySelector('.row-card:not([hidden])')?.innerText.replace(/\n+/g, ' | '));
  console.log(`${name}: ${state.done ? 'finished' : `stopped at ${Math.round(state.s)} m`} in ${state.t.toFixed(0)} s of driving, ${state.bumps} bumps\n  card: ${card}\n  ${rates.join('\n  ')}\n  errors: ${errors.join('; ') || 'none'}`);
  if (!state.done || !card || errors.length) failed = true;
  await context.close();
}
await browser.close();
server.close();
process.exit(failed ? 1 : 0);

// The left thumb slides on the glass to steer; a second finger presses Brake.
async function thumbs(context, page) {
  const cdp = await context.newCDPSession(page);
  const x = 110, y = 700;
  let down = false, braking = false, box = null;
  const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  return async ({ steer, brake, end }) => {
    box ||= await page.locator('.row-pedal--brake').boundingBox();
    const wheel = { x: x + steer * 60, y, id: 1 }, foot = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 2 };
    if (end) { if (down) await send('touchEnd', []); down = braking = false; return; }
    // The protocol can only lift every finger at once, so letting go of the brake is lift both, thumb back down.
    if (!brake && braking) { await send('touchEnd', []); down = false; }
    if (!down) { await send('touchStart', [{ x, y, id: 1 }]); down = true; braking = false; }
    if (brake && !braking) await send('touchStart', [wheel, foot]);
    braking = brake;
    await send('touchMove', braking ? [wheel, foot] : [wheel]);
  };
}

// Arrow keys are all or nothing, so they are tapped to suit how hard the driver wants to turn.
function keys(page) {
  const held = new Set();
  const set = async (key, on) => { if (on === held.has(key)) return; if (on) { held.add(key); await page.keyboard.down(key); } else { held.delete(key); await page.keyboard.up(key); } };
  return async ({ steer, brake }) => {
    await set('ArrowLeft', steer < -0.2);
    await set('ArrowRight', steer > 0.2);
    await set('ArrowDown', brake);
  };
}
