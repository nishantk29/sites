// Directions on the Map tab: type two addresses, get the entrance to use, the live train and the exit. GeoSearch and the live board
// are answered here, so the test needs no network.
import { test, expect } from '@playwright/test';

const PLACES = { 'a place by 1 av': [-73.9816, 40.7309], 'a place by union sq': [-73.9899, 40.7347] };

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { localStorage.clear(); localStorage.setItem('nyc-tab', 'map'); localStorage.setItem('nyc-trains:map3d', '0'); localStorage.setItem('nyc-trains:stops', '[]'); });
  await page.route('**/api/trains**', (r) => r.fulfill({ json: { now: Math.floor(Date.now() / 1000), feeds: {}, trains: [] } }));
  await page.route('**/api/board**', (r) => {
    const ids = new URL(r.request().url()).searchParams.get('ids').split(',');
    r.fulfill({ json: { now: Math.floor(Date.now() / 1000), stations: ids.map((id) => ({ id, status: 'ok', groups: [{ route: 'L', dir: 'N', dirLabel: 'To Manhattan', headsign: '8 Av', times: [420, 900, 1500] }] })) } });
  });
  await page.route('https://geosearch.planninglabs.nyc/**', (r) => {
    const text = new URL(r.request().url()).searchParams.get('text').toLowerCase();
    const c = PLACES[text];
    r.fulfill({ json: { features: c ? [{ properties: { label: `${text.toUpperCase()}, New York, NY, USA` }, geometry: { type: 'Point', coordinates: c } }] : [] } });
  });
});

test('directions name the entrance, the live train and the exit, and draw the trip', async ({ page }) => {
  await page.goto('/#map');
  await page.waitForFunction(() => document.getElementById('net-map').dataset.ready === '1');
  await expect(page.locator('#dir-form')).toBeHidden();
  await page.getByTestId('dir-toggle').click();
  await page.locator('#dir-from').fill('a place by 1 Av');
  await page.locator('#dir-to').fill('a place by Union Sq');
  await page.locator('#dir-go').click();
  const out = page.locator('.dir-out');
  await expect(out).toContainText('A Place By Union Sq'); // GeoSearch sent capitals; shown as a person writes them
  await expect(out.locator('.dir-steps').first()).toContainText('Walk');
  await expect(out.locator('.dir-steps').first()).toContainText('toward 8 Av, due in 7 min');
  await expect(out.locator('.dir-steps').first()).toContainText('Ride to 14 St-Union Sq');
  await expect(out.locator('.dir-steps').first()).toContainText('Leave by the');
  const drawn = await page.evaluate(() => document.getElementById('net-map').map.getSource('dir')._data?.features?.length ?? document.getElementById('net-map').map.querySourceFeatures('dir').length);
  expect(drawn).toBeGreaterThan(0);
});

test('an address GeoSearch does not know says so and leaves the page alone', async ({ page }) => {
  await page.goto('/#map');
  await page.waitForFunction(() => document.getElementById('net-map').dataset.ready === '1');
  await page.getByTestId('dir-toggle').click();
  await page.locator('#dir-from').fill('a place by 1 Av');
  await page.locator('#dir-to').fill('nowhere at all');
  await page.locator('#dir-go').click();
  await expect(page.locator('#dir-status')).toContainText('couldn’t find “nowhere at all”');
});

test('a typed address is the only thing sent to GeoSearch; the page sends no coordinates anywhere else', async ({ page }) => {
  const outside = [];
  page.on('request', (rq) => { const u = new URL(rq.url()); if (u.hostname !== 'localhost' && u.hostname !== '127.0.0.1') outside.push(rq.url()); });
  await page.goto('/#map');
  await page.waitForFunction(() => document.getElementById('net-map').dataset.ready === '1');
  await page.getByTestId('dir-toggle').click();
  await page.locator('#dir-from').fill('a place by 1 Av');
  await page.locator('#dir-to').fill('a place by Union Sq');
  await page.locator('#dir-go').click();
  await expect(page.locator('.dir-out')).toBeVisible();
  const geo = outside.filter((u) => u.includes('geosearch.planninglabs.nyc'));
  expect(geo.length).toBe(2);
  for (const u of geo) expect(new URL(u).searchParams.get('text')).toMatch(/^a place by/i);
  expect(outside.filter((u) => !u.includes('geosearch.planninglabs.nyc') && !u.includes('tiles.openfreemap.org'))).toEqual([]);
});

test('from outside New York, directions start at Times Square and say so', async ({ page }) => {
  await page.addInitScript(() => { navigator.geolocation.getCurrentPosition = (ok) => ok({ coords: { latitude: 25.2, longitude: 55.27 } }); });
  await page.goto('/#map');
  await page.waitForFunction(() => document.getElementById('net-map').dataset.ready === '1');
  await page.getByTestId('dir-toggle').click();
  await page.locator('#dir-to').fill('a place by Union Sq');
  await page.locator('#dir-go').click();
  await expect(page.locator('.dir-out')).toContainText('You’re outside New York, so this starts at Times Square.');
  await expect(page.locator('.dir-out')).toContainText('A Place By Union Sq');
});
