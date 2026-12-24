import { test, expect } from '@playwright/test';

// Times Sq has ten lines. On a station's sign they stay on one row, so they must fit the sign at every width instead of running off its edge.
const now = () => Math.floor(Date.now() / 1000);
const board = (ids) => ({ now: now(), stations: ids.map((id) => ({ id, status: 'ok', source: 'live', updated: now(), fresh: { ageS: 1, state: 'fresh', label: 'Updated 1s ago' }, groups: [] })) });

for (const [name, size] of [['iPad', { width: 820, height: 1106 }], ['small phone', { width: 360, height: 700 }], ['phone', { width: 390, height: 844 }], ['laptop', { width: 1280, height: 800 }]]) {
  test(`every line bullet on the Times Sq sign fits inside it (${name})`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.addInitScript(() => { localStorage.clear(); localStorage.setItem('nyc-tab', 'map'); localStorage.setItem('nyc-trains:stops', JSON.stringify(['sub:127'])); localStorage.setItem('nyc-trains:map3d', '0'); });
    await page.route('**/api/board**', (route) => route.fulfill({ json: board(new URL(route.request().url()).searchParams.get('ids').split(',')) }));
    await page.goto('/');
    const lines = page.locator('.card-head .sign-lines:visible').first();
    await expect(lines.locator('.bullet')).toHaveCount(10);
    const fit = await lines.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const out = [...el.querySelectorAll('.bullet')].map((b) => b.getBoundingClientRect()).filter((r) => r.right > box.right + 0.5 || r.left < box.left - 0.5);
      return { clipped: out.length, scrolls: el.scrollWidth > el.clientWidth + 1 };
    });
    expect(fit).toEqual({ clipped: 0, scrolls: false });
  });
}

// LIRR and PATH stops have no line bullets. As the first stop its name is on the tile wall, so its card head holds only the bin; that must sit on the Live row, not leave an empty band.
for (const id of ['lirr:1', 'path:14S']) {
  test(`a first stop with no line bullets has no empty band above Live (${id})`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.addInitScript((i) => { localStorage.clear(); localStorage.setItem('nyc-tab', 'stops'); localStorage.setItem('nyc-trains:stops', JSON.stringify([i])); }, id);
    await page.route('**/api/board**', (route) => route.fulfill({ json: board(new URL(route.request().url()).searchParams.get('ids').split(',')) }));
    await page.goto('/');
    await page.waitForSelector('body.on-wall .hero.has-wall', { state: 'attached' });
    const card = page.locator('.card.is-first');
    await expect(card.locator('[data-testid=source]')).toBeVisible();
    const m = await card.evaluate((c) => {
      const head = c.querySelector('.card-head').getBoundingClientRect(), live = c.querySelector('[data-testid=source]').getBoundingClientRect(), bin = c.querySelector('.remove').getBoundingClientRect();
      return { head: head.height, gap: live.top - head.bottom, binMid: (bin.top + bin.bottom) / 2, liveMid: (live.top + live.bottom) / 2 };
    });
    expect(m.head).toBeLessThan(8);                       // the head is no taller than a rule
    expect(Math.abs(m.binMid - m.liveMid)).toBeLessThan(10); // the bin sits level with Live
  });
}
