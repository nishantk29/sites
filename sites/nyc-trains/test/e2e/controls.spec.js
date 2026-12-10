import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { localStorage.clear(); sessionStorage.setItem('seeded', '1'); } });
});

const sizes = (page, sel) => page.locator(sel).evaluateAll((els) => els.filter((e) => e.offsetParent !== null).map((e) => {
  const r = e.getBoundingClientRect();
  return { w: Math.round(r.width), h: Math.round(r.height), t: (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 30) };
}));

test('remove and picker-close buttons are 52px, the title stays on one line, no overflow', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-testid="card"]').first()).toBeVisible();
  for (const b of await sizes(page, '[data-remove]')) { expect(b.w, b.t).toBeGreaterThanOrEqual(52); expect(b.h, b.t).toBeGreaterThanOrEqual(52); }
  const title = await page.locator('.title').evaluate((el) => {
    const lh = parseFloat(getComputedStyle(el).lineHeight);
    return { lines: Math.round(el.getBoundingClientRect().height / lh), btnTop: document.getElementById('add-btn').getBoundingClientRect().top, titleBottom: el.getBoundingClientRect().bottom };
  });
  expect(title.lines).toBe(1);
  await page.getByRole('button', { name: 'Add stop' }).first().click();
  const close = await sizes(page, '#picker-close');
  expect(close[0].w).toBeGreaterThanOrEqual(52); expect(close[0].h).toBeGreaterThanOrEqual(52);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('picker: Saved is a tag inside its row, one focus ring, compact LIRR pills, text >= 15px', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-testid="card"]').first()).toBeVisible();
  await page.getByRole('button', { name: 'Add stop' }).first().click();
  const picker = page.getByTestId('picker');
  const input = picker.getByLabel('Search stations');
  await input.fill('times sq');
  await expect(picker.locator('.pick-state').first()).toBeVisible();
  const saved = await picker.locator('.pick-state').first().evaluate((el) => {
    const r = el.getBoundingClientRect(), row = el.closest('.pick').getBoundingClientRect(), cs = getComputedStyle(el);
    return { inside: r.left >= row.left && r.right <= row.right && r.top >= row.top && r.bottom <= row.bottom, border: cs.borderTopWidth, nearTop: r.top - row.top < 20, fs: parseFloat(cs.fontSize) };
  });
  expect(saved.inside).toBe(true); expect(saved.border).toBe('2px'); expect(saved.nearTop).toBe(true); expect(saved.fs).toBeGreaterThanOrEqual(15);

  await input.focus();
  await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab');
  const ring = await input.evaluate((el) => { const cs = getComputedStyle(el); return { ow: cs.outlineWidth, off: cs.outlineOffset, bw: cs.borderTopWidth }; });
  expect(ring.ow).toBe('3px'); expect(ring.off).toBe('-3px'); expect(ring.bw).toBe('3px'); // outline sits on the border: one ring

  await input.fill('grand central');
  const lirr = picker.locator('.pick-row', { hasText: 'Grand Central' }).filter({ hasText: 'LIRR' }).first();
  const pills = await page.getByTestId('picker').locator('.pick-row', { hasText: 'Grand Central' }).filter({ hasText: 'LIRR' }).first().locator('.bullet.pill').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { h: r.height, fs: parseFloat(getComputedStyle(e).fontSize) }; }));
  expect(pills.length).toBeGreaterThan(3);
  for (const p of pills) { expect(p.h).toBeLessThanOrEqual(24); expect(p.fs).toBeGreaterThanOrEqual(15); }
  expect((await lirr.locator('.pick-lines').boundingBox()).height).toBeLessThan(160); // small wrapped tags, not one tall row each
});

test('picker: a search with no match says what was typed', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add stop' }).first().click();
  const picker = page.getByTestId('picker');
  await picker.getByLabel('Search stations').fill('zzqxkvj');
  const none = picker.locator('.none');
  await expect(none).toBeVisible();
  await expect(none).toContainText('No stations match "zzqxkvj"');
  expect(await none.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(15);
});

test('404: the site links are ink links with an underline, not default blue', async ({ page }) => {
  await page.goto('/no-such-page');
  const links = page.locator('.nk-notfound__list a');
  await expect(links).toHaveCount(5);
  const ink = await page.evaluate(() => getComputedStyle(document.body).color);
  for (const l of await links.all()) {
    const cs = await l.evaluate((el) => { const c = getComputedStyle(el); return { color: c.color, deco: c.textDecorationLine, fw: c.fontWeight }; });
    expect(cs.color).toBe(ink); expect(cs.deco).toBe('underline'); expect(['400', '700', '900']).toContain(cs.fw);
  }
  const btn = await page.locator('.nk-notfound__actions .nk-btn').evaluate((el) => getComputedStyle(el).textDecorationLine);
  expect(btn).toBe('none');
});

test('stop card shadow stays visible in dark (light ink, 5px offset)', async ({ page }, info) => {
  await page.goto('/');
  const card = page.locator('[data-testid="card"]').first();
  await expect(card).toBeVisible();
  const shadow = () => page.locator('[data-testid="card"]').first().evaluate((el) => getComputedStyle(el).boxShadow);
  await expect.poll(shadow).toMatch(/5px 5px/); // cards re-render as arrivals load, so poll
  if (info.project.name.endsWith('dark')) expect(await shadow()).not.toMatch(/rgb\(0, 0, 0\)/);
});
