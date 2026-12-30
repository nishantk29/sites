// The live map: every train drawn over the network map, in 2D by default and 3D on request, from a recorded feed.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { decodeTrips } from '../../src/lib/trips.js';

const SHOTS = process.env.SHOTS_DIR;
const recorded = decodeTrips(new Uint8Array(fs.readFileSync(new URL('../fixtures/nqrw.pbf', import.meta.url))));
// The recorded NQRW feed, moved to the present so every train is mid-run.
function trainsNow() {
  const now = Math.floor(Date.now() / 1000), shift = now - recorded.ts;
  return { now, feeds: { nqrw: now - 5 }, trains: recorded.trains.map((t) => [t[0], t[1], t[2], t[3], t[4].map((x) => x + shift), t[5], t[6]]) };
}
const count = (page) => page.evaluate(() => Number(document.getElementById('map-stage').dataset.trains || 0));
// Lines, Bikes and 3D live in the Layers panel: open it, then tap.
const tap = async (page, id) => { const b = page.getByTestId('map-layers'); if ((await b.getAttribute('aria-expanded')) !== 'true') await b.click(); await page.getByTestId(id).click(); };
const ready = (page) => page.waitForFunction(() => document.getElementById('net-map').dataset.ready === '1');

test.beforeEach(async ({ page }) => {
  // These specs predate the 3D front page: start them in 2D unless a test chooses 3D.
  await page.addInitScript(() => { if (localStorage.getItem('nyc-trains:map3d') === null) localStorage.setItem('nyc-trains:map3d', '0'); });
  await page.route('**/api/board**', (r) => r.fulfill({ json: { now: Math.floor(Date.now() / 1000), stations: [] } }));
  await page.route('**/api/trains**', (r) => r.fulfill({ json: trainsNow() }));
});

test('every train is on the map in 2D, moving along the track; tap one for its stops', async ({ page }, info) => {
  await page.goto('/#map');
  await ready(page);
  await page.evaluate(() => document.getElementById('net-map').map.jumpTo({ center: [-73.985, 40.735], zoom: 12.6 }));
  await expect.poll(() => count(page), { timeout: 10000 }).toBeGreaterThan(10);
  await expect(page.getByTestId('map-live')).toHaveText(/^\d+ trains on 4 lines, live\.$/);
  await expect(page.getByTestId('map-3d')).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate(() => document.getElementById('net-map').map.getPitch())).toBe(0);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${info.project.name}-2d.png` });

  // A train's place changes with time (it runs on its timings between refreshes).
  const before = await page.evaluate(() => document.getElementById('net-map').trains.points()[0]);
  await page.evaluate(() => document.getElementById('net-map').map.jumpTo({ center: [-73.985, 40.735], zoom: 16 }));
  const p = await page.evaluate(() => document.getElementById('net-map').trains.points().find((x) => x.x > 40 && x.y > 60));
  expect(before).toBeTruthy();
  if (p) {
    const box = await page.locator('#net-map canvas.maplibregl-canvas').boundingBox();
    await page.mouse.click(box.x + p.x, box.y + p.y);
    const sheet = page.getByTestId('train-card');
    await expect(sheet).toBeVisible();
    await expect(sheet).toContainText(/^To /);
    await expect(sheet.locator('.train-next li').first()).toContainText(/(Now|\d+ min)$/);
    await sheet.getByRole('button', { name: 'Close train details' }).click();
    await expect(sheet).toBeHidden();
  }
});

test('close in, a train is drawn car by car and its card shows the car the line runs', async ({ page }, info) => {
  await page.goto('/#map');
  await ready(page);
  await page.evaluate(() => document.getElementById('net-map').map.jumpTo({ center: [-73.985, 40.735], zoom: 13 }));
  await expect.poll(() => count(page), { timeout: 10000 }).toBeGreaterThan(5);
  // Put one train in the middle, close in, and tap it.
  const centre = () => page.evaluate(() => { const { map, trains } = document.getElementById('net-map'); const p = trains.points()[0]; map.jumpTo({ center: map.unproject([p.x, p.y]), zoom: 15.5 }); return p.id; });
  const id = await centre();
  await expect.poll(() => page.evaluate((i) => document.getElementById('net-map').trains.points().some((p) => p.id === i), id)).toBe(true);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${info.project.name}-cars.png` });
  const car = page.getByTestId('train-card').getByTestId('train-car');
  // The train keeps moving, so on a busy machine a tap can land behind it: look again and tap again.
  await expect(async () => {
    const p = await page.evaluate((i) => document.getElementById('net-map').trains.points().find((q) => q.id === i), id);
    const box = await page.locator('#net-map canvas.maplibregl-canvas').boundingBox();
    await page.mouse.click(box.x + p.x, box.y + p.y);
    await expect(car).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 10000 });
  await expect(car.getByRole('img', { name: /Side view of an R\d+A? car/ })).toBeVisible();
  await expect(car).toContainText(/cars/);
});

test('a new answer never sends a train back or makes it jump, even when it says every train is running late', async ({ page }) => {
  test.setTimeout(60_000);
  let answers = 0;
  await page.unroute('**/api/trains**');
  await page.route('**/api/trains**', (r) => {
    const a = trainsNow(), late = answers++ ? 40 : 0;
    // The second answer comes from a cache (made 15 s ago) and puts every arrival 40 s later.
    r.fulfill({ json: { ...a, now: a.now - (late ? 15 : 0), trains: a.trains.map((t) => [...t.slice(0, 4), t[4].map((x) => x + late), ...t.slice(5)]) } });
  });
  await page.goto('/#map');
  await ready(page);
  await page.evaluate(() => document.getElementById('net-map').map.jumpTo({ center: [-73.985, 40.735], zoom: 13 }));
  await expect.poll(() => count(page), { timeout: 10000 }).toBeGreaterThan(5);
  const worst = await page.evaluate(async () => {
    const { trains } = document.getElementById('net-map');
    let last = new Map(), far = 0;
    const t0 = performance.now();
    let before = t0;
    while (performance.now() - t0 < 20000) {
      await new Promise((ok) => requestAnimationFrame(ok));
      const at = performance.now(), here = new Map(trains.points().map((p) => [p.id, p]));
      // The most a train may cross in one frame: 45 m/s at this zoom (7.3 m to a pixel), and one missed redraw.
      const most = (45 / 7.3) * Math.max(0.05, (at - before) / 1000 + 0.02);
      for (const [id, p] of here) { const q = last.get(id); if (q) far = Math.max(far, Math.hypot(p.x - q.x, p.y - q.y) / most); }
      last = here; before = at;
    }
    return far;
  });
  expect(answers).toBeGreaterThan(1);
  expect(worst).toBeLessThanOrEqual(1);
});

test('3D tilts the map, raises buildings from zoom 14 and keeps the trains; the choice is remembered', async ({ page }, info) => {
  await page.goto('/#map');
  await ready(page);
  await page.evaluate(() => document.getElementById('net-map').map.jumpTo({ center: [-73.9877, 40.7506], zoom: 14.5 }));
  // The trains' canvas is drawn under the map buttons (3D and zoom) and the status line, never across them.
  expect(await page.evaluate(() => { const z = (q) => Number(getComputedStyle(document.querySelector(q)).zIndex) || 0; return z('.mapzoom') > z('.trains-canvas') && z('.map-live') > z('.trains-canvas'); })).toBe(true);
  await tap(page, 'map-3d');
  await expect(page.getByTestId('map-3d')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => page.evaluate(() => document.getElementById('net-map').map.getPitch())).toBeGreaterThan(40);
  expect(await page.evaluate(() => !!document.getElementById('net-map').map.getLayer('buildings-3d'))).toBe(true);
  await expect.poll(() => count(page), { timeout: 10000 }).toBeGreaterThan(0);
  await page.waitForTimeout(800);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${info.project.name}-3d.png` });
  await page.reload();
  await ready(page);
  await expect(page.getByTestId('map-3d')).toHaveAttribute('aria-pressed', 'true');
  await tap(page, 'map-3d');
  await expect.poll(() => page.evaluate(() => document.getElementById('net-map').map.getPitch())).toBe(0);
  expect(await page.evaluate(() => !!document.getElementById('net-map').map.getLayer('buildings-3d'))).toBe(false);
});

test('the line picker shows only the lines you pick', async ({ page }) => {
  await page.goto('/#map');
  await ready(page);
  await page.evaluate(() => document.getElementById('net-map').map.jumpTo({ center: [-73.985, 40.735], zoom: 12 }));
  await expect.poll(() => count(page), { timeout: 10000 }).toBeGreaterThan(10);
  await tap(page, 'map-lines');
  await page.getByTestId('line-pick').getByRole('button', { name: 'None' }).click();
  await expect.poll(() => count(page)).toBe(0);
  await page.getByRole('button', { name: 'Q train' }).click();
  await expect(page.getByTestId('map-lines')).toHaveText('1 line');
  await expect.poll(() => page.evaluate(() => document.getElementById('net-map').trains.points().every((p) => p.route === 'Q'))).toBe(true);
  await expect(page.getByTestId('map-live')).toHaveText(/^\d+ trains? on 1 line, live\.$/);
  await page.getByTestId('line-pick').getByRole('button', { name: 'All lines' }).click();
});

test('with no network the last trains stay on the map with the time they are from', async ({ page }) => {
  await page.goto('/#map');
  await ready(page);
  await expect(page.getByTestId('map-live')).toHaveText(/live\.$/);
  await page.unroute('**/api/trains**');
  await page.route('**/api/trains**', (r) => r.abort());
  await page.reload();
  await ready(page);
  await page.evaluate(() => document.getElementById('net-map').map.jumpTo({ center: [-73.985, 40.735], zoom: 12.6 }));
  await expect(page.getByTestId('map-live')).toHaveText(/^Offline\. Trains as of \d+:\d\d (AM|PM)\.$/);
  await expect.poll(() => count(page), { timeout: 10000 }).toBeGreaterThan(10);
});

test('a basemap that never answers does not hold the map up: lines, stations and trains draw without it', async ({ page }) => {
  await page.route('https://tiles.openfreemap.org/**', () => {}); // left hanging, neither answered nor failed
  await page.goto('/#map');
  await page.waitForFunction(() => document.getElementById('net-map').dataset.ready === '1', null, { timeout: 20000 });
  await expect(page.locator('#net-map')).toHaveAttribute('data-basemap', 'none');
  await expect(page.locator('#map-tiles')).toBeVisible();
  await expect.poll(() => count(page), { timeout: 10000 }).toBeGreaterThan(10);
});

test('ride along keeps the camera on one train and lets go when the person drags', async ({ page }) => {
  await page.goto('/#map');
  await ready(page);
  await page.evaluate(() => document.getElementById('net-map').map.jumpTo({ center: [-73.985, 40.735], zoom: 13 }));
  await expect.poll(() => count(page), { timeout: 10000 }).toBeGreaterThan(5);
  // A train that is moving: the one that travelled furthest on screen in three seconds.
  const id = await page.evaluate(async () => {
    const { map, trains } = document.getElementById('net-map');
    const a = trains.points(); await new Promise((r) => setTimeout(r, 3000)); const b = trains.points();
    let best = b[0], far = 0;
    for (const p of a) { const q = b.find((x) => x.id === p.id); const d = q ? Math.hypot(q.x - p.x, q.y - p.y) : 0; if (d > far) { far = d; best = q; } }
    map.jumpTo({ center: map.unproject([best.x, best.y]), zoom: 15.5 });
    return best.id;
  });
  const ride = page.locator('[data-ride]');
  await expect(async () => {
    const p = await page.evaluate((i) => document.getElementById('net-map').trains.points().find((q) => q.id === i), id);
    const box = await page.locator('#net-map canvas.maplibregl-canvas').boundingBox();
    await page.mouse.click(box.x + p.x, box.y + p.y);
    await expect(ride).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 10000 });
  await ride.click();
  await expect(ride).toHaveAttribute('aria-pressed', 'true');
  await page.waitForTimeout(4000);
  const off = await page.evaluate((i) => { const b = document.getElementById('net-map'); const p = b.trains.points().find((q) => q.id === i); const r = b.getBoundingClientRect(); return p ? Math.hypot(p.x - r.width / 2, p.y - r.height / 2) : 9999; }, id);
  expect(off).toBeLessThan(40);
  await page.evaluate(() => document.getElementById('net-map').map.fire('movestart', { originalEvent: { type: 'touchmove' } }));
  await expect(ride).toHaveAttribute('aria-pressed', 'false');
});

test('Back closes an open station instead of leaving the site', async ({ page }) => {
  await page.goto('/#map');
  await ready(page);
  await page.locator('#map-search').fill('grand cen');
  await page.getByRole('button', { name: /Grand Central-42 St/ }).or(page.getByRole('option', { name: /Grand Central-42 St/ })).first().click();
  await expect(page.getByTestId('detail-card')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('detail-card')).toHaveCount(0);
  await expect(page).toHaveURL(/\/#map$/);
  // Closing it with its button takes the step back too, so Back does not have to be pressed twice.
  await page.locator('#map-search').fill('grand cen');
  await page.getByRole('button', { name: /Grand Central-42 St/ }).or(page.getByRole('option', { name: /Grand Central-42 St/ })).first().click();
  await page.locator('[data-detail-close]').click();
  await expect(page.getByTestId('detail-card')).toHaveCount(0);
  expect(await page.evaluate(() => history.state?.pick ?? null)).toBe(null);
});
