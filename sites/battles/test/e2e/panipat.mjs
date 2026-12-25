// Plays First Panipat from start to finish in Chromium and uses every control on the way, at laptop and phone size.
// Modelled on play.mjs (Cannae's). Not part of `npm test` (it needs a browser).
// Run: PW_DIR=<folder with playwright> node test/e2e/panipat.mjs [folder for screenshots] [light|dark]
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
  await page.goto(`${base}/panipat/`);
  const now = () => page.evaluate(() => window.battle.t);
  const cam = () => page.evaluate(() => ({ ...window.battle.cam }));
  const text = (id) => page.locator(`#${id}`).textContent();
  // A picture is taken once the camera has finished gliding to its place for that chapter.
  const settle = async () => {
    for (let i = 0, was = null; i < 60; i++) {
      const c = await cam();
      if (was && Math.abs(c.dist - was.dist) < 0.1 && Math.abs(c.x - was.x) < 0.05 && Math.abs(c.yaw - was.yaw) < 0.002) return;
      was = c;
      await page.waitForTimeout(500);
    }
  };
  // The picture stops drawing while it is scrolled out of sight, so come back to the top before waiting for the camera.
  const shot = async (name) => { await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300); await settle(); await page.waitForTimeout(800); await page.screenshot({ path: `${out}/${size}-${scheme}-${name}.jpg`, type: 'jpeg', quality: 78 }); };
  const log = (step) => console.log(`${size}: ${step}`);

  assert.equal(await page.locator('#stage.is-flat').count(), 0, 'the picture is drawn');
  assert.equal(await text('phase'), '1 of 7');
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

  // Next and Back walk the seven chapters.
  const seen = [await text('title')];
  for (let i = 0; i < 6; i++) { await page.click('#next'); seen.push(await text('title')); }
  assert.equal(new Set(seen).size, 7, 'seven different chapters');
  assert.equal(await text('phase'), '7 of 7');
  assert.ok(await page.locator('#next').isDisabled(), 'Next is off at the end');
  await page.click('#prev');
  assert.equal(await text('phase'), '6 of 7');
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
  assert.equal(await text('title'), 'Guns and arrows');
  log('slider');

  // Names on and off, at the halt: the close-up at 74 covers the picture and its names. The camera needs time to get there.
  await page.locator('#scrub').fill('41');
  if (size === 'phone') await page.check('#names');
  await page.locator('.tag:visible').first().waitFor({ timeout: 60000 });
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
  // On a phone the zoom buttons sit below the picture, so pressing them scrolls the page: find the picture again.
  await page.evaluate(() => scrollTo(0, 0));
  const again = await page.locator('#field').boundingBox();
  await page.mouse.move(again.x + again.width * 0.7, again.y + again.height * 0.5);
  await page.keyboard.down('Control'); await page.mouse.wheel(0, -120); await page.keyboard.up('Control');
  const c4 = await cam();
  assert.ok(c4.dist < c3.dist, 'Ctrl and wheel zooms');
  if (size === 'phone') {
    // Two fingers moving apart come closer; this is how a phone zooms.
    // The wheel may have brought the view as close as it goes, so step back first.
    await page.click('#farther'); await page.click('#farther');
    await page.evaluate(() => scrollTo(0, 0));
    const apart = await cam();
    const mid = await page.locator('#field').boundingBox();
    const mx = mid.x + mid.width * 0.5, my = mid.y + mid.height * 0.5;
    const touch = await page.context().newCDPSession(page);
    const fingers = (gap) => [{ x: mx - gap, y: my, id: 1 }, { x: mx + gap, y: my, id: 2 }];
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
  log('names, drag, zoom, keyboard and follow');
  await page.locator('#scrub').fill('54');
  await shot('2-round-both-ends');
  await page.locator('#scrub').fill('68');
  await shot('3-guns-and-arrows');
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
  assert.equal(titles.size, 7, 'every chapter passed while playing');
  assert.equal(await text('phase'), '7 of 7');
  log(`played start to finish in ${Math.round((Date.now() - started) / 1000)} s of test time`);
  await shot('4-end');
  await page.click('#play');
  assert.ok((await now()) < 5, 'Play again starts over');
  await page.click('#play');

  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, 'no sideways scrolling');
  assert.deepEqual(errors, [], 'no console errors');
  await page.close();
}

// With motion turned down the picture stands still: no glide in, and each chapter's view appears at once.
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme: scheme, reducedMotion: 'reduce' });
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${base}/panipat/`);
  const cam = () => page.evaluate(() => ({ ...window.battle.cam }));
  await page.waitForTimeout(1200);
  const first = await cam();
  await page.waitForTimeout(1200);
  assert.deepEqual(await cam(), first, 'nothing glides while the page rests');
  await page.click('#next');
  assert.equal(await page.locator('#phase').textContent(), '2 of 7');
  await page.waitForTimeout(600);
  const second = await cam();
  assert.notDeepEqual(second, first, 'the next chapter has its own view');
  await page.waitForTimeout(800);
  assert.deepEqual(await cam(), second, 'and it arrived at once');
  await page.screenshot({ path: `${out}/still-${scheme}.jpg`, type: 'jpeg', quality: 78 });
  assert.deepEqual(errors, [], 'no console errors with motion turned down');
  await page.close();
  console.log('reduced motion: the picture stands still and follows the buttons');
}

// A browser without WebGL2 gets the note and the words, and the buttons still step through the battle.
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme: scheme });
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return kind === 'webgl2' ? null : real.call(this, kind, ...rest); };
  });
  await page.goto(`${base}/panipat/`);
  assert.equal(await page.locator('#stage.is-flat').count(), 1, 'the page knows it cannot draw');
  assert.ok(await page.locator('.flat-note').isVisible(), 'and says so');
  const seen = [await page.locator('#title').textContent()];
  for (let i = 0; i < 6; i++) { await page.click('#next'); seen.push(await page.locator('#title').textContent()); }
  assert.equal(new Set(seen).size, 7, 'all seven chapters can still be read');
  assert.ok((await page.locator('#text').textContent()).length > 80, 'with their words');
  await page.screenshot({ path: `${out}/no-webgl-${scheme}.jpg`, type: 'jpeg', quality: 78 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, 'no sideways scrolling');
  assert.deepEqual(errors, [], 'no console errors without WebGL');
  await page.close();
  console.log('no WebGL: the battle is told in words');
}

await browser.close();
server.close();
console.log(`ok: screenshots in ${out}`);
