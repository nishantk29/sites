// Bike share docks on the map, saved docks on Your stops, and "Open in…" to hand a trip to a transit app.
import { test, expect } from '@playwright/test';

const SHOTS = process.env.SHOTS_DIR;
const now = () => Math.floor(Date.now() / 1000);
// Made-up docks around Union Square (the real feed is not kept in the repo).
const DOCKS = { v: 7, docks: [['6001.01', 'Test Dock & E 15 St', -73.98905, 40.73505, 30], ['6001.02', 'Sample Dock & E 17 St', -73.98980, 40.73690, 25], ['6001.03', 'Empty Dock & E 13 St', -73.98820, 40.73320, 20]] };
const COUNTS = () => ({ now: now(), ts: now() - 20, v: 7, s: [6, 2, 20, 1, 0, 3, 18, 1, 0, 0, 20, 1] });
// Lines, Bikes and 3D live in the Layers panel: open it, then tap.
const tap = async (page, id) => { const b = page.getByTestId('map-layers'); if ((await b.getAttribute('aria-expanded')) !== 'true') await b.click(); await page.getByTestId(id).click(); };
const ready = (page) => page.waitForFunction(() => document.getElementById('net-map').dataset.ready === '1');

test.beforeEach(async ({ page }) => {
  // These specs predate the 3D front page: start them in 2D unless a test chooses 3D.
  await page.addInitScript(() => { if (localStorage.getItem('nyc-trains:map3d') === null) localStorage.setItem('nyc-trains:map3d', '0'); });
  await page.route('**/api/board**', (r) => r.fulfill({ json: { now: now(), stations: [] } }));
  await page.route('**/api/trains**', (r) => r.fulfill({ json: { now: now(), feeds: {}, trains: [] } }));
  await page.route('**/api/bikes/docks', (r) => r.fulfill({ json: DOCKS }));
  await page.route('**/api/bikes', (r) => r.fulfill({ json: COUNTS() }));
});

async function openDock(page, i) {
  const p = await page.evaluate((i) => { const m = document.getElementById('net-map').map; const d = [[-73.98905, 40.73505], [-73.98980, 40.73690], [-73.98820, 40.73320]][i]; return m.project(d); }, i);
  const box = await page.locator('#net-map canvas.maplibregl-canvas').boundingBox();
  await page.mouse.click(box.x + p.x, box.y + p.y);
}

test('Bikes shows docks with live counts; a dock can be saved to Your stops', async ({ page }, info) => {
  await page.goto('/#map');
  await ready(page);
  await page.evaluate(() => document.getElementById('net-map').map.jumpTo({ center: [-73.9893, 40.7350], zoom: 16 }));
  const face = () => page.getByTestId('map-bikes').evaluate((b) => getComputedStyle(b).backgroundColor);
  const off = await face();
  await tap(page, 'map-bikes');
  await expect(page.getByTestId('map-bikes')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(face, 'the button looks different while Bikes is on').not.toBe(off);
  await expect.poll(() => page.evaluate(() => !!document.getElementById('net-map').map.getLayer('bike-docks'))).toBe(true);
  await page.waitForTimeout(500);
  await openDock(page, 0);
  const sheet = page.getByTestId('dock-detail');
  await expect(sheet).toContainText('Test Dock & E 15 St');
  await expect(sheet.getByTestId('dock-line')).toHaveText('6 bikes, 2 e-bikes, 20 free docks');
  const handoff = sheet.getByTestId('handoff');
  await expect(handoff.getByRole('link', { name: 'Citymapper' })).toHaveAttribute('href', /^https:\/\/citymapper\.com\/directions\?endcoord=40\.73505%2C-73\.98905&endname=Test%20Dock/);
  await expect(handoff.getByRole('link', { name: 'Google Maps' })).toHaveAttribute('href', /travelmode=transit/);
  await expect(handoff.getByRole('link', { name: 'Transit' })).toHaveAttribute('href', /^transit:\/\/directions\?to=/);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${info.project.name}-bikes.png` });
  await sheet.getByRole('button', { name: 'Save dock' }).click();
  await expect(sheet.getByRole('button', { name: 'Remove dock' })).toBeVisible();
  await page.getByRole('tab', { name: 'Your stops' }).click();
  const card = page.getByTestId('dock-card');
  await expect(card).toHaveCount(1);
  await expect(card).toContainText('Test Dock & E 15 St');
  await expect(card).toContainText('6 bikes, 2 e-bikes, 20 free docks');
  await page.reload();
  await expect(page.getByTestId('dock-card')).toHaveCount(1);
  await page.getByRole('button', { name: 'Remove Test Dock & E 15 St' }).click();
  await expect(page.getByTestId('dock-card')).toHaveCount(0);
});

test('from here to there: a chosen start goes into every app link', async ({ page }) => {
  await page.goto('/#map');
  await ready(page);
  await page.evaluate(() => document.getElementById('net-map').map.jumpTo({ center: [-73.9893, 40.7350], zoom: 16 }));
  await tap(page, 'map-bikes');
  await expect.poll(() => page.evaluate(() => !!document.getElementById('net-map').map.getLayer('bike-docks'))).toBe(true);
  await page.waitForTimeout(500);
  await openDock(page, 0);
  const sheet = page.getByTestId('dock-detail');
  await sheet.getByRole('button', { name: 'Start trips here' }).click();
  await expect(sheet).toContainText('Trips start here');
  await page.getByLabel('Find a station on the map').fill('grand central-42');
  await page.locator('[data-find]').first().click();
  const handoff = page.locator('#map-detail').getByTestId('handoff');
  await expect(handoff).toContainText('From Test Dock & E 15 St, open in');
  await expect(handoff.getByRole('link', { name: 'Citymapper' })).toHaveAttribute('href', /startcoord=40\.73505%2C-73\.98905&startname=Test%20Dock%20%26%20E%2015%20St&endcoord=/);
  await expect(handoff.getByRole('link', { name: 'Apple Maps' })).toHaveAttribute('href', /^https:\/\/maps\.apple\.com\/\?saddr=40\.73505%2C-73\.98905&daddr=.*&dirflg=r$/);
  await page.locator('#map-detail').getByRole('button', { name: 'From my location' }).click();
  await expect(handoff).toContainText('Open directions in');
});

test('with Bikes on, Near me opens the nearest dock that has a bike, and search finds docks', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 40.7333, longitude: -73.9882 });
  await page.goto('/#map');
  await ready(page);
  await tap(page, 'map-bikes');
  await page.getByTestId('map-near').click();
  // The closest dock (E 13 St) is empty, so the one with bikes (E 15 St) opens.
  await expect(page.locator('#map-status')).toContainText('Nearest bikes: Test Dock & E 15 St');
  await expect(page.getByTestId('dock-detail')).toContainText('Test Dock & E 15 St');
  await page.getByLabel('Find a station on the map').fill('sample dock');
  await expect(page.locator('[data-find-dock]')).toHaveText(/Sample Dock & E 17 St/);
});

for (const [width, height] of [[320, 640], [390, 844], [768, 1024], [1280, 800], [1920, 1080]]) {
  test(`the dock card sits in the details panel at ${width}: whole, never over the map, ringed on the map`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/#map');
    await ready(page);
    await page.evaluate(() => document.getElementById('net-map').map.jumpTo({ center: [-73.9893, 40.7350], zoom: 16 }));
    if ((await page.getByTestId('map-bikes').getAttribute('aria-pressed')) !== 'true') await tap(page, 'map-bikes');
    await expect.poll(() => page.evaluate(() => document.getElementById('net-map').bikes.info().known)).toBe(true);
    await page.waitForTimeout(400);
    await openDock(page, 0);
    const card = page.getByTestId('dock-detail');
    await expect(card.getByRole('button', { name: 'Close dock details' })).toBeVisible();
    await expect(page.locator('#map-detail').getByTestId('dock-detail')).toHaveCount(1);
    const c = await card.boundingBox(), m = await page.locator('#map-stage').boundingBox();
    const apart = c.x >= m.x + m.width || c.y >= m.y + m.height;
    expect(apart, `card clear of the map at ${width}`).toBe(true);
    // Nothing between the card and the page scrolls or clips it.
    expect(await card.evaluate((e) => { for (let n = e; n && n !== document.body; n = n.parentElement) if (n.scrollHeight > n.clientHeight + 1 && getComputedStyle(n).overflowY !== 'visible') return n.id || n.className; return ''; }), `no inner scrolling at ${width}`).toBe('');
    expect(await page.evaluate(() => document.getElementById('net-map').map.getFilter('bike-sel')[2])).toBe('6001.01');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    // The trains' canvas is drawn under the buttons, never across them.
    expect(await page.evaluate(() => { const z = (q) => Number(getComputedStyle(document.querySelector(q)).zIndex) || 0; return z('.mapzoom') > z('.trains-canvas') && z('.map-live') > z('.trains-canvas'); })).toBe(true);
    if (width >= 1280) { expect(m.width).toBeGreaterThan(width === 1280 ? 780 : 1250); expect(m.height).toBeGreaterThan(height * 0.55); }
    await card.getByRole('button', { name: 'Close dock details' }).click();
    await expect(card).toHaveCount(0);
    await expect(page.getByText('Tap a station on the map')).toBeVisible();
  });
}

for (const width of [1000, 1280, 1680]) {
  test(`on a laptop at ${width} Layers sits on the map and its panel opens whole, clear of the zoom buttons`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/#map');
    await ready(page);
    const inside = (b, m) => b.x >= m.x && b.x + b.width <= m.x + m.width && b.y >= m.y && b.y + b.height <= m.y + m.height;
    const m = await page.locator('#map-stage').boundingBox();
    expect(inside(await page.getByTestId('map-layers').boundingBox(), m)).toBe(true);
    expect(m.height).toBeGreaterThan(500);
    await page.getByTestId('map-layers').click();
    const [panel, zoom] = await Promise.all(['#layers-panel', '#map-view .mapzoom'].map((q) => page.locator(q).boundingBox()));
    expect(inside(panel, m)).toBe(true);
    expect(zoom.y + zoom.height).toBeLessThanOrEqual(panel.y);
    await tap(page, 'map-lines');
    await expect(page.getByTestId('line-pick')).toBeVisible();
    await expect(page.locator('#layers-panel')).toBeHidden();
    const p = await page.getByTestId('line-pick').boundingBox(), after = await page.locator('#map-stage').boundingBox();
    expect(p.y).toBeGreaterThanOrEqual(after.y + after.height);
  });
}

test('on a phone on its side every map button is whole, inside the map', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/#map');
  await ready(page);
  const m = await page.locator('#map-stage').boundingBox(), live = await page.getByTestId('map-live').boundingBox();
  for (const id of ['zoom-in', 'zoom-out', 'zoom-fit']) {
    const b = await page.locator(`#${id}`).boundingBox();
    expect(b.y + b.height, id).toBeLessThanOrEqual(m.y + m.height);
    expect(b.x, id).toBeGreaterThanOrEqual(live.x + live.width);
  }
  await page.getByTestId('map-layers').click();
  const p = await page.locator('#layers-panel').boundingBox();
  expect(p.y).toBeGreaterThanOrEqual(m.y);
  expect(p.y + p.height).toBeLessThanOrEqual(m.y + m.height);
});
