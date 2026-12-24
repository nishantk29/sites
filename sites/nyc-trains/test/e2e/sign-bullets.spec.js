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
