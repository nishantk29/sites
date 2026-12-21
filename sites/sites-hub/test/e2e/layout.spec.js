// Computed-style and bounding-box checks on the built pages: run `npm run build`, then `npm run e2e`.
// The pages are served from public/ through a route, so no server is needed.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('public');
const ORIGIN = 'http://hub.test';
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain', '.js': 'text/javascript', '.avif': 'image/avif', '.webp': 'image/webp' };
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

test('the sites list heading is on the type scale (or truly hidden)', async ({ page }) => {
  await page.goto(`${ORIGIN}/`);
  const h = page.locator('h2#sites-title');
  const m = await h.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return { fs: parseFloat(cs.fontSize), w: r.width, h: r.height, weight: cs.fontWeight };
  });
  const hidden = m.w <= 1 && m.h <= 1;
  expect(hidden || [15, 17, 20, 22, 28, 40, 44, 64].includes(m.fs), JSON.stringify(m)).toBe(true);
  expect(['400', '700', '900']).toContain(m.weight);
});

test('the hub is the family itself: its chrome never says "Game Night" or links the games as the family', async ({ page }) => {
  for (const p of ['/credits/', '/help/']) {
    await page.goto(ORIGIN + p);
    await expect(page.locator('.nk-family-link')).toHaveCount(0);
    expect((await page.locator('header.nk-top').innerText()) + (await page.locator('footer.nk-foot').innerText())).not.toMatch(/Game Night/);
  }
});

test('home: every card shows its preview, description and fact, and Pick one for me moves focus to a card', async ({ page }) => {
  await page.goto(`${ORIGIN}/`);
  await expect(page.locator('.card__desc')).toHaveCount(6);
  await expect(page.locator('.card__fact')).toHaveCount(JSON.parse(fs.readFileSync('data/sites.json', 'utf8')).filter((s) => s.fact).length);
  const first = page.locator('.card__shot img').first();
  await expect.poll(() => first.evaluate((i) => i.complete && i.naturalWidth)).toBe(480);
  for (const img of await page.locator('.card__shot img').all()) {
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((i) => i.complete && i.naturalWidth)).toBe(480);
  }
  const scheme = await page.evaluate(() => (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  expect(await first.evaluate((i) => i.currentSrc)).toContain(`-${scheme}.`);
  // the previews follow the theme button on every press, not only the first
  const other = scheme === 'dark' ? 'light' : 'dark';
  for (const want of [other, scheme, other]) {
    await page.locator('[data-theme-toggle]').first().click();
    await expect.poll(() => first.evaluate((i) => i.currentSrc)).toContain(`-${want}.`);
  }
  await page.locator('#pick').click();
  await expect(page.locator('#pick-out')).toContainText('How about');
  await expect(page.locator('.card.is-pick')).toHaveCount(1);
  expect(await page.evaluate(() => document.activeElement.classList.contains('card'))).toBe(true);
});
