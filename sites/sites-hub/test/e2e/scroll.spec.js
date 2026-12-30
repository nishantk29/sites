// The front page settles one screen at a time: the list, each site in turn, the foot. This scrolls all the way down and back up with
// a wheel (laptop) or a finger (phone), gently and hard, and checks every stop. Run `npm run build`, then `npm run e2e`.
import { loadSites } from '../../scripts/cards.mjs';
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('public');
const ORIGIN = 'http://hub.test';
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp' };
const SITES = loadSites();

test.beforeEach(async ({ page }) => {
  await page.route(`${ORIGIN}/**`, (route) => {
    let p = decodeURIComponent(new URL(route.request().url()).pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(ROOT, p);
    const ok = fs.existsSync(file) && fs.statSync(file).isFile();
    return route.fulfill({ status: ok ? 200 : 404, contentType: TYPES[path.extname(file)] || 'text/plain', body: ok ? fs.readFileSync(file) : '' });
  });
  // Scrolling is what is under test, so the 3D scene stays off and the still pictures are used.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${ORIGIN}/`);
  // a finger put down in the very first frames is ignored by the browser
  await rest(page);
  await page.waitForTimeout(500);
});

// Waits for the page to stop moving and returns where it stopped.
async function rest(page) {
  let last = -1, same = 0;
  await expect.poll(async () => {
    const y = await page.evaluate(() => Math.round(scrollY));
    same = y === last ? same + 1 : 0;
    last = y;
    return same;
  }, { intervals: [100] }).toBeGreaterThanOrEqual(4);
  return last;
}

// One gesture, positive for down the page. A finger is real touch events: down, a few moves, up, so a quick one flings.
async function swipe(page, hasTouch, by, ms) {
  const { width, height } = page.viewportSize();
  if (!hasTouch) {
    await page.mouse.move(width / 2, height / 2);
    await page.mouse.wheel(0, by);
    return;
  }
  await page.waitForTimeout(600); // as a person would: the last scroll has finished before the next starts
  const cdp = await page.context().newCDPSession(page);
  const x = width / 2, y = by > 0 ? height * 0.8 : height * 0.2;
  // each point carries the time a real finger would have been there, so a slow machine does not turn a flick into a drag
  const start = Date.now() / 1000;
  const touch = (type, i, at) => cdp.send('Input.dispatchTouchEvent', { type, timestamp: start + (i * ms) / 1000, touchPoints: at === undefined ? [] : [{ x, y: at }] });
  await touch('touchStart', 0, y);
  for (let i = 1; i <= 8; i++) { await touch('touchMove', i, y - (by * i) / 8); await page.waitForTimeout(ms); }
  await touch('touchEnd', 8);
  await cdp.detach();
}

// Every stop, top to bottom: the list, then each site. The sign-off shares the last site's screen.
const stops = (page) => page.evaluate(() => [0, ...[...document.querySelectorAll('.site')].map((s) => Math.round(s.getBoundingClientRect().top + scrollY))]);

// Down every stop and back up, one call of `move` each, checking where the page came to rest and what it says.
async function walk(page, move) {
  const at = await stops(page);
  expect(at).toHaveLength(SITES.length + 1);
  // the last site is at the very end of the page, so there is no extra step for the foot
  expect(Math.abs(at.at(-1) - await page.evaluate(() => document.documentElement.scrollHeight - innerHeight))).toBeLessThanOrEqual(2);
  const check = async (i) => {
    await expect.poll(async () => Math.abs((await rest(page)) - at[i]), { message: `stop ${i} at ${at[i]}` }).toBeLessThanOrEqual(2);
    if (i >= 1) {
      await expect(page.locator('.where__count')).toHaveText(`${i} of ${SITES.length}`);
      await expect(page.locator('.tick[aria-current]')).toHaveAttribute('aria-label', SITES[i - 1].name);
      await expect(page.locator('.go').nth(i - 1)).toBeInViewport({ ratio: 1 });
    }
  };
  for (let i = 1; i < at.length; i++) { await move(1); await check(i); }
  await expect(page.locator('footer.nk-foot')).toBeInViewport({ ratio: 1 });
  for (let i = at.length - 2; i >= 0; i--) { await move(-1); await check(i); }
}

// A finger on a phone: a small flick must still reach the next screen, and a hard fling must not skip one.
for (const [how, share, ms] of [['a short flick', 0.25, 16], ['a hard fling', 0.6, 8]]) {
  test(`${how} moves exactly one screen, down to the foot and back up`, async ({ page, hasTouch }) => {
    test.skip(!hasTouch, 'touch screens only');
    test.setTimeout(90_000);
    await walk(page, (way) => swipe(page, true, way * share * page.viewportSize().height, ms));
  });
}

test('a wheel turn moves one screen, down to the foot and back up', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'mouse only');
  test.setTimeout(90_000);
  await walk(page, (way) => swipe(page, false, way * 0.7 * page.viewportSize().height));
});

test('the page keys move one screen, down to the foot and back up', async ({ page }) => {
  test.setTimeout(90_000);
  await walk(page, (way) => page.keyboard.press(way > 0 ? 'PageDown' : 'PageUp'));
});

test('the first screen names all the sites, and each name opens its site', async ({ page }) => {
  await expect(page.locator('.intro__line')).toContainText(/^Eleven small websites/);
  for (const s of SITES) await expect(page.locator('.jump', { hasText: s.name })).toBeInViewport({ ratio: 1 });
  // A name opens the site itself, the same place its screen's own button goes. The dots are the way to a site's screen.
  const at = (els) => els.map((e) => e.host + e.pathname);
  expect(await page.locator('.jump').evaluateAll(at)).toEqual(await page.locator('.site .go').evaluateAll(at));
  await page.locator('.tick[aria-label="Power"]').click();
  await rest(page);
  await expect(page.locator('.where__count')).toHaveText(`6 of ${SITES.length}`);
});

test('no sideways scroll, and every mark at the foot is a full tap target', async ({ page }) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  for (const box of await page.locator('.tick').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()))) {
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
});

// A screen taller than the window can be scrolled inside, and then one swipe no longer means one site. The heights are what is
// left of real phones once the browser's own bars are up.
for (const [width, height] of [[390, 664], [360, 560], [844, 390], [768, 1024], [1280, 720]]) {
  test.describe(`a ${width}x${height} screen`, () => {
    test.use({ viewport: { width, height } });
    test('holds the whole of every site', async ({ page }) => {
      for (const [i, h] of (await page.locator('.site').evaluateAll((els) => els.map((e) => e.offsetHeight))).entries()) expect(h, SITES[i].name).toBeLessThanOrEqual(height);
    });
  });
}

test('the pick button is whole on the first screen, above the dots bar', async ({ page }) => {
  await page.goto(`${ORIGIN}/`);
  for (const [width, height] of [[1280, 720], [820, 1106], [375, 548]]) {
    await page.setViewportSize({ width, height });
    const gap = await page.evaluate(() => { scrollTo(0, 0); return document.querySelector('.where').getBoundingClientRect().top - document.querySelector('#pick').getBoundingClientRect().bottom; });
    expect(gap, `${width}x${height}`).toBeGreaterThanOrEqual(0);
  }
});

test('at the very end the last site still shows its whole name under its picture', async ({ page }) => {
  // This browser cannot draw in 3D, so the drawing is left out and only the page around it is tested.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => ({}); });
  await page.route('**/stage-3d.js', (route) => route.fulfill({ contentType: 'text/javascript', body: 'export const mount = (canvas, sections, { show }) => show();' }));
  for (const [width, height] of [[430, 739], [375, 548], [820, 1106]]) {
    await page.setViewportSize({ width, height });
    await page.goto(`${ORIGIN}/`);
    await page.waitForSelector('.has-stage', { state: 'attached' });
    await page.evaluate(() => { document.documentElement.style.scrollSnapType = 'none'; scrollTo({ top: 1e6, behavior: 'instant' }); });
    await expect.poll(() => page.evaluate(() => document.querySelector('.site:last-child .site__name').getBoundingClientRect().top - document.querySelector('.walk__stage').getBoundingClientRect().bottom), `${width}x${height}`).toBeGreaterThanOrEqual(0);
  }
});

test('at every size every name fits its own column, and the pick button is on the screen', async ({ page }) => {
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [[844, 390], [667, 331], [1000, 700], [1280, 720], [375, 548], [360, 560], [390, 664]]) {
    await page.setViewportSize({ width, height });
    const spill = () => page.locator('.jump').evaluateAll((els) => els.filter((e) => { const r = document.createRange(); r.selectNodeContents(e.querySelector('span')); return r.getBoundingClientRect().right > e.getBoundingClientRect().right || r.getBoundingClientRect().left < e.getBoundingClientRect().left; }).map((e) => e.textContent.trim()));
    await expect.poll(spill, `${width}x${height}`).toEqual([]);
    await expect(page.locator('#pick')).toBeInViewport({ ratio: 1 });
  }
});

test('every mark at the foot is on the screen and can be tapped, on the narrowest phone too', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.evaluate(() => document.documentElement.classList.add('has-stage')); // the layout with the 3D scene, whether or not this browser draws it
  // the 3D canvas takes a moment to follow the new width
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), { message: 'no sideways scroll' }).toBeLessThanOrEqual(0);
  await page.evaluate(() => document.getElementById('power').scrollIntoView({ behavior: 'instant' }));
  for (const s of SITES) {
    await expect(page.locator(`.tick--${s.host}`)).toBeInViewport({ ratio: 1 });
    expect(await page.locator(`.tick--${s.host}`).evaluate((e) => { const r = e.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === e; }), s.host).toBe(true);
  }
});

test('nothing moves when the button and the 3D scene arrive', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => ({}); });
  let arrive;
  const held = new Promise((done) => { arrive = done; });
  await page.route('**/{stage-3d,pick}.js', async (route) => {
    await held;
    const stage = route.request().url().includes('stage-3d');
    return route.fulfill({ contentType: 'text/javascript', body: stage ? 'export const mount = (canvas, sections, { show }) => show();' : fs.readFileSync(path.join(ROOT, 'pick.js')) });
  });
  for (const [width, height] of [[394, 859], [394, 700], [375, 548]]) {
    await page.setViewportSize({ width, height });
    await page.goto(`${ORIGIN}/`, { waitUntil: 'commit' });
    await page.waitForSelector('footer.nk-foot', { state: 'attached' });
    await page.evaluate(() => document.fonts.ready);
    const tops = () => page.evaluate(() => [...document.querySelectorAll('.jump, .site__name, .go')].map((e) => Math.round(e.getBoundingClientRect().top + scrollY)));
    const before = await tops();
    arrive();
    await page.waitForSelector('.has-stage #pick:not([hidden])', { state: 'attached' });
    const after = await tops();
    expect(before.map((y, i) => Math.abs(after[i] - y)).filter((by) => by > 1), `${width}x${height}`).toEqual([]);
  }
});

// The list may be taller than the screen (a small phone, large text, more sites). Every name must still be reachable by an
// ordinary swipe, stay put, and open its site: the snapping once threw the page back to the top (2026-12-30).
for (const [width, height, rows, text] of [[390, 664, SITES.length], [390, 664, SITES.length, 'large'], [430, 739, SITES.length], [360, 560, SITES.length], [390, 664, 20]]) {
  test(`every name can be reached and tapped at ${width}x${height} with ${rows} in the list${text ? `, ${text} text` : ''}`, async ({ page, hasTouch }) => {
    test.setTimeout(120_000);
    await page.route('https://*.hatethespurs.com/**', (route) => route.fulfill({ contentType: 'text/html', body: 'there' }));
    await page.setViewportSize({ width, height });
    if (text) await page.addInitScript((t) => localStorage.setItem('text', t), text);
    for (let i = 0; i < rows; i++) {
      await page.goto(`${ORIGIN}/`);
      await rest(page);
      // more sites than there are yet: copies of the last row
      await page.evaluate((n) => { const list = document.querySelector('.index'); while (list.children.length < n) list.append(list.lastElementChild.cloneNode(true)); }, rows);
      const row = page.locator('.jump').nth(i);
      const whole = () => row.evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1; });
      for (let tries = 0; tries < 6 && !(await whole()); tries++) { await swipe(page, hasTouch, 150, 60); await rest(page); }
      expect(await whole(), `row ${i + 1} stays on the screen`).toBe(true);
      const to = await row.evaluate((e) => e.href);
      // the copies have no link of their own from pick.js, so only the real rows are followed
      if (i >= SITES.length) continue;
      await (hasTouch ? row.tap() : row.click());
      await expect(page).toHaveURL(to);
    }
  });
}
