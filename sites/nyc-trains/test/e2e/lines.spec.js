import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { localStorage.clear(); localStorage.setItem('nyc-tab', 'stops'); localStorage.setItem('nyc-trains:map3d', '0'); sessionStorage.setItem('seeded', '1'); } });
});

const rows = (page) => page.locator('.stn .stn-name');

test('the F line lists every station from Jamaica-179 St to Coney Island and adds one', async ({ page }) => {
  await page.goto('/line/F');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('F train');
  await expect(rows(page).first()).toHaveText('Jamaica-179 St');
  await expect(rows(page).last()).toHaveText('Coney Island-Stillwell Av');
  expect(await rows(page).count()).toBeGreaterThan(40);
  await page.getByRole('button', { name: /^Parsons Blvd/ }).click();
  await expect(page.getByRole('status')).toContainText('Added Parsons Blvd');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('nyc-trains:stops')));
  expect(saved).toContain('sub:F03');
  await expect(page.getByRole('button', { name: /^Parsons Blvd/ })).toHaveAttribute('aria-disabled', 'true');
  await page.getByRole('link', { name: 'See your stops' }).click();
  await expect(page.locator('[data-station-id="sub:F03"]')).toBeVisible();
});

test('the 7 line page does not list its own express (7X) as another line at its stations', async ({ page }) => {
  await page.goto('/line/7');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('7 train');
  await expect(rows(page).first()).toBeVisible();
  // the little line badges under a station name are decorative (aria-hidden): none of them may be the 7 or its express
  const badges = await page.locator('.stn-lines .bullet').allTextContents();
  expect(badges.length).toBeGreaterThan(0); // transfers still show
  expect(badges.filter((t) => t.trim() === '7' || t.trim() === '7X')).toEqual([]);
});

for (const [path, heading, section] of [
  ['/line/A', 'A train', /Far Rockaway-Mott Av branch/],
  ['/line/5', '5 train', /Eastchester-Dyre Av branch/],
  ['/line/lirr-babylon', 'Babylon Branch', /From Penn Station/],
  ['/line/path-jsq-33', 'PATH Journal Square - 33rd Street', /^All trains$|^$/],
]) {
  test(`${path} shows its branches in order`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    expect(await rows(page).count()).toBeGreaterThan(5);
    if (path !== '/line/path-jsq-33') await expect(page.getByRole('heading', { level: 2 }).filter({ hasText: section }).first()).toBeVisible();
    else await expect(page.getByRole('button', { name: /^Hoboken/ })).toContainText('Some trains stop here');
  });
}

test('an unknown line is the shared 404 page', async ({ page }) => {
  const res = await page.goto('/line/nope');
  expect(res.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
});

test('keyboard: tab to a station and press Enter to save it', async ({ page }) => {
  await page.goto('/line/L');
  const row = page.getByRole('button', { name: /^Bedford Av/ });
  await row.focus();
  await page.keyboard.press('Enter');
  await expect(row).toHaveAttribute('aria-disabled', 'true');
  await expect(row).toBeFocused();
  expect((await page.evaluate(() => JSON.parse(localStorage.getItem('nyc-trains:stops'))))).toContain('sub:L08');
});

test('a bullet on a card and in the picker opens that line', async ({ page }) => {
  const now = Math.floor(Date.now() / 1000);
  await page.route('**/api/board**', (r) => r.fulfill({ json: { now, stations: [
    { id: 'sub:127', status: 'ok', source: 'live', updated: now, fresh: { ageS: 0, state: 'fresh' }, groups: [{ route: '1', dir: 'N', dirLabel: 'Uptown', headsign: 'Van Cortlandt Park', times: [120] }] },
    { id: 'lirr:237', status: 'unavailable', reason: 'feed', groups: [] },
    { id: 'path:HOB', status: 'unavailable', reason: 'feed', groups: [] },
  ] } }));
  await page.goto('/');
  await page.locator('[data-station-id="sub:127"]').getByRole('link', { name: 'All stations on the 1 train' }).click();
  await expect(page).toHaveURL(/\/line\/1$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('1 train');
  await page.goto('/');
  await page.getByRole('button', { name: 'Add stop' }).first().click();
  await page.getByLabel('Search stations').fill('hoboken');
  await page.getByTestId('picker').getByRole('link', { name: /PATH/ }).first().click();
  await expect(page).toHaveURL(/\/line\/path-/);
});

test('line page: text 15px or more, controls 52px', async ({ page }) => {
  await page.goto('/line/L');
  await expect(rows(page).first()).toBeVisible();
  const small = await page.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 15).map((e) => e.className));
  expect(small).toEqual([]);
  expect((await page.locator('.stn').first().boundingBox()).height).toBeGreaterThanOrEqual(52);
});

test('on a laptop the line name stays beside the stations, and each station is one row', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/line/F');
  await expect(rows(page).first()).toBeVisible();
  const h = await page.getByRole('heading', { level: 1 }).boundingBox(), first = await page.locator('.stn').first().boundingBox(), list = await page.locator('.stns').first().boundingBox();
  expect(h.x + h.width).toBeLessThanOrEqual(first.x);
  expect(list.width).toBeLessThanOrEqual(40 * 16 + 1); // a list that reads, not a strip across the screen
  const rowH = await page.locator('.stn').evaluateAll((els) => Math.max(...els.slice(0, 12).map((e) => e.getBoundingClientRect().height)));
  expect(rowH).toBeLessThanOrEqual(64);
  await page.mouse.wheel(0, 1500);
  await page.waitForTimeout(300);
  expect((await page.getByRole('heading', { level: 1 }).boundingBox()).y).toBeGreaterThanOrEqual(0); // the name scrolls along
});
