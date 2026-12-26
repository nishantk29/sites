// Every site's screen, measured: one left and one right edge, one text width, close lines, small gaps inside the words and no large
// empty one round the picture. Run `npm run build`, then `npm run e2e`. The 3D scene is drawn in software here, so this is slow.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('public');
const ORIGIN = 'http://hub.test';
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp' };

test.use({ launchOptions: { executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } });
test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'phone-light', 'each test sets its own sizes, so once is enough');
  await page.route(`${ORIGIN}/**`, (route) => {
    let p = decodeURIComponent(new URL(route.request().url()).pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(ROOT, p), ok = fs.existsSync(file) && fs.statSync(file).isFile();
    return route.fulfill({ status: ok ? 200 : 404, contentType: TYPES[path.extname(file)] || 'text/plain', body: ok ? fs.readFileSync(file) : '' });
  });
});

const open = async (page, width, height) => {
  await page.setViewportSize({ width, height });
  await page.goto(`${ORIGIN}/`);
  await page.evaluate(() => document.fonts.ready);
};

// A phone with and without the browser's bars, a small phone, a tablet and a laptop.
for (const [width, height] of [[394, 859], [394, 700], [375, 548], [320, 568], [820, 1106], [1280, 720]]) {
  test(`${width}x${height}: the words, the marks and the count share their edges, with close lines and small gaps`, async ({ page }) => {
    await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => ({}); });
    await page.route('**/stage-3d.js', (route) => route.fulfill({ contentType: 'text/javascript', body: 'export const mount = (canvas, sections, { show }) => show();' }));
    await open(page, width, height);
    await page.waitForSelector('.has-stage', { state: 'attached' });
    const upright = height > width, phone = upright && width < 640;
    const faults = await page.evaluate(async ({ upright, phone }) => {
      document.documentElement.style.scrollSnapType = 'none';
      const out = [], box = (e) => e.getBoundingClientRect(), sites = [...document.querySelectorAll('.site')];
      const marks = [...document.querySelectorAll('.where li')], count = document.querySelector('.where__count');
      const dash = (tick) => { const r = box(tick), s = getComputedStyle(tick), left = r.left + parseFloat(s.paddingLeft); return { left, right: left + parseFloat(getComputedStyle(tick, '::before').width) }; };
      const ink = (e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); }; // the letters, not the box they sit in
      for (const site of sites) {
        site.scrollIntoView({ behavior: 'instant' });
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        const [name, desc, fact, go] = ['name', 'desc', 'fact'].map((n) => site.querySelector(`.site__${n}`)).concat(site.querySelector('.go'));
        const must = (ok, what) => { if (!ok) out.push(`${site.id}: ${what}`); };
        const left = box(name).left, style = getComputedStyle(desc);
        for (const [e, what] of [[desc, 'description'], [fact, 'fact'], [go, 'link']]) must(Math.abs(box(e).left - left) <= 1, `the ${what} starts at ${box(e).left}, the name at ${left}`);
        must(Math.abs(dash(marks[0].firstElementChild).left - left) <= 1, `the marks start at ${dash(marks[0].firstElementChild).left}, the name at ${left}`);
        const right = document.documentElement.clientWidth - left, end = phone ? dash(marks.at(-1).firstElementChild).right : ink(count).right;
        must(Math.abs(end - right) <= 1, `the row of marks ends at ${end}, the page's text edge is ${right}`);
        if (phone) must(Math.abs(ink(count).left - left) <= 1, `the count starts at ${ink(count).left}, the name at ${left}`);
        const room = (e) => { const s = getComputedStyle(e); return s.maxWidth === 'none' ? 'all' : s.maxWidth; };
        must(room(desc) === room(fact), `the description may be ${room(desc)} wide, the fact ${room(fact)}`);
        must(parseFloat(style.lineHeight) / parseFloat(style.fontSize) <= 1.5, `description lines are ${style.lineHeight} apart`);
        must(box(desc).top - box(name).bottom <= 12, `${box(desc).top - box(name).bottom} between name and description`);
        must(box(fact).top - box(desc).bottom <= 12, `${box(fact).top - box(desc).bottom} between description and fact`);
        if (upright) {
          const over = box(name).top - box(document.querySelector('.walk__stage')).bottom;
          must(over >= 0 && over <= 28, `${over} between the picture's band and the name`);
          const under = box(document.querySelector('.where')).top - box(go).bottom;
          must(under >= 0 && under <= (innerWidth < 360 ? 104 : 80), // on the narrowest phone one name takes a second line, and all leave room for it
            `${under} between the link and the count`);
        }
      }
      return out;
    }, { upright, phone });
    expect(faults).toEqual([]);
  });
}

test('on a phone every picture is centred on the text, fills most of its width and stands close to the name', async ({ page }) => {
  test.setTimeout(240_000);
  const [width, height] = [394, 859], margin = 16;
  // the sites' moving pictures keep their stills where graphics are drawn in software, as they are here, so it goes by another name
  await page.addInitScript(() => { for (const { prototype: p } of [WebGLRenderingContext, WebGL2RenderingContext]) { const get = p.getParameter; p.getParameter = function (k) { return k === 37446 || k === 7937 ? 'a graphics card' : get.call(this, k); }; } });
  await open(page, width, height);
  await page.waitForSelector('.has-stage', { state: 'attached', timeout: 60_000 });
  await page.addStyleTag({ content: '.nk-top,.where{visibility:hidden!important}' });
  for (const id of await page.locator('.site').evaluateAll((els) => els.map((e) => e.id))) {
    await page.evaluate((id) => document.getElementById(id).scrollIntoView({ behavior: 'instant' }), id);
    await page.waitForFunction((id) => document.documentElement.dataset.showing === id, id, { timeout: 30_000 });
    // it turns to face you, and then its moving picture takes over from the still, which is smaller
    await expect(async () => {
      const band = await page.evaluate(() => Math.floor(document.querySelector('.walk__stage').getBoundingClientRect().bottom));
      const shot = (await page.screenshot({ clip: { x: 0, y: 0, width, height: band }, scale: 'css' })).toString('base64');
      // the picture's own edges: columns and rows where more than a few pixels are clearly not the ground
      const at = await page.evaluate(async (shot) => {
        const img = new Image(); img.src = `data:image/png;base64,${shot}`; await img.decode();
        const c = new OffscreenCanvas(img.width, img.height).getContext('2d'); c.drawImage(img, 0, 0);
        const { data, width: w, height: h } = c.getImageData(0, 0, img.width, img.height), cols = Array(w).fill(0), rows = Array(h).fill(0);
        for (let i = 0; i < w * h; i++) if (Math.abs(data[i * 4] - data[0]) + Math.abs(data[i * 4 + 1] - data[1]) + Math.abs(data[i * 4 + 2] - data[2]) > 60) { cols[i % w]++; rows[Math.floor(i / w)]++; }
        const span = (a) => [a.findIndex((n) => n > 3), a.findLastIndex((n) => n > 3)];
        return { x: span(cols), y: span(rows) };
      }, shot);
      const said = `${id}: ${JSON.stringify(at)} in ${width}x${band}`;
      expect(at.x[0], said).toBeGreaterThanOrEqual(margin - 2);
      expect(at.x[1], said).toBeLessThanOrEqual(width - margin + 2);
      expect(at.x[1] - at.x[0], said).toBeGreaterThanOrEqual((width - 2 * margin) * 0.7);
      expect(Math.abs((at.x[0] + at.x[1]) / 2 - width / 2), said).toBeLessThanOrEqual(20);
      expect(band - at.y[1], said).toBeLessThanOrEqual(110);
    }).toPass({ intervals: [2000, 1000], timeout: 40_000 });
  }
});
