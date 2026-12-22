// Plays Austerlitz from start to finish in Chromium with every control. Not part of `npm test` (it needs a browser).
// Run: node test/e2e/austerlitz.mjs [folder for screenshots] [laptop|phone] [light|dark]. PW_DIR: a folder with playwright installed.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire((process.env.PW_DIR || process.cwd()) + '/')('playwright');

const [out = '/tmp/austerlitz-play', size = 'laptop', scheme = 'light'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const root = new URL('../../public/', import.meta.url).pathname;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { const body = await readFile(join(root, path)); res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' }).end(body); }
  catch { res.writeHead(404).end('not found'); }
}).listen(0);
const url = `http://localhost:${server.address().port}/austerlitz/`;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const viewport = size === 'phone' ? { width: 390, height: 844 } : { width: 1280, height: 800 };
const log = (step) => console.log(`${size} ${scheme}: ${step}`);
const errors = [];
const open = async (options = {}) => {
  const page = await browser.newPage({ viewport, colorScheme: scheme, hasTouch: size === 'phone', ...options });
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  return page;
};
const page = await open();
await page.goto(url);
const now = () => page.evaluate(() => window.battle.t);
const cam = () => page.evaluate(() => ({ ...window.battle.cam }));
const text = (id) => page.locator(`#${id}`).textContent();
const frames = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
await page.waitForTimeout(2500);

assert.equal(await page.locator('#stage.is-flat').count(), 0, 'the picture is drawn');
assert.equal(await text('phase'), '1 of 8');
assert.equal(await text('hour'), '7:00 am');
assert.ok(await page.locator('#prev').isDisabled(), 'Back is off at the start');

await page.click('#play');
assert.equal(await text('play'), 'Pause');
await page.waitForFunction(() => window.battle.t > 1, null, { timeout: 60000 });
await page.selectOption('#speed', '0.5');
await page.selectOption('#speed', '2');
await page.click('#play');
const paused = await now();
await page.waitForTimeout(500);
assert.equal(await now(), paused, 'Pause holds the moment');
log('play, pause and speed');

const seen = [await text('title')];
for (let i = 0; i < 7; i++) { await page.click('#next'); seen.push(await text('title')); }
assert.equal(new Set(seen).size, 8, 'eight different chapters');
assert.ok(await page.locator('#next').isDisabled(), 'Next is off at the end');
await page.click('#prev');
assert.equal(await text('phase'), '7 of 8');
log('Next and Back through eight chapters');

const box = await page.locator('#scrub').boundingBox();
await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
assert.ok(Math.abs((await now()) - 80) < 8, `the slider's middle is near 80, got ${await now()}`);
const before = await now();
await page.keyboard.press('ArrowLeft');
assert.ok((await now()) < before, 'the slider steps back with the keyboard');
await page.locator('#scrub').fill('75');
await frames();
assert.equal(await text('hour'), '10:25 am');
assert.ok(await page.locator('.tag:visible').count() > 0, 'names show');
await page.uncheck('#names'); await frames();
assert.equal(await page.locator('.tag:visible').count(), 0, 'names hide');
await page.check('#names');
log('slider, hour and names');

await page.evaluate(() => scrollTo(0, 0));
const stage = await page.locator('#field').boundingBox();
const x = stage.x + stage.width * 0.7, y = stage.y + stage.height * 0.5;
const c0 = await cam();
await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 90, y + 40, { steps: 5 }); await page.mouse.up();
const c1 = await cam();
assert.ok(Math.abs(c1.yaw - c0.yaw) > 0.3 && c1.pitch !== c0.pitch, 'drag turns and tips the view');
assert.equal(await page.getAttribute('#follow', 'aria-pressed'), 'false');
await page.click('#closer');
const c2 = await cam();
assert.ok(c2.dist < c1.dist, 'Closer comes closer');
await page.click('#farther'); await page.click('#farther');
const c3 = await cam();
assert.ok(c3.dist > c1.dist, 'Farther steps back');
await page.evaluate(() => scrollTo(0, 0));
await page.mouse.move(x, y);
await page.keyboard.down('Control'); await page.mouse.wheel(0, -40); await page.keyboard.up('Control');
const c4 = await cam();
assert.ok(c4.dist < c3.dist, 'Ctrl and wheel zooms');
if (size === 'phone') {
  // The nearest view is 30 units away; the wheel must leave room to come closer.
  assert.ok(c4.dist > 31);
  const touch = await page.context().newCDPSession(page);
  const fingers = (gap) => [{ x: x - gap, y, id: 1 }, { x: x + gap, y, id: 2 }];
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: fingers(30) });
  for (const gap of [40, 55, 70, 90]) await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: fingers(gap) });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction((d) => window.battle.cam.dist < d, c4.dist, { timeout: 10000 }); // pinching out comes closer
}
await page.locator('#field').focus();
const c5 = await cam();
await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowUp'); await page.keyboard.press('-');
const c6 = await cam();
assert.ok(c6.yaw !== c5.yaw && c6.pitch !== c5.pitch && c6.dist > c5.dist, 'arrow keys and minus move the view');
await page.keyboard.press(' ');
assert.equal(await text('play'), 'Pause', 'space plays');
await page.keyboard.press(' ');
await page.click('#follow');
assert.equal(await page.getAttribute('#follow', 'aria-pressed'), 'true');
log('drag, zoom, keyboard and follow');

// The whole battle, untouched, from the first moment to the last.
await page.locator('#scrub').fill('0');
await page.selectOption('#speed', '2');
const titles = new Set(), started = Date.now();
await page.click('#play');
while ((await text('play')) !== 'Play again') {
  titles.add(await text('title'));
  assert.ok(Date.now() - started < 540000, `the battle should finish; stuck at ${await now()}`);
  await page.waitForTimeout(700);
}
titles.add(await text('title'));
assert.equal(await now(), 160);
assert.equal(titles.size, 8, 'every chapter passed while playing');
log(`played start to finish in ${Math.round((Date.now() - started) / 1000)} s`);
await page.click('#play');
assert.ok((await now()) < 5, 'Play again starts over');
assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, 'no sideways scrolling');
await page.close();

// Reduced motion: the picture holds still, and still answers the slider. These stills are the screenshots.
const calm = await open({ reducedMotion: 'reduce', deviceScaleFactor: 2 });
await calm.goto(url);
await calm.waitForTimeout(4000);
for (const [t, name] of [[0, '1-opening'], [66, '2-heights'], [141, '3-ice'], [160, '4-end']]) {
  await calm.locator('#scrub').fill(String(t));
  await calm.evaluate(() => { document.activeElement.blur(); scrollTo(0, 0); });
  await calm.waitForTimeout(3000);
  await calm.screenshot({ path: `${out}/${size}-${scheme}-${name}.jpg`, type: 'jpeg', quality: 86 });
}
const still = await calm.locator('#field').screenshot();
await calm.waitForTimeout(700);
assert.ok(still.equals(await calm.locator('#field').screenshot()), 'nothing moves under reduced motion');
await calm.close();
log('reduced motion');

// Without WebGL the words carry the battle.
const flat = await open();
await flat.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return kind.startsWith('webgl') ? null : get.call(this, kind, ...rest); }; });
await flat.goto(url);
assert.ok(await flat.locator('.flat-note').isVisible(), 'the note shows');
await flat.click('#next');
assert.equal(await flat.locator('#phase').textContent(), '2 of 8');
await flat.screenshot({ path: `${out}/${size}-${scheme}-no-webgl.jpg`, type: 'jpeg', quality: 80 });
log('no WebGL');
assert.deepEqual(errors, [], 'no console errors');
await browser.close();
server.close();
console.log(`ok: screenshots in ${out}`);
