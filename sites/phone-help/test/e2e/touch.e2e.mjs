// Two faults seen on a real iPhone, by real touch and with the keyboard's height taken away (owner asks 2026-12-30 and 2026-12-31):
// a finger on the globe held the page, and the results of a search were behind the keyboard.
//   PW_DIR=<folder with playwright> node sites/phone-help/test/e2e/touch.e2e.mjs     Env: BROWSERS=chromium,webkit
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public');
const pw = createRequire((process.env.PW_DIR || ROOT) + '/')('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const srv = http.createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname, f = path.join(ROOT, p === '/' ? 'index.html' : p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${srv.address().port}/`;
const top = (page, css) => page.locator(css).evaluate((e) => Math.round(e.getBoundingClientRect().top));

// Swipes that begin on the globe. A finger wobbles before it goes up: that first small move sideways is what used to hold the page.
async function swipes(browser, [width, height], simple) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true });
  if (simple) await context.addCookies([{ name: 'simple', value: 'on', url: base }]);
  const page = await context.newPage(); await page.goto(`${base}?lang=en&phone=iphone&country=ae#place`); await page.waitForSelector('#globe'); await page.waitForTimeout(1200);
  const cdp = await context.newCDPSession(page), touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  for (const [name, wx, wy, way, ms] of [['straight up', 0, -14, -11, 16], ['a wobble to the right, then up', 16, -3, -11, 16], ['a slow wobble to the left, then up', -16, -4, -11, 40], ['a quick flick up', 16, -3, -11, 6], ['a wobble, then down', 16, 3, 11, 16]]) {
    await page.evaluate((y) => scrollTo(0, y), way > 0 ? 150 : 0); await page.waitForTimeout(250);
    let [x, y] = await page.locator('#globe').evaluate((e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, Math.max(90, r.top + r.height / 2)]; });
    const from = await page.evaluate(() => scrollY);
    await touch('touchStart', [{ x, y }]); x += wx; y += wy; await touch('touchMove', [{ x, y }]);
    for (let i = 0; i < 14; i++) { await page.waitForTimeout(ms); y += way; await touch('touchMove', [{ x, y }]); }
    await touch('touchEnd', []); await page.waitForTimeout(400);
    const moved = (await page.evaluate(() => scrollY)) - from; assert.ok(moved * -way > 60 * Math.abs(way), `${width} wide: ${name}, started on the globe, moved the page by ${moved}`);
  }
  await context.close();
}

// An iPhone's keyboard lies over the page and does not make it smaller: only visualViewport says so. A browser under test has no keyboard.
async function keyboard(browser, [width, height, keys], lang, simple) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true }), seen = height - keys, at = `${lang} ${width}x${height}${simple ? ' simple' : ''}`;
  if (simple) await context.addCookies([{ name: 'simple', value: 'on', url: base }]);
  await context.addInitScript(() => { const v = Object.assign(new EventTarget(), { height: innerHeight, width: innerWidth, offsetTop: 0, scale: 1 }); Object.defineProperty(window, 'visualViewport', { value: v }); window.keyboard = (h) => { v.height = innerHeight - h; v.dispatchEvent(new Event('resize')); }; });
  const page = await context.newPage(), open = () => page.evaluate((k) => window.keyboard(k), keys), wide = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `${at}: the page slides sideways`);
  await page.goto(`${base}?lang=${lang}&phone=iphone&country=in#place`); await page.waitForSelector('#globe'); await wide();
  for (const [id, words] of [['lands', 'united arab emirate'], ['lang-sheet', 'hindi']]) {
    await page.locator(`.where [popovertarget=${id}]`).tap(); const box = `#${id} .lang-find`, stood = await top(page, box);
    await page.locator(box).tap(); await open();
    for (const letter of words) { await page.keyboard.type(letter); assert.equal(await top(page, box), stood, `${at} ${id}: the search box moved while typing`); }
    const first = await page.locator(`#${id} li:not([hidden])`).first().evaluate((e) => e.getBoundingClientRect().bottom); assert.ok(first <= seen, `${at} ${id}: the first match ends at ${first}, the keyboard starts at ${seen}`);
    await page.locator(box).fill('');
    const last = await page.locator(`#${id} ul`).evaluate((ul) => { ul.scrollTop = 1e6; return ul.lastElementChild.getBoundingClientRect().bottom; }); assert.ok(last <= seen, `${at} ${id}: the last row cannot be brought above the keyboard`);
    await page.locator(`#${id} .lang-close`).tap(); await page.evaluate(() => window.keyboard(0));
  }
  await page.goto(`${base}?lang=${lang}&phone=iphone&country=in&again=1`); await page.waitForSelector('#q'); await wide();
  await page.locator('#q').tap(); await open(); await page.waitForTimeout(700); const stood = await top(page, '#q');
  for (const letter of lang === 'ar' ? 'واي فاي' : 'wifi not working') { await page.keyboard.type(letter); await page.waitForTimeout(60); }
  await page.waitForSelector('main.found'); await page.waitForTimeout(900);
  assert.ok(Math.abs((await top(page, '#q')) - stood) < 3, `${at}: the question moved while typing`);
  const answer = await page.locator('#found .wall a, #found .wall button').first().locator('.name').evaluate((e) => e.getBoundingClientRect().bottom); assert.ok(answer <= seen, `${at}: the first answer ends at ${answer}, the keyboard starts at ${seen}`);
  await context.close();
}

for (const engine of (process.env.BROWSERS || 'chromium,webkit').split(',')) {
  const browser = await pw[engine].launch();
  // Only Chromium can be scrolled by a pretended finger.
  if (engine === 'chromium') for (const [size, simple] of [[[394, 717], false], [[375, 548], true]]) await swipes(browser, size, simple);
  for (const [size, lang, simple] of [[[394, 717, 380], 'en', false], [[375, 553, 270], 'en', false], [[375, 553, 270], 'ar', true]]) await keyboard(browser, size, lang, simple);
  await browser.close(); console.log(`${engine}: a finger on the globe scrolls the page, and results stay above the keyboard`);
}
srv.close();
