// Plays Cannae from start to finish in Chromium and uses every control on the way, at laptop and phone size.
// Not part of `npm test` (it needs a browser). Run: PW_DIR=<folder with playwright> node test/e2e/play.mjs [folder for screenshots] [light|dark]
// It serves public/ itself. Headless Chromium draws slowly, so the battle is played at twice speed.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
// PW_DIR: a folder with playwright installed, as the repo's other browser checks use.
const { chromium } = createRequire((process.env.PW_DIR || process.cwd()) + '/')('playwright');

const out = process.argv[2] || '/tmp/battles-play', scheme = process.argv[3] || 'light';
mkdirSync(out, { recursive: true });
const root = new URL('../../public/', import.meta.url).pathname;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join(root, path))); }
  catch { res.writeHead(404).end('not found'); }
}).listen(0);
const base = `http://localhost:${server.address().port}`;

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [size, viewport] of [['laptop', { width: 1280, height: 800 }], ['phone', { width: 390, height: 844 }]]) {
  const page = await browser.newPage({ viewport, colorScheme: scheme, hasTouch: size === 'phone' });
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${base}/cannae/`);
  const now = () => page.evaluate(() => window.battle.t);
  const cam = () => page.evaluate(() => ({ ...window.battle.cam }));
  const text = (id) => page.locator(`#${id}`).textContent();
  const rest = async () => { for (let was = -1, i = 0; i < 60; i++) { const d = (await cam()).dist; if (Math.abs(d - was) < 0.15) return; was = d; await page.waitForTimeout(500); } };
  const shot = async (name) => { await rest(); await page.waitForTimeout(1200); await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: `${out}/${size}-${scheme}-${name}.jpg`, type: 'jpeg', quality: 78 }); };
  const log = (step) => console.log(`${size}: ${step}`);

  assert.equal(await page.locator('#stage.is-flat').count(), 0, 'the picture is drawn');
  assert.equal(await text('phase'), '1 of 6');
  assert.ok(await page.locator('#prev').isDisabled(), 'Back is off at the start');
  await shot('1-opening');

  // Play, pause, speed.
  await page.click('#play');
  assert.equal(await text('play'), 'Pause');
  await page.waitForFunction(() => window.battle.t > 1.5, null, { timeout: 60000 });
  await page.selectOption('#speed', '0.5');
  await page.selectOption('#speed', '2');
  await page.click('#play');
  const paused = await now();
  await page.waitForTimeout(600);
  assert.equal(await now(), paused, 'Pause holds the moment');
  log(`play, pause and speed (paused at ${paused.toFixed(1)})`);

  // Next and Back walk the six chapters.
  const seen = [await text('title')];
  for (let i = 0; i < 5; i++) { await page.click('#next'); seen.push(await text('title')); }
  assert.equal(new Set(seen).size, 6, 'six different chapters');
  assert.equal(await text('phase'), '6 of 6');
  assert.ok(await page.locator('#next').isDisabled(), 'Next is off at the end');
  await page.click('#prev');
  assert.equal(await text('phase'), '5 of 6');
  log(`Next and Back: ${seen.join(', ')}`);

  // The slider goes to any moment, forwards and backwards, by pointer and by keyboard.
  const box = await page.locator('#scrub').boundingBox();
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height / 2);
  assert.ok(Math.abs((await now()) - 50) < 6, `slider middle is near 50, got ${await now()}`);
  await page.locator('#scrub').focus();
  const before = await now();
  await page.keyboard.press('ArrowLeft');
  assert.ok((await now()) < before, 'the slider steps back with the keyboard');
  await page.locator('#scrub').fill('74');
  assert.equal(await now(), 74);
  assert.equal(await text('title'), 'Encircled');
  log('slider');

  // The line under the title says where the reader stands, and goes with them.
  await page.waitForTimeout(300);
  assert.match(await text('where'), /last ranks/);

  // Names on and off. A phone starts without them.
  if (size === 'phone') await page.check('#names');
  await page.waitForTimeout(400);
  assert.ok(await page.locator('.tag:visible').count() > 0, 'names show');
  await page.uncheck('#names');
  await page.waitForTimeout(400);
  assert.equal(await page.locator('.tag:visible').count(), 0, 'names hide');
  await page.check('#names');

  // Drag turns the view and stops it following; Follow hands it back.
  await page.evaluate(() => scrollTo(0, 0));
  const stage = await page.locator('#field').boundingBox();
  const cx = stage.x + stage.width * 0.7, cy = stage.y + stage.height * 0.5;
  const c0 = await cam();
  await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx - 90, cy + 40, { steps: 6 }); await page.mouse.up();
  const c1 = await cam();
  assert.ok(Math.abs(c1.yaw - c0.yaw) > 0.3 && c1.pitch !== c0.pitch, 'drag turns and tips the view');
  assert.equal(await page.getAttribute('#follow', 'aria-pressed'), 'false');
  // Zoom: buttons, Ctrl and wheel, and the keyboard.
  await page.click('#closer');
  const c2 = await cam();
  assert.ok(c2.dist < c1.dist, 'Closer comes closer');
  await page.click('#farther'); await page.click('#farther');
  const c3 = await cam();
  assert.ok(c3.dist > c1.dist, 'Farther steps back');
  await page.evaluate(() => scrollTo(0, 0));
  await page.mouse.move(cx, cy);
  await page.keyboard.down('Control'); await page.mouse.wheel(0, -120); await page.keyboard.up('Control');
  const c4 = await cam();
  assert.ok(c4.dist < c3.dist, 'Ctrl and wheel zooms');
  if (size === 'phone') {
    // Two fingers moving apart come closer; this is how a phone zooms.
    // The wheel may have brought the view as close as it goes, so step back first.
    await page.click('#farther'); await page.click('#farther');
    await page.evaluate(() => scrollTo(0, 0));
    const apart = await cam();
    const touch = await page.context().newCDPSession(page);
    const fingers = (gap) => [{ x: cx - gap, y: cy, id: 1 }, { x: cx + gap, y: cy, id: 2 }];
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: fingers(30) });
    for (const gap of [40, 55, 70, 90]) await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: fingers(gap) });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const pinched = await cam();
    assert.ok(pinched.dist < apart.dist, `pinching out comes closer (${apart.dist} to ${pinched.dist})`);
    await page.click('#farther');
    await page.evaluate(() => scrollTo(0, 0));
  }
  await page.locator('#field').focus();
  const c4b = await cam();
  await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowUp'); await page.keyboard.press('-');
  const c5 = await cam();
  assert.ok(c5.yaw !== c4b.yaw && c5.pitch !== c4b.pitch && c5.dist > c4b.dist, 'arrow keys and minus move the view');
  await page.keyboard.press(' ');
  assert.equal(await text('play'), 'Pause', 'space plays');
  await page.keyboard.press(' ');
  await page.click('#follow');
  assert.equal(await page.getAttribute('#follow', 'aria-pressed'), 'true');
  if (size === 'phone') {
    // One finger: a swipe up the picture scrolls the page and leaves the camera alone; a swipe across turns the view.
    const touch = await page.context().newCDPSession(page);
    const swipe = async (dx, dy) => {
      const at = (k) => [{ x: cx + dx * k, y: cy + dy * k, id: 1 }];
      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) });
      for (const k of [0.2, 0.4, 0.6, 0.8, 1]) { await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(k) }); await page.waitForTimeout(40); }
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(400);
    };
    await page.evaluate(() => scrollTo(0, 0));
    await swipe(0, -180);
    assert.ok(await page.evaluate(() => scrollY) > 60, 'a swipe up the picture scrolls the page');
    assert.equal(await page.getAttribute('#follow', 'aria-pressed'), 'true', 'a swipe up leaves the camera following');
    await page.evaluate(() => scrollTo(0, 0));
    await swipe(-140, 12);
    assert.equal(await page.getAttribute('#follow', 'aria-pressed'), 'false', 'a swipe across takes the camera');
    assert.equal(await page.evaluate(() => scrollY), 0, 'a swipe across does not scroll the page');
    await page.click('#follow');
    log('one finger: up scrolls the page, across turns the view');
  }
  log('names, drag, zoom, keyboard and follow');
  await page.locator('#scrub').fill('74');
  await shot('2-encirclement');
  if (process.env.QUICK) { await page.close(); continue; }

  // Now the whole battle without touching it, from the first moment to the last.
  await page.locator('#scrub').fill('0');
  await page.selectOption('#speed', '2');
  const titles = new Set();
  await page.click('#play');
  const started = Date.now();
  for (;;) {
    titles.add(await text('title'));
    if ((await text('play')) === 'Play again') break;
    assert.ok(Date.now() - started < 600000, `the battle should finish; stuck at ${await now()}`);
    await page.waitForTimeout(1000);
  }
  assert.equal(await now(), 100);
  assert.equal(titles.size, 6, 'every chapter passed while playing');
  assert.equal(await text('phase'), '6 of 6');
  log(`played start to finish in ${Math.round((Date.now() - started) / 1000)} s of test time`);
  await shot('3-end');
  await page.click('#play');
  assert.ok((await now()) < 5, 'Play again starts over');
  await page.click('#play');

  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, 'no sideways scrolling');
  assert.deepEqual(errors, [], 'no console errors');
  await page.close();
}
await browser.close();
server.close();
console.log(`ok: screenshots in ${out}`);
