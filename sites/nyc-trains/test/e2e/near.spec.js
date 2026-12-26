import { test, expect } from '@playwright/test';

const BROOKLYN = { latitude: 40.6906, longitude: -73.9818 }; // outside DeKalb Av (B D N Q R W)

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { localStorage.clear(); localStorage.setItem('nyc-tab', 'stops'); localStorage.setItem('nyc-trains:map3d', '0'); sessionStorage.setItem('seeded', '1'); } });
});

const openPicker = async (page) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add stop' }).first().click();
  return page.getByTestId('picker');
};

test.describe('with location allowed', () => {
  test.use({ geolocation: BROOKLYN, permissions: [] });

  test('nothing asks for location until the button is pressed', async ({ page, context }) => {
    let asked = 0;
    await page.addInitScript(() => {
      const g = navigator.geolocation, orig = g.getCurrentPosition.bind(g);
      window.__geo = 0;
      g.getCurrentPosition = (...a) => { window.__geo++; return orig(...a); };
    });
    const picker = await openPicker(page);
    await expect(picker.getByTestId('locate')).toBeVisible();
    asked = await page.evaluate(() => window.__geo);
    expect(asked).toBe(0);
    await context.grantPermissions(['geolocation']);
    await picker.getByTestId('locate').click();
    await expect(picker.locator('svg.map')).toBeVisible();
    expect(await page.evaluate(() => window.__geo)).toBe(1);
  });

  test('shows the closest stations on a map and the same list under it; one tap adds', async ({ page, context }) => {
    const urls = [];
    page.on('request', (r) => urls.push(r.url() + (r.postData() || '')));
    await context.grantPermissions(['geolocation']);
    const picker = await openPicker(page);
    await picker.getByTestId('locate').click();
    const rows = picker.locator('.near-row');
    await expect(rows.first()).toBeVisible();
    await expect(rows.first()).toContainText('DeKalb Av');
    // The closest station is labelled in words, not by its colour; the key sits under the map.
    await expect(rows.first().locator('.pick-nearest')).toHaveText('Nearest');
    await expect(rows.nth(1).locator('.pick-nearest')).toHaveCount(0);
    for (const word of ['Subway', 'LIRR', 'PATH']) await expect(picker.locator('svg.map + .picker-legend')).toContainText(word);
    // The bullets share the station's line when they fit: they start in the top half of the row.
    const rowBox = await rows.first().locator('button.near').boundingBox(), bulletBox = await rows.first().locator('.pick-lines').boundingBox();
    expect(bulletBox.y).toBeLessThan(rowBox.y + rowBox.height / 2);
    await expect(rows.first()).toContainText(/\d+ ft/);
    await expect(picker.locator('svg.map .mk')).toHaveCount(await rows.count());
    await expect(picker.locator('svg.map')).toHaveAttribute('aria-label', /Map of \d+ stations near you\. The list below/);
    // The map has the line drawings and a scale.
    expect(await picker.locator('svg.map .tracks path').count()).toBeGreaterThan(3);
    // The plain station list is out of the way while the map is up, and the search still works.
    await expect(picker.locator('#results')).toBeHidden();
    // Tapping a marker picks its row; the row's button adds the stop.
    await picker.locator('svg.map .mk').nth(1).click();
    await expect(rows.nth(1).locator('button.near')).toBeFocused();
    await rows.first().locator('button.near').click();
    await expect(picker).toBeHidden();
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('nyc-trains:stops')));
    expect(saved.length).toBe(4);
    // Location never leaves the device: no request carried the coordinates.
    expect(urls.filter((u) => /40\.69|73\.98/.test(u))).toEqual([]);
    expect(urls.filter((u) => !u.startsWith('http://localhost') && !u.startsWith('data:'))).toEqual([]);
    expect(await page.evaluate(() => JSON.stringify(localStorage) + document.cookie)).not.toMatch(/40\.69/);
  });

  test('keyboard only: the button, then the list', async ({ page, context }) => {
    await context.grantPermissions(['geolocation']);
    const picker = await openPicker(page);
    await picker.getByTestId('locate').focus();
    await page.keyboard.press('Enter');
    const first = picker.locator('.near-row button.near').first();
    await expect(first).toBeVisible();
    await first.focus();
    await page.keyboard.press('Enter');
    await expect(picker).toBeHidden();
    await expect(page.locator('[data-testid="card"]')).toHaveCount(4);
  });

  test('typing a search leaves the map; clearing it brings the map back', async ({ page, context }) => {
    await context.grantPermissions(['geolocation']);
    const picker = await openPicker(page);
    await picker.getByTestId('locate').click();
    await expect(picker.locator('svg.map')).toBeVisible();
    await picker.getByLabel('Search stations').fill('hoboken');
    await expect(picker.locator('svg.map')).toBeHidden();
    await expect(picker.locator('#results')).toContainText('Hoboken');
    await picker.getByLabel('Search stations').fill('');
    await expect(picker.locator('svg.map')).toBeVisible();
  });

  test('same-named stations are told apart on the map: the two DeKalb Avs sit at their own places', async ({ page }) => {
    const picker = await openPicker(page);
    await picker.getByLabel('Search stations').fill('dekalb');
    await picker.getByRole('button', { name: 'Show these on a map' }).click();
    const rows = picker.locator('.near-row');
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0)).toContainText(/Subway, (L train|B, Q and R trains)/);
    await expect(rows.nth(1)).toContainText(/Subway, (L train|B, Q and R trains)/);
    await expect(picker.locator('svg.map .mk')).toHaveCount(2);
    const pos = await picker.locator('svg.map .mk').evaluateAll((els) => els.map((e) => e.getAttribute('transform')));
    expect(new Set(pos).size).toBe(2);
  });
});

test('permission denied: a clear message and search works as before', async ({ page, context }) => {
  await context.clearPermissions();
  await page.addInitScript(() => { navigator.geolocation.getCurrentPosition = (ok, err) => err({ code: 1, message: 'denied' }); });
  const picker = await openPicker(page);
  await picker.getByTestId('locate').click();
  await expect(picker.getByRole('status')).toContainText('Location is off for this site');
  await expect(picker.locator('#nearby-list .pick-name').first()).toHaveText('Times Sq-42 St');
  await expect(picker.locator('.near-d, .pick-nearest')).toHaveCount(0);
  await picker.getByLabel('Search stations').fill('grand central');
  await picker.getByRole('button', { name: /Grand Central-42 St/ }).first().click();
  await expect(page.locator('[data-station-id="sub:631"]')).toBeVisible();
});

test('location unavailable, or nowhere near a station: the stations around Times Square, and a line saying so', async ({ page, context }) => {
  await page.addInitScript(() => { navigator.geolocation.getCurrentPosition = (ok, err) => err({ code: 2, message: 'unavailable' }); });
  const picker = await openPicker(page);
  await picker.getByTestId('locate').click();
  await expect(picker.getByRole('status')).toContainText('couldn’t find your location');
  const ocean = await context.newPage();
  await ocean.addInitScript(() => { navigator.geolocation.getCurrentPosition = (ok) => ok({ coords: { latitude: 39, longitude: -68 } }); });
  const p2 = await openPicker(ocean);
  await p2.getByTestId('locate').click();
  await expect(p2.getByRole('status')).toHaveText('You’re outside New York, so these are the stations around Times Square.');
  await expect(p2.locator('#nearby-list .pick-name').first()).toHaveText('Times Sq-42 St');
  await expect(p2.locator('.near-d, .pick-nearest')).toHaveCount(0);
});

test('map text is 15px or more and controls are 52px', async ({ page }) => {
  await page.addInitScript((g) => { navigator.geolocation.getCurrentPosition = (ok) => ok({ coords: g }); }, BROOKLYN);
  const picker = await openPicker(page);
  expect((await picker.getByTestId('locate').boundingBox()).height).toBeGreaterThanOrEqual(51.9);
  await picker.getByTestId('locate').click();
  await expect(picker.locator('svg.map .mk').first()).toBeVisible();
  const sizes = await page.evaluate(() => {
    const svg = document.querySelector('svg.map');
    const scale = svg.getBoundingClientRect().width / 320;
    return [...svg.querySelectorAll('text')].map((t) => parseFloat(getComputedStyle(t).fontSize) * scale);
  });
  for (const s of sizes) expect(s).toBeGreaterThanOrEqual(14.5);
  const hit = await picker.locator('svg.map .mk .hit').first().boundingBox();
  expect(hit.width).toBeGreaterThanOrEqual(51.9);
});
