// Plays Red Cliffs from start to finish in Chromium and uses every control on the way, at laptop and phone size.
// Then it checks the two quiet cases: reduced motion, and a browser that cannot draw the painting.
// Not part of `npm test` (it needs a browser).
// Run: PW_DIR=<folder with playwright> node test/e2e/red-cliffs.mjs [folder for screenshots] [light|dark]
// SCALE=2 takes the screenshots at twice the size, for people to look at. QUICK=1 skips the full play.
// It serves public/ itself. Headless Chromium draws slowly, so the battle is played at twice speed.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { CHAPTERS, DURATION } from '../../public/js/red-cliffs/battle.js';
const { chromium } = createRequire((process.env.PW_DIR || process.cwd()) + '/')('playwright');

const out = process.argv[2] || '/tmp/red-cliffs-play', scheme = process.argv[3] || 'light';
const scale = Number(process.env.SCALE) || 1;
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
const N = CHAPTERS.length;
const FIRE = CHAPTERS.findIndex((c) => c.title === 'Fire on the water');

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

async function open(options, before) {
  const context = await browser.newContext({ colorScheme: scheme, deviceScaleFactor: scale, ...options });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  if (before) await page.addInitScript(before);
  await page.goto(`${base}/red-cliffs/`);
  await page.waitForFunction(() => window.battle && document.fonts.status === 'loaded');
  return { context, page, errors };
}

for (const [size, viewport] of [['laptop', { width: 1280, height: 800 }], ['phone', { width: 390, height: 844 }]]) {
  const { context, page, errors } = await open({ viewport, hasTouch: size === 'phone' });
  const now = () => page.evaluate(() => window.battle.t);
  const cam = () => page.evaluate(() => ({ ...window.battle.cam }));
  const text = (id) => page.locator(`#${id}`).textContent();
  // A picture is taken once the camera has stopped gliding to its place. Headless Chromium draws slowly, so that can take a while.
  const settle = async () => {
    for (let was = '', tries = 0; tries < 40; tries++) {
      await page.waitForTimeout(700);
      const is = JSON.stringify(Object.values(await cam()).map((v) => v.toFixed(2)));
      if (is === was) break;
      was = is;
    }
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(300);
  };
  const shot = async (name) => { await settle(); await page.screenshot({ path: `${out}/${size}-${scheme}-${name}.jpg`, type: 'jpeg', quality: 82 }); };
  const picture = async () => { await settle(); return page.locator('#field').screenshot({ type: 'png' }); };
  const log = (step) => console.log(`${size}: ${step}`);

  assert.equal(await page.locator('#stage.is-flat').count(), 0, 'the picture is drawn');
  assert.equal(await text('phase'), `1 of ${N}`);
  assert.equal(await text('title'), CHAPTERS[0].title);
  assert.equal(await text('scale'), '1000');
  assert.ok(await page.locator('#prev').isDisabled(), 'Back is off at the start');
  const opening = await picture();
  // A painted picture does not squeeze down like a blank one: a flat sheet of this size is a few thousand bytes.
  assert.ok(opening.length > 60000, `the opening picture has brushwork in it (${opening.length} bytes)`);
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

  // Next and Back walk the chapters. Each one is kept as a picture.
  await page.locator('#scrub').fill('0');
  const seen = [await text('title')];
  for (let i = 1; i < N; i++) {
    await page.click('#next');
    seen.push(await text('title'));
    assert.equal(await text('text'), CHAPTERS[i].text, 'the telling changes with the chapter');
    await shot(`chapter-${i + 1}`);
  }
  assert.deepEqual(seen, CHAPTERS.map((c) => c.title), 'every chapter, in order');
  assert.equal(await text('phase'), `${N} of ${N}`);
  assert.ok(await page.locator('#next').isDisabled(), 'Next is off at the end');
  await page.click('#prev');
  assert.equal(await text('phase'), `${N - 1} of ${N}`);
  log(`Next and Back: ${seen.join(', ')}`);

  // The slider goes to any moment, forwards and backwards, by pointer and by keyboard.
  const box = await page.locator('#scrub').boundingBox();
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height / 2);
  assert.ok(Math.abs((await now()) - DURATION / 2) < 6, `slider middle is near the middle, got ${await now()}`);
  await page.locator('#scrub').focus();
  const before = await now();
  await page.keyboard.press('ArrowLeft');
  assert.ok((await now()) < before, 'the slider steps back with the keyboard');
  await page.locator('#scrub').fill('70');
  assert.equal(await now(), 70);
  assert.equal(await text('title'), 'Fire on the water');
  assert.equal(await text('phase'), `${FIRE + 1} of ${N}`);
  const burning = await picture();
  assert.ok(!burning.equals(opening), 'the picture at the fire is not the opening picture');
  log('slider');

  // Names on and off, on the south bank: no close-up covers it, and the short play below does not leave it. A phone starts without names.
  await page.locator('#scrub').fill('24');
  if (size === 'phone') await page.check('#names');
  await page.waitForTimeout(700);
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
  // Zoom: buttons, Ctrl and wheel, two fingers, and the keyboard.
  await page.click('#closer');
  const c2 = await cam();
  assert.ok(c2.dist < c1.dist, 'Closer comes closer');
  await page.click('#farther'); await page.click('#farther');
  const c3 = await cam();
  assert.ok(c3.dist > c1.dist, 'Farther steps back');
  await page.evaluate(() => scrollTo(0, 0));
  await page.mouse.move(cx, cy);
  await page.keyboard.down('Control'); await page.mouse.wheel(0, -40); await page.keyboard.up('Control');
  const c4 = await cam();
  assert.ok(c4.dist < c3.dist, 'Ctrl and wheel zooms');
  if (size === 'phone') {
    // Two fingers moving apart come closer; this is how a phone zooms.
    const touch = await context.newCDPSession(page);
    const fingers = (gap) => [{ x: Math.round(cx - gap), y: Math.round(cy), id: 1 }, { x: Math.round(cx + gap), y: Math.round(cy), id: 2 }];
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: fingers(30) });
    for (const gap of [36, 44, 52, 60]) await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: fingers(gap) });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const pinched = await cam();
    assert.ok(pinched.dist < c4.dist, `two fingers moving apart come closer (${c4.dist} to ${pinched.dist})`);
    await page.click('#farther');
    await page.evaluate(() => scrollTo(0, 0));
  }
  await page.locator('#field').focus();
  const c5 = await cam();
  await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowUp'); await page.keyboard.press('-');
  const c6 = await cam();
  assert.ok(c6.yaw !== c5.yaw && c6.pitch !== c5.pitch && c6.dist > c5.dist, 'arrow keys and minus move the view');
  await page.keyboard.press('+');
  assert.ok((await cam()).dist < c6.dist, 'plus comes closer');
  await page.keyboard.press(' ');
  assert.equal(await text('play'), 'Pause', 'space plays');
  await page.keyboard.press(' ');
  assert.notEqual(await text('play'), 'Pause', 'space pauses');
  await shot('turned-by-hand');
  await page.click('#follow');
  assert.equal(await page.getAttribute('#follow', 'aria-pressed'), 'true');
  log('names, drag, zoom, keyboard and follow');
  await page.locator('#scrub').fill('70');
  await shot('2-fire');
  if (process.env.QUICK) { await context.close(); continue; }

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
  assert.equal(await now(), DURATION);
  assert.equal(titles.size, N, 'every chapter passed while playing');
  assert.equal(await text('phase'), `${N} of ${N}`);
  log(`played start to finish in ${Math.round((Date.now() - started) / 1000)} s of test time`);
  await shot('3-end');
  await page.click('#play');
  assert.ok((await now()) < 5, 'Play again starts over');
  await page.click('#play');

  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, 'no sideways scrolling');
  assert.deepEqual(errors, [], 'no console errors');
  await context.close();
}

// Reduced motion: the painting holds still when nothing is playing, and the controls still work.
{
  const { context, page, errors } = await open({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  assert.equal(await page.locator('#stage.is-flat').count(), 0, 'the picture is drawn');
  await page.locator('#scrub').fill('70');
  await page.waitForTimeout(1500);
  const a = await page.locator('#field').screenshot({ type: 'png' });
  await page.waitForTimeout(1500);
  const b = await page.locator('#field').screenshot({ type: 'png' });
  assert.ok(a.equals(b), 'nothing moves while the battle is paused');
  await page.click('#next');
  assert.equal(await page.locator('#title').textContent(), CHAPTERS[FIRE + 1].title);
  await page.click('#play');
  await page.waitForFunction(() => window.battle.t > 87, null, { timeout: 120000 });
  await page.click('#play');
  await page.screenshot({ path: `${out}/laptop-${scheme}-reduced-motion.jpg`, type: 'jpeg', quality: 82 });
  assert.deepEqual(errors, [], 'no console errors');
  console.log('reduced motion: still when paused, plays when asked');
  await context.close();
}

// A browser that cannot draw the painting still tells the battle in words.
{
  const { context, page, errors } = await open({ viewport: { width: 390, height: 844 } }, () => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : real.call(this, kind, ...rest); };
  });
  assert.equal(await page.locator('#stage.is-flat').count(), 1, 'the stage says it cannot draw');
  assert.ok(await page.locator('.flat-note').isVisible(), 'and says so in words');
  for (let i = 1; i < N; i++) {
    await page.click('#next');
    assert.equal(await page.locator('#title').textContent(), CHAPTERS[i].title);
    assert.equal(await page.locator('#text').textContent(), CHAPTERS[i].text);
  }
  await page.locator('#scrub').fill('0');
  assert.equal(await page.locator('#phase').textContent(), `1 of ${N}`);
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: `${out}/phone-${scheme}-no-painting.jpg`, type: 'jpeg', quality: 82 });
  assert.deepEqual(errors, [], 'no console errors');
  console.log('no painting: the chapters still step through in words');
  await context.close();
}

await browser.close();
server.close();
console.log(`ok: screenshots in ${out}`);
