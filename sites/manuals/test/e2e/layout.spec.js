// Computed-style and bounding-box checks on the live pages: run `npm run dev` (port 8788), then `npm run e2e`.
import { test, expect } from '@playwright/test';

const PAGES = ['/', '/brands', '/b/pioneer-dj', '/b/apple', '/m/apple/airpods-pro-3', '/m/pioneer-dj/ddj-flx4', '/search?q=pioneer', '/search?q=zzqxkvj', '/settings', '/help', '/nope'];

async function audit(page) {
  return page.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden'; };
    const weights = new Set(), small = [], short = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent.trim()) continue;
      const e = n.parentElement; if (!e || !vis(e) || e.closest('details:not([open]) > :not(summary)')) continue;
      const cs = getComputedStyle(e);
      weights.add(cs.fontWeight);
      if (parseFloat(cs.fontSize) < 15) small.push(`${e.tagName}.${e.className} ${cs.fontSize} "${n.textContent.trim().slice(0, 20)}"`);
    }
    // Controls and rows are 52px; plain links in lists and the crumb are 44px (a radio counts through its 52px label).
    for (const e of document.querySelectorAll('main input:not([type=radio]), main .nk-btn, main .row, main .choice, main .support a, main .doc__maker')) {
      if (!vis(e)) continue;
      const r = e.getBoundingClientRect();
      if (r.height < 51.5 || (e.matches('.nk-btn, input') && r.width < 51.5)) short.push(`${e.tagName}.${e.className} ${Math.round(r.width)}x${Math.round(r.height)}`);
    }
    for (const e of document.querySelectorAll('main .brands a, main .crumbs a, main .links a, .nk-foot a')) {
      if (!vis(e)) continue;
      const r = e.getBoundingClientRect();
      if (r.height < 43.5) short.push(`${e.tagName}.${e.className} ${Math.round(r.width)}x${Math.round(r.height)}`);
    }
    const fonts = new Set([...document.querySelectorAll('body, h1, .nk-btn, .nk-foot__made, input')].map((e) => getComputedStyle(e).fontFamily));
    return { weights: [...weights], small, short, fonts: [...fonts], webfonts: performance.getEntriesByType('resource').filter((r) => /\.woff2?($|\?)/.test(r.name)).length, overflow: document.documentElement.scrollWidth - innerWidth };
  });
}

for (const path of PAGES) {
  test(`${path}: weights 400/700/900, no text under 15px, 52px controls, 44px links, system fonts, no overflow`, async ({ page }) => {
    await page.goto(path);
    const a = await audit(page);
    for (const w of a.weights) expect(['400', '700', '900'], `weight ${w}`).toContain(w);
    expect(a.small).toEqual([]);
    expect(a.short).toEqual([]);
    expect(a.overflow).toBeLessThanOrEqual(0);
    for (const f of a.fonts) expect(f, 'no web font').not.toMatch(/Geist|Instrument/);
    expect(a.webfonts, 'font files fetched').toBe(0);
  });
}

test('home and brands: every brand in one plain list, nothing to open, in columns that read down', async ({ page }) => {
  for (const path of ['/', '/brands']) {
    await page.goto(path);
    await expect(page.locator('details')).toHaveCount(0);
    const links = page.locator('.brands a');
    const n = await links.count();
    expect(n).toBeGreaterThan(40);
    for (const a of await links.all()) await expect(a).toBeVisible();
    const names = await page.locator('.brands__name').allTextContents();
    expect(names).toEqual([...names].sort((x, y) => x.localeCompare(y)));
    const cols = new Set(await links.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().left))));
    const w = page.viewportSize().width;
    expect(cols.size, `${path} columns at ${w}`).toBe(w >= 1024 ? 4 : w >= 640 ? 3 : 2);
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    expect(h, `${path} page height`).toBeLessThan(2000); // the letter grid and accordions ran to about 2,300px on a phone
  }
});

test('a result row is one link, as wide as the list', async ({ page }) => {
  await page.goto('/search?q=pioneer');
  const row = page.locator('.rows .row').first();
  const [r, list] = [await row.boundingBox(), await page.locator('.rows').boundingBox()];
  expect(r.width).toBeGreaterThanOrEqual(list.width - 1);
  await expect(row.locator('a, button')).toHaveCount(0);
  await page.locator('.rows .row', { hasText: 'DDJ-FLX4' }).click();
  await expect(page).toHaveURL(/\/m\/pioneer-dj\/ddj-flx4$/);
  await expect(page.getByRole('link', { name: 'Download PDF' }).first()).toBeVisible();
});

test('typing a model in full goes straight to its page', async ({ page }) => {
  await page.goto('/');
  await page.locator('main input[type="search"]').fill('ddj flx4');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/m\/pioneer-dj\/ddj-flx4$/);
});

test('Settings: Dark, Light and Automatic each take effect and stick; there is no theme button in the header', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-theme-toggle]')).toHaveCount(0);
  await page.locator('.nk-foot').getByRole('link', { name: 'Settings' }).click();
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await page.waitForLoadState('load');
  const ground = () => page.evaluate(() => { for (const el of [document.body, document.documentElement]) { const c = getComputedStyle(el).backgroundColor; if (c !== 'rgba(0, 0, 0, 0)') return c; } return ''; });
  const save = async (label) => { await page.getByLabel(label, { exact: false }).first().check(); await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Save' }).click()]); await expect(page.getByRole('status')).toHaveText('Saved.'); };
  const system = await ground();
  await save('Dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(await ground()).toBe('rgb(18, 19, 21)');
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.goto('/settings');
  await expect(page.getByLabel('Dark')).toBeChecked();
  await save('Light');
  expect(await ground()).toBe('rgb(251, 251, 250)');
  await save('Automatic');
  expect(await page.locator('html').getAttribute('data-theme')).toBeNull();
  expect(await ground()).toBe(system);
});

test('model page: support link names the product, the arrow stays on the text line', async ({ page }) => {
  await page.goto('/m/apple/airpods-pro-3');
  const link = page.locator('.support a');
  await expect(link).toHaveText(/^Apple support page for AirPods Pro 3$/);
  await expect(page.locator('main')).not.toContainText('for this earbuds');
  const { text, icon } = await link.evaluate((a) => {
    const t = a.querySelector('span').getBoundingClientRect(), i = a.querySelector('svg').getBoundingClientRect();
    return { text: { top: t.top, bottom: t.bottom }, icon: { top: i.top, bottom: i.bottom } };
  });
  expect(icon.top).toBeGreaterThanOrEqual(text.top - 2);
  expect(icon.bottom).toBeLessThanOrEqual(text.bottom + 2);
});

test('home has the one search field and its Search button', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('main input[type="search"]')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Search' })).toHaveCount(1);
  // the example text fits the box, down to a 320px phone
  await page.setViewportSize({ width: 320, height: 640 });
  const fits = await page.locator('main input[type="search"]').evaluate((el) => { el.value = el.placeholder; return el.scrollWidth <= el.clientWidth; });
  expect(fits).toBe(true);
});
