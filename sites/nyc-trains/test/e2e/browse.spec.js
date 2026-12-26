import { test, expect } from '@playwright/test';

const BROOKLYN = { latitude: 40.6906, longitude: -73.9818 }; // outside DeKalb Av
const now = () => Math.floor(Date.now() / 1000);
// Six lines at one stop, so there is more than the next three to show.
const board = (ids, n = 6) => ({ now: now(), stations: ids.map((id) => ({
  id, status: 'ok', source: 'live', updated: now(), fresh: { ageS: 1, state: 'fresh', label: 'Updated 1s ago' },
  groups: Array.from({ length: n }, (_, i) => ({ route: String((i % 7) + 1), dir: 'N', dirLabel: 'Uptown', headsign: `Terminal ${i + 1}`, times: [120 + i * 90, 600 + i * 90, 1200] })),
})) });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { localStorage.clear(); localStorage.setItem('nyc-tab', 'stops'); localStorage.setItem('nyc-trains:map3d', '0'); sessionStorage.setItem('seeded', '1'); } });
  await page.route('**/api/board**', (route) => {
    const ids = new URL(route.request().url()).searchParams.get('ids').split(',');
    route.fulfill({ json: board(ids) });
  });
});

const rowNames = (page, scope = '#station-list') => page.locator(`${scope} [data-testid=station-row] .pick-name`).allTextContents();
const loaded = (page) => expect(page.getByText('600 stations')).toBeVisible();

test.describe('next three, then Show all', () => {
  test('a card shows 3 arrivals, Show all opens the rest and Show fewer closes it; keyboard works and the choice survives a refresh', async ({ page }) => {
    await page.goto('/');
    const card = page.locator('[data-testid=card][data-station-id="sub:127"]');
    await expect(card.getByTestId('arrival')).toHaveCount(3);
    const btn = card.getByRole('button', { name: 'Show all (6)' });
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
    await btn.focus();
    await page.keyboard.press('Enter');
    await expect(card.getByTestId('arrival')).toHaveCount(6);
    const fewer = card.getByRole('button', { name: 'Show fewer' });
    await expect(fewer).toHaveAttribute('aria-expanded', 'true');
    await expect(fewer).toBeFocused();
    // A refresh (and the 5 second redraw) keeps it open and keeps focus on the button.
    await page.waitForTimeout(5500);
    await expect(card.getByTestId('arrival')).toHaveCount(6);
    await expect(fewer).toBeFocused();
    await page.keyboard.press('Space');
    await expect(card.getByTestId('arrival')).toHaveCount(3);
    await expect(card.getByRole('button', { name: 'Show all (6)' })).toHaveAttribute('aria-expanded', 'false');
  });

  test('the station list opens Next trains for a station with the same three and Show all', async ({ page }) => {
    await page.goto('/#stations');
    await page.getByLabel('Search all stations').fill('grand central-42');
    const row = page.locator('[data-testid=station-row]', { hasText: 'Grand Central-42 St' }).first();
    // No Next trains button: the next three are in the row, and Show all opens the rest.
    await expect(row.getByRole('button', { name: /Next trains at/ })).toHaveCount(0);
    await expect(row.getByTestId('arrival')).toHaveCount(3);
    await row.getByRole('button', { name: 'Show all (6)' }).click();
    await expect(row.getByTestId('arrival')).toHaveCount(6);
  });

  test('the same on the map, and again in the By line view', async ({ page }) => {
    await page.goto('/#map');
    await page.getByLabel('Find a station on the map').fill('grand central-42');
    await page.locator('[data-find]').first().click();
    const d = page.getByTestId('detail-card');
    await expect(d.getByTestId('arrival')).toHaveCount(3);
    await d.getByRole('button', { name: 'Show all (6)' }).click();
    await expect(d.getByTestId('arrival')).toHaveCount(6);
    await page.goto('/#stations');
    await page.getByRole('button', { name: 'By line' }).click();
    await page.locator('[data-line="F"]').click();
    const row = page.locator('#line-body-view [data-testid=station-row]').first();
    await expect(row.getByTestId('arrival')).toHaveCount(3);
  });
});

test.describe('all stations, by station', () => {
  test('lists every station once, starting from Times Square; a saved station keeps its place and shows a marker', async ({ page }) => {
    await page.goto('/#stations');
    await expect(page.getByText('600 stations')).toBeVisible();
    await expect(page.locator('#order-note')).toHaveText('Stations start from Times Square.');
    await expect(page.locator('[data-testid=station-row] .pick-name').first()).toHaveText('Times Sq-42 St');
    await loaded(page);
    await loaded(page);
    const names = await rowNames(page);
    expect(names.slice(0, 1)).not.toEqual(['Hoboken']); // not pinned to the top
    await page.getByLabel('Search all stations').fill('hoboken');
    await expect(page.locator('[data-testid=station-row]')).toHaveCount(1);
    await expect(page.locator('[data-testid=station-row] .pick-state')).toHaveText('Saved');
    await page.getByLabel('Search all stations').fill('');
    // Subway, LIRR and PATH all appear in the list
    const sys = await page.locator('[data-testid=station-row] .pick-sys').allTextContents();
    expect(sys.some((t) => t.startsWith('Subway'))).toBe(true);
    expect(sys.some((t) => t.startsWith('LIRR'))).toBe(true);
    await page.getByLabel('Search all stations').fill('hoboken');
    await expect(page.locator('[data-testid=station-row] .pick-sys').first()).toHaveText(/^PATH/);
    await page.getByLabel('Search all stations').fill('');
  });

  test('on a laptop the map stays beside the list, and a picked station opens under it on the screen', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/#stations');
    await expect(page.locator('[data-testid=station-row]')).toHaveCount(40);
    await loaded(page);
    await page.evaluate(() => scrollTo(0, 2500));
    await expect(page.locator('#map-stage')).toBeInViewport({ ratio: 0.95 });
    await page.evaluate(() => scrollTo(0, 0));
    await page.locator('#map-search').fill('grand central');
    await page.locator('#map-found button').first().click();
    await expect(page.locator('#map-detail')).toBeInViewport({ ratio: 0.95 });
    await expect(page.locator('#map-stage')).toBeInViewport({ ratio: 0.95 });
  });

  test('shows 40 at a time and Show more adds the next 40', async ({ page }) => {
    await page.goto('/#stations');
    await expect(page.locator('[data-testid=station-row]')).toHaveCount(40);
    await page.getByRole('button', { name: /^Show 40 more/ }).click();
    await expect(page.locator('[data-testid=station-row]')).toHaveCount(80);
  });

  test('search filters the whole list', async ({ page }) => {
    await page.goto('/#stations');
    await page.getByLabel('Search all stations').fill('dekalb');
    await expect(page.locator('[data-testid=station-row]')).toHaveCount(2);
  });

  test('add and remove from the list update the cards and keep the row where it is', async ({ page }) => {
    await page.goto('/#stations');
    await page.getByLabel('Search all stations').fill('dekalb');
    const row = page.locator('[data-testid=station-row]').first();
    const name = (await row.locator('.pick-name').textContent()).trim();
    await row.getByRole('button', { name: `Add ${name} to your stops` }).click();
    await expect(row.getByRole('button', { name: `Remove ${name} from your stops` })).toBeVisible();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('nyc-trains:stops')).length)).toBe(4);
    await expect(page.locator('[data-testid=card]')).toHaveCount(4);
    await row.getByRole('button', { name: `Remove ${name} from your stops` }).click();
    await expect(page.locator('[data-testid=card]')).toHaveCount(3);
  });
});

test.describe('order by location', () => {
  test.use({ geolocation: BROOKLYN, permissions: [] });

  test('nothing asks for location until Sort by nearest is tapped; then nearest first, and the note says so', async ({ page, context }) => {
    await page.addInitScript(() => {
      const g = navigator.geolocation, orig = g.getCurrentPosition.bind(g);
      window.__geo = 0;
      g.getCurrentPosition = (...a) => { window.__geo++; return orig(...a); };
    });
    await page.goto('/#stations');
    await loaded(page);
    expect(await page.evaluate(() => window.__geo)).toBe(0);
    await context.grantPermissions(['geolocation']);
    await page.getByTestId('sort-near').click();
    await expect(page.locator('#order-note')).toContainText('Nearest first');
    expect(await page.evaluate(() => window.__geo)).toBe(1);
    await expect(page.locator('#station-list [data-testid=station-row]').first().locator('.pick-sys')).toContainText(/mi|ft/);
    const names = await rowNames(page);
    expect(names[0]).toBe('DeKalb Av'); // nearest first, saved stations in their place
    await expect(page.locator('[data-testid=station-row]').first().locator('.pick-sys')).toContainText(/mi|ft/);
    // The cards follow the same order
    const cards = await page.locator('[data-testid=card] h2').allTextContents();
    expect(cards[0]).toBe('Hoboken'); // the cards are dealt into columns, so only the first is a fixed place
    expect([...cards].sort()).toEqual(['Hoboken', 'Penn Station', 'Times Sq-42 St']);
  });

  test('location denied: says so, and stations start from Times Square, with no distances', async ({ page, context }) => {
    await context.clearPermissions();
    await page.addInitScript(() => {
      navigator.geolocation.getCurrentPosition = (_ok, err) => err({ code: 1 });
    });
    await page.goto('/#stations');
    await loaded(page);
    await loaded(page);
    await page.getByTestId('sort-near').click();
    await expect(page.locator('#order-note')).toContainText('Location is off');
    await expect(page.locator('#order-note')).toContainText('start from Times Square');
    expect((await rowNames(page))[0]).toBe('Times Sq-42 St');
    await expect(page.locator('#station-list .pick-sys').filter({ hasText: / mi| ft/ })).toHaveCount(0);
  });

  test('location is never sent anywhere', async ({ page, context }) => {
    const urls = [];
    page.on('request', (r) => urls.push(r.url() + (r.postData() || '')));
    await context.grantPermissions(['geolocation']);
    await page.goto('/#stations');
    await page.getByTestId('sort-near').click();
    await expect(page.locator('#order-note')).toContainText('Nearest first');
    expect(urls.filter((u) => /40\.69|73\.98/.test(u))).toEqual([]);
  });
});

test.describe('by line', () => {
  test('lists the lines, opens one in running order, and adds a station from it', async ({ page }) => {
    await page.goto('/#stations');
    await page.getByRole('button', { name: 'By line' }).click();
    await expect(page.getByRole('button', { name: 'By line' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-line]')).not.toHaveCount(0);
    await page.locator('[data-line="F"]').click();
    await expect(page.locator('#line-body-view [data-testid=station-row]').first()).toBeVisible();
    const names = await rowNames(page, '#line-body-view');
    expect(names[0]).toBe('Jamaica-179 St');
    expect(names.indexOf('Jamaica-179 St')).toBeLessThan(names.indexOf('Coney Island-Stillwell Av'));
    await page.getByRole('button', { name: 'All lines' }).click();
    await expect(page.locator('[data-line="F"]')).toBeFocused();
    await page.getByRole('button', { name: 'By station' }).click();
    await expect(page.getByLabel('Search all stations')).toBeVisible();
  });
});

test.describe('by line, by location', () => {
  test('subway lines sit in trunk groups until Sort by nearest is tapped, then nearest first; the note says which', async ({ page, context }) => {
    await page.goto('/#stations');
    await page.getByRole('button', { name: 'By line' }).click();
    await expect(page.locator('#order-note')).toContainText('grouped by trunk');
    await expect(page.locator('#line-body-view .linepick').first()).toBeVisible();
    const before = await page.locator('#line-body-view .linepick .pick-name').allTextContents();
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation(BROOKLYN);
    await page.getByTestId('sort-near').click();
    await expect(page.locator('#order-note')).toContainText('Lines nearest first');
    await expect(page.locator('#line-body-view .linepick').first().locator('.pick-sys').last()).toContainText(/mi|ft/);
    const after = await page.locator('#line-body-view .linepick .pick-name').allTextContents();
    expect(after).not.toEqual(before);
    // The nearest station on an opened line is marked
    await page.locator('#line-body-view .linepick').first().click();
    await expect(page.locator('#line-body-view .is-nearest')).toHaveCount(1);
    await expect(page.locator('#line-body-view .is-nearest')).toContainText('Nearest to you');
  });
});

test.describe('clear all', () => {
  test('asks first; Keep them changes nothing; Remove all empties the list', async ({ page }) => {
    await page.goto('/');
    const clear = page.getByTestId('clear-all');
    await expect(clear).toHaveClass(/nk-btn--danger/);
    expect((await clear.boundingBox()).height).toBeGreaterThanOrEqual(52);
    await clear.click();
    const dlg = page.getByRole('dialog', { name: 'Remove all your stops?' });
    await expect(dlg).toBeVisible();
    await dlg.getByRole('button', { name: 'Keep them' }).click();
    await expect(dlg).toBeHidden();
    await expect(page.locator('[data-testid=card]')).toHaveCount(3);
    await clear.click();
    await page.getByRole('button', { name: 'Remove all' }).click();
    await expect(page.locator('[data-testid=card]')).toHaveCount(0);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('nyc-trains:stops')))).toEqual([]);
    await expect(page.getByTestId('clear-all')).toBeHidden();
    await expect(page.getByText('Add a stop to see its trains here.')).toBeVisible();
  });

  test('Escape closes the confirm and keeps the stops', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('clear-all').click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(page.locator('[data-testid=card]')).toHaveCount(3);
  });
});

test.describe('map', () => {
  // MapLibre's camera, read from the map the page keeps on its container (tests only).
  const zoom = (page) => page.evaluate(() => document.getElementById('net-map').map?.getZoom() ?? null);
  const ready = (page) => page.waitForFunction(() => document.getElementById('net-map').dataset.ready === '1');

  test('the Map tab opens the map and Your stops comes back; the hash names the tab', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('tab', { name: 'Your stops' })).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('tab', { name: 'Map' }).click();
    await expect(page).toHaveURL(/#map$/);
    await expect(page.getByRole('tab', { name: 'Map' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByTestId('net-map')).toBeVisible();
    await page.getByRole('tab', { name: 'Your stops' }).click();
    await expect(page).toHaveURL(/#stops$/);
    await expect(page.getByTestId('net-map')).toBeHidden();
  });

  test('zooms with the buttons and the keyboard, and the buttons are 52px', async ({ page }) => {
    await page.goto('/#map');
    await ready(page);
    for (const id of ['zoom-in', 'zoom-out', 'zoom-fit']) {
      const b = await page.locator(`#${id}`).boundingBox();
      expect(b.width).toBeGreaterThanOrEqual(52); expect(b.height).toBeGreaterThanOrEqual(52);
    }
    const z0 = await zoom(page);
    await page.locator('#zoom-in').click();
    await expect.poll(() => zoom(page)).toBeGreaterThan(z0);
    const z1 = await zoom(page);
    await page.locator('#net-map canvas').focus();
    await page.keyboard.press('-');
    await expect.poll(() => zoom(page)).toBeLessThan(z1);
    await page.locator('#zoom-in').click();
    await expect.poll(() => zoom(page)).toBeGreaterThan(z1 - 0.01);
  });

  test('opens fitted to your saved stops (never tighter than 6 km), or the whole city with none', async ({ page }) => {
    await page.goto('/#map');
    await ready(page);
    const saved = await zoom(page); // the default stops, fitted
    await page.locator('#zoom-fit').click();
    await expect.poll(() => zoom(page)).toBeLessThan(saved - 1); // the whole city is much further out
    const city = await zoom(page);
    await page.evaluate(() => localStorage.setItem('nyc-trains:stops', '[]'));
    await page.reload(); // the same URL with only a hash does not reload the page
    await ready(page);
    expect(await zoom(page)).toBeCloseTo(city, 1);
  });

  test('dots and labels are on the map, and the key is in the Layers panel', async ({ page }) => {
    await page.goto('/#map');
    await ready(page);
    expect(await page.evaluate(() => { const m = document.getElementById('net-map').map; return ['dot-0', 'dot-4', 'tracks', 'label-4'].every((id) => !!m.getLayer(id)); })).toBe(true);
    const h = page.locator('#map-title');
    await expect(h).toBeFocused(); // focus still moves to the heading for screen readers
    expect(await h.evaluate((e) => getComputedStyle(e).outlineStyle)).toBe('none');
    await page.getByTestId('map-layers').click();
    const stage = await page.locator('#map-stage').boundingBox(), key = await page.locator('#map-view .maplegend').boundingBox();
    expect(key.x >= stage.x && key.x + key.width <= stage.x + stage.width && key.y >= stage.y && key.y + key.height <= stage.y + stage.height).toBe(true);
    await expect(page.locator('#map-view .maplegend')).toContainText('Subway');
    await expect(page.locator('#map-view .maplegend')).toContainText('LIRR');
    await expect(page.locator('#map-view .maplegend')).toContainText('PATH');
  });

  test('with the tiles blocked, stations and lines still draw and a short line says so', async ({ page }) => {
    await page.route(/tiles\.openfreemap\.org/, (r) => r.abort());
    await page.goto('/#map');
    await expect(page.getByTestId('map-tiles')).toBeVisible();
    await expect(page.getByTestId('map-tiles')).toHaveText('Map tiles could not load. The stations and lines still show.');
    await expect(page.getByTestId('net-map')).toHaveAttribute('data-basemap', 'none');
    expect(await page.evaluate(() => { const m = document.getElementById('net-map').map; return !!m.getLayer('tracks') && !!m.getLayer('dot-0'); })).toBe(true);
  });

  test('wheel zooms and dragging pans', async ({ page, isMobile }) => {
    test.skip(isMobile, 'mouse only');
    await page.goto('/#map');
    await ready(page);
    const map = page.getByTestId('net-map');
    const box = await map.boundingBox();
    const z0 = await zoom(page);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, -400);
    await expect.poll(() => zoom(page)).toBeGreaterThan(z0);
    await page.waitForTimeout(600); // let the wheel's ease finish, or the drag that follows is lost
    const c0 = await page.evaluate(() => document.getElementById('net-map').map.getCenter().lng);
    await page.mouse.move(box.x + 200, box.y + 200); await page.mouse.down(); await page.mouse.move(box.x + 120, box.y + 150, { steps: 5 }); await page.mouse.up();
    await expect.poll(() => page.evaluate(() => document.getElementById('net-map').map.getCenter().lng)).not.toBeCloseTo(c0, 6);
  });

  test('find a station, see its next three, add it, then remove it', async ({ page }) => {
    await page.goto('/#map');
    await page.getByLabel('Find a station on the map').fill('grand central-42');
    await page.locator('[data-find]').first().click();
    const d = page.getByTestId('detail-card');
    await expect(d.getByRole('heading', { level: 2 })).toHaveText('Grand Central-42 St');
    await expect(d.getByTestId('arrival')).toHaveCount(3);
    await d.getByRole('button', { name: 'Add stop' }).click();
    await expect(d.getByRole('button', { name: 'Remove stop' })).toBeVisible();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('nyc-trains:stops')))).toContain('sub:631');
    await d.getByRole('button', { name: 'Remove stop' }).click();
    await expect(d.getByRole('button', { name: 'Add stop' })).toBeVisible();
    await page.getByRole('button', { name: 'Close Grand Central-42 St' }).click();
    await expect(page.getByText('Tap a station on the map')).toBeVisible();
  });

  test('Enter on the map opens the station nearest the middle', async ({ page }) => {
    await page.goto('/#map');
    await ready(page);
    // Centre the map on Times Sq-42 St (the nearest station to the middle), then press Enter.
    await page.evaluate(() => document.getElementById('net-map').map.jumpTo({ center: [-73.98749, 40.75529], zoom: 15 }));
    await page.locator('#net-map canvas').focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('detail-card').getByRole('heading', { level: 2 })).toContainText('Times Sq');
  });

  test.describe('near me', () => {
    test.use({ geolocation: BROOKLYN, permissions: [] });
    test('asks for location only when Near me is tapped', async ({ page, context }) => {
      await page.addInitScript(() => {
        const g = navigator.geolocation, orig = g.getCurrentPosition.bind(g);
        window.__geo = 0;
        g.getCurrentPosition = (...a) => { window.__geo++; return orig(...a); };
      });
      await page.goto('/#map');
      await page.waitForTimeout(500);
      expect(await page.evaluate(() => window.__geo)).toBe(0);
      await context.grantPermissions(['geolocation']);
      await page.getByTestId('map-near').click();
      await expect(page.locator('#map-status')).toContainText('on the map');
      expect(await page.evaluate(() => window.__geo)).toBe(1);
    });

    test('from outside New York, or with location refused, Near me opens Times Square and says so', async ({ page }) => {
      await page.addInitScript(() => { navigator.geolocation.getCurrentPosition = (ok, err) => (window.__no ? err({ code: 1 }) : ok({ coords: { latitude: 25.2, longitude: 55.27 } })); });
      await page.goto('/#map');
      await expect(page.locator('#net-map canvas').first()).toBeVisible();
      await page.getByTestId('map-near').click();
      await expect(page.locator('#map-status')).toHaveText('You’re outside New York, so this is Times Square.');
      await expect(page.locator('#map-status')).toBeInViewport(); // on a phone too, where the station's card sits below the map
      await expect(page.locator('#map-detail h2').first()).toContainText('Times Sq-42 St');
      await expect.poll(() => page.evaluate(() => { const c = document.getElementById('net-map').map.getCenter(); return Math.hypot(c.lat - 40.7553, c.lng + 73.9875) < 0.01; })).toBe(true);
      await page.evaluate(() => { window.__no = true; });
      await page.getByTestId('map-near').click();
      await expect(page.locator('#map-status')).toContainText('Location is off for this site in your browser, so this is Times Square.');
    });
  });
});

test('on the Map tab the map runs to the left edge of the screen and down to the footer, and nothing scrolls sideways', async ({ page }) => {
  await page.goto('/#map');
  const stage = page.locator('#map-stage');
  await expect(stage).toBeVisible();
  for (const [width, height] of [[375, 548], [820, 1100], [1280, 720], [1920, 1000]]) {
    await page.setViewportSize({ width, height });
    // The page may still be settling into its new size.
    await expect(async () => {
      const at = await page.evaluate(() => {
        const box = (s) => document.querySelector(s).getBoundingClientRect();
        return { left: box('#map-stage').left, right: box('#map-stage').right, gap: box('.nk-foot').top - box('#map-stage').bottom, tabs: box('.tabbar').top - box('.nk-top').bottom, wide: document.documentElement.scrollWidth };
      });
      expect(Math.abs(at.left), `${width}: left edge`).toBeLessThanOrEqual(1);
      if (width < 768) expect(Math.abs(at.right - width), `${width}: right edge`).toBeLessThanOrEqual(1);
      else expect(Math.abs(at.gap), `${width}: down to the footer`).toBeLessThanOrEqual(1);
      expect(at.tabs, `${width}: the tabs hang on the header`).toBeLessThanOrEqual(1);
      expect(at.wide, `${width}: no sideways scroll`).toBeLessThanOrEqual(width);
    }).toPass({ timeout: 3000 });
  }
});
