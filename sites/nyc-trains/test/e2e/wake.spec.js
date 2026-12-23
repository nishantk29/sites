// A tab coming back to the front refetches at once; a request that never answers ends in the error message.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { localStorage.clear(); localStorage.setItem('nyc-tab', 'stops'); localStorage.setItem('nyc-trains:map3d', '0'); sessionStorage.setItem('seeded', '1'); } });
});

test('returning to the tab refetches immediately; a hung refresh shows the error', async ({ page }) => {
  test.setTimeout(60_000); // the app gives up on a hung request after 10 s; leave generous margin under load
  let calls = 0, hang = false;
  const now = () => Math.floor(Date.now() / 1000);
  await page.route('**/api/board**', async (route) => {
    calls++;
    if (hang) return; // never answers
    await route.fulfill({ json: { now: now(), stations: [{ id: 'sub:127', status: 'ok', source: 'live', updated: now(), fresh: { ageS: 0, state: 'fresh' }, groups: [{ route: '1', dir: 'N', dirLabel: 'Uptown', headsign: 'Van Cortlandt Park', times: [120] }] }] } });
  });
  await page.goto('/');
  await expect(page.getByTestId('arrival').first()).toBeVisible();
  await page.waitForTimeout(1100);
  const before = calls;
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect.poll(() => calls).toBeGreaterThan(before);
  hang = true;
  await page.waitForTimeout(1100);
  await page.evaluate(() => window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true })));
  await expect(page.getByText('Couldn’t update arrivals, so these times may be out of date.')).toBeVisible({ timeout: 30_000 });
});
