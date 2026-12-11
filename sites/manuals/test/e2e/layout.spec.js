// Computed-style and bounding-box checks on the live pages: run `npm run dev` (port 8788), then `npm run e2e`.
import { test, expect } from '@playwright/test';

const PAGES = ['/', '/brands', '/b/pioneer-dj', '/b/apple', '/m/apple/airpods-pro-3', '/search?q=pioneer', '/search?q=zzqxkvj', '/help', '/nope'];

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
    for (const e of document.querySelectorAll('main input, main .nk-btn, main summary, main .jump a, main .support a, main .doc__maker, main .crumbs a')) {
      if (!vis(e)) continue;
      const r = e.getBoundingClientRect();
      if (r.height < 51.5 || (e.matches('.nk-btn, input, summary') && r.width < 51.5)) short.push(`${e.tagName}.${e.className} ${Math.round(r.width)}x${Math.round(r.height)}`);
    }
    return { weights: [...weights], small, short, overflow: document.documentElement.scrollWidth - innerWidth };
  });
}

for (const path of PAGES) {
  test(`${path}: weights 400/700/900, no text under 15px, controls 52px, no overflow`, async ({ page }) => {
    await page.goto(path);
    const a = await audit(page);
    for (const w of a.weights) expect(['400', '700', '900'], `weight ${w}`).toContain(w);
    expect(a.small).toEqual([]);
    expect(a.short).toEqual([]);
    expect(a.overflow).toBeLessThanOrEqual(0);
  });
}

test('home and brands: brands are grouped by letter, collapsed, with a jump row', async ({ page }) => {
  for (const path of ['/', '/brands']) {
    await page.goto(path);
    const groups = page.locator('details.letter');
    expect(await groups.count()).toBeGreaterThan(5);
    expect(await page.locator('details.letter[open]').count()).toBe(0);
    const jump = page.locator('.jump a');
    expect(await jump.count()).toBe(await groups.count());
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    expect(h, `${path} page height`).toBeLessThan(2600); // was ~3,500px of one column at 390
    // Every brand is still reachable: opening a group shows its links.
    const first = groups.first();
    await first.locator('summary').click();
    await expect(first.locator('.brandlist a').first()).toBeVisible();
    const letter = (await first.locator('.letter__mark').textContent()).trim();
    for (const a of await first.locator('.brandlist a').all()) expect((await a.textContent()).trim().toUpperCase().startsWith(letter)).toBe(true);
    const link = await first.locator('.brandlist a').first().boundingBox();
    expect(link.height).toBeGreaterThanOrEqual(52);
  }
});

test('the jump row goes to the letter group', async ({ page }) => {
  await page.goto('/brands');
  const target = page.locator('.jump a').nth(4);
  const id = (await target.getAttribute('href')).slice(1);
  await target.click();
  await expect(page).toHaveURL(new RegExp(`#${id}$`));
  const top = await page.locator(`#${id}`).evaluate((el) => el.closest('details').getBoundingClientRect().top);
  expect(top).toBeLessThan(await page.evaluate(() => innerHeight));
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

test('brand page: one search field and no second Find manual button', async ({ page }) => {
  await page.goto('/b/pioneer-dj');
  await expect(page.locator('main input[type="search"]')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Find manual' })).toHaveCount(0);
  await page.locator('main input[type="search"]').fill('flx4');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/search\?q=flx4/);
});

test('home keeps its search field and Find manual button', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Find manual' })).toHaveCount(1);
});
