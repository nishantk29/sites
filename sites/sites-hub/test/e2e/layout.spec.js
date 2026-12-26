// Computed-style and bounding-box checks on the built pages: run `npm run build`, then `npm run e2e`.
// The pages are served from public/ through a route, so no server is needed.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('public');
const ORIGIN = 'http://hub.test';
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain', '.js': 'text/javascript', '.avif': 'image/avif', '.webp': 'image/webp' };
const SITES = JSON.parse(fs.readFileSync('data/sites.json', 'utf8'));
const PAGES = ['/', '/help/', '/credits/', '/nope'];

test.beforeEach(async ({ page }) => {
  await page.route(`${ORIGIN}/**`, (route) => {
    let p = decodeURIComponent(new URL(route.request().url()).pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(ROOT, p);
    const ok = file.startsWith(ROOT) && fs.existsSync(file) && fs.statSync(file).isFile();
    const target = ok ? file : path.join(ROOT, '404.html');
    return route.fulfill({ status: ok ? 200 : 404, contentType: TYPES[path.extname(target)] || 'application/octet-stream', body: fs.readFileSync(target) });
  });
});

async function audit(page) {
  return page.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 1 && r.height > 1 && cs.visibility !== 'hidden'; };
    const weights = new Set(), small = [], short = [];
    for (const e of document.querySelectorAll('body *')) {
      if (!vis(e)) continue;
      const own = e.tagName === 'text' || e.tagName === 'tspan' || [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!own) continue;
      const cs = getComputedStyle(e);
      weights.add(cs.fontWeight);
      if (parseFloat(cs.fontSize) < 15) small.push(`${e.tagName} ${cs.fontSize}`);
    }
    for (const e of document.querySelectorAll('main .nk-btn, main input, main button')) {
      if (vis(e) && e.getBoundingClientRect().height < 51.5) short.push(`${e.tagName}.${e.className}`);
    }
    return { weights: [...weights].sort(), small, short, overflow: document.documentElement.scrollWidth - innerWidth };
  });
}

for (const p of PAGES) {
  test(`${p}: no text under 15px, weights 400/700/900 only, 52px controls, no sideways scroll`, async ({ page }) => {
    await page.goto(ORIGIN + p);
    const r = await audit(page);
    expect(r.small).toEqual([]);
    expect(r.short).toEqual([]);
    expect(r.overflow).toBeLessThanOrEqual(0);
    for (const w of r.weights) expect(['400', '700', '900']).toContain(w);
  });
}

test('credits copy is plain words: no repository paths, no file names', async ({ page }) => {
  await page.goto(`${ORIGIN}/credits/`);
  const text = await page.locator('main').innerText();
  expect(text).not.toMatch(/public\/|CREDITS\.md|\.md\b/);
});

test('the hub is the family itself: its chrome never says "Game Night" or links the games as the family', async ({ page }) => {
  for (const p of ['/credits/', '/help/']) {
    await page.goto(ORIGIN + p);
    await expect(page.locator('.nk-family-link')).toHaveCount(0);
    expect((await page.locator('header.nk-top').innerText()) + (await page.locator('footer.nk-foot').innerText())).not.toMatch(/Game Night/);
  }
});

test('home: every site shows its picture or the 3D scene, and Pick one for me moves focus to its link', async ({ page }) => {
  await page.goto(`${ORIGIN}/`);
  await expect(page.locator('.site__desc')).toHaveCount(SITES.length);
  await expect(page.locator('.site__art')).toHaveCount(SITES.length);
  await page.locator('#pick').click();
  await expect(page.locator('#pick-out')).toContainText('How about');
  await expect(page.locator('.go:focus')).toHaveCount(1);
});

test('home with reduced motion: the pictures are shown and the 3D scene is never fetched', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  const asked = [];
  await page.route(`${ORIGIN}/**`, (route) => {
    let p = new URL(route.request().url()).pathname;
    asked.push(p);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(ROOT, p);
    return route.fulfill({ status: fs.existsSync(file) ? 200 : 404, contentType: TYPES[path.extname(file)] || 'text/plain', body: fs.existsSync(file) ? fs.readFileSync(file) : '' });
  });
  await page.goto(`${ORIGIN}/`);
  await expect(page.locator('.site__art').first()).toBeVisible();
  expect(asked).not.toContain('/stage-3d.js');
  await context.close();
});

// Balanced lines and names that stay together: nothing ends with one word alone on a line, at phone, tablet or laptop width.
for (const [width, height] of [[375, 548], [430, 739], [820, 1100], [1280, 720]]) {
  test(`home at ${width}x${height}: no word is left alone at the end of a site's lines, and the pick button is on the first screen`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(`${ORIGIN}/`);
    await page.evaluate(() => document.fonts.ready);
    const alone = await page.evaluate(() => [...document.querySelectorAll('.site__desc,.site__fact')].flatMap((e) => {
      const words = [...e.firstChild.data.matchAll(/\S+/g)], range = document.createRange();
      const top = (w) => { range.setStart(e.firstChild, w.index); range.setEnd(e.firstChild, w.index + 1); return range.getBoundingClientRect().top; };
      const tops = words.map(top);
      return Math.abs(tops.at(-1) - tops.at(-2)) > 8 ? [e.textContent] : [];
    }));
    expect(alone).toEqual([]);
    const pick = await page.locator('#pick').boundingBox();
    expect(pick.y + pick.height).toBeLessThanOrEqual(height);
  });
}
