import { test, expect } from '@playwright/test';

const BROOKLYN = { latitude: 40.6906, longitude: -73.9818 }; // outside DeKalb Av
const now = () => Math.floor(Date.now() / 1000);
// Six lines at one stop, so there is more than the next three to show.
const board = (ids, n = 6) => ({ now: now(), stations: ids.map((id) => ({
  id, status: 'ok', source: 'live', updated: now(), fresh: { ageS: 1, state: 'fresh', label: 'Updated 1s ago' },
  groups: Array.from({ length: n }, (_, i) => ({ route: String((i % 7) + 1), dir: 'N', dirLabel: 'Uptown', headsign: `Terminal ${i + 1}`, times: [120 + i * 90, 600 + i * 90, 1200] })),
})) });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { localStorage.clear(); sessionStorage.setItem('seeded', '1'); } });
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
  test('lists every station once, north to south; a saved station keeps its place and shows a marker', async ({ page }) => {
    await page.goto('/#stations');
    await expect(page.getByText('600 stations')).toBeVisible();
    await expect(page.locator('#order-note')).toContainText('north to south');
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

  test('location denied: says so, stays north to south', async ({ page, context }) => {
    await context.clearPermissions();
    await page.addInitScript(() => {
      navigator.geolocation.getCurrentPosition = (_ok, err) => err({ code: 1 });
    });
    await page.goto('/#stations');
    await loaded(page);
    await loaded(page);
    const before = await rowNames(page);
    await page.getByTestId('sort-near').click();
    await expect(page.locator('#order-note')).toContainText('Location is off');
    await expect(page.locator('#order-note')).toContainText('north to south');
    expect(await rowNames(page)).toEqual(before);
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
  test('lines run north to south until Sort by nearest is tapped, then nearest first; the note says which', async ({ page, context }) => {
    await page.goto('/#stations');
    await page.getByRole('button', { name: 'By line' }).click();
    await expect(page.locator('#order-note')).toContainText('north to south');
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

  test('draws a canvas, zooms with the buttons and the keyboard, and the buttons are 52px', async ({ page }) => {
    await page.goto('/#map');
    const map = page.getByTestId('net-map');
    await expect(map).toHaveAttribute('data-ready', '1');
    await page.waitForFunction(() => document.getElementById('net-map').dataset.scale);
    for (const id of ['zoom-in', 'zoom-out', 'zoom-fit']) {
      const b = await page.locator(`#${id}`).boundingBox();
      expect(b.width).toBeGreaterThanOrEqual(52); expect(b.height).toBeGreaterThanOrEqual(52);
    }
    const scale = async () => Number(await map.getAttribute('data-scale'));
    const s0 = await scale();
    await page.locator('#zoom-in').click();
    await expect.poll(scale).toBeGreaterThan(s0);
    const s1 = await scale();
    await map.focus();
    await page.keyboard.press('-');
    await expect.poll(scale).toBeLessThan(s1);
    await page.keyboard.press('+'); await page.keyboard.press('+');
    await expect.poll(scale).toBeGreaterThan(s1);
    await page.locator('#zoom-fit').click();
    await expect.poll(scale).toBeLessThan(s0); // the button shows the whole city, further out than the opening view of your stops
  });

  test('opens fitted to your saved stops, or the whole city when there are none, and refits when the screen changes', async ({ page }) => {
    const map = page.getByTestId('net-map');
    const scale = async () => Number(await map.getAttribute('data-scale'));
    await page.goto('/#map');
    await page.waitForFunction(() => document.getElementById('net-map').dataset.scale);
    const saved = await scale();
    await page.locator('#zoom-fit').click();
    await expect.poll(scale).toBeLessThan(saved * 0.5); // the whole city is much further out than three stops
    const city = await scale();
    await page.evaluate(() => localStorage.setItem('nyc-trains:stops', '[]'));
    await page.reload();
    await page.waitForFunction(() => document.getElementById('net-map').dataset.scale);
    expect(await scale()).toBeCloseTo(city, 4);
    // A wider canvas fits the same ground at a larger scale, and nothing is left cropped.
    const before = await scale();
    const vp = page.viewportSize();
    await page.setViewportSize({ width: vp.width === 390 ? 844 : 1000, height: vp.width === 390 ? 390 : 700 });
    await expect.poll(scale).not.toBe(before);
    await page.setViewportSize(vp);
    await expect.poll(scale).toBeCloseTo(before, 4);
    // The same after the fit button, and a map you have moved keeps its zoom through a resize.
    await page.locator('#zoom-fit').click();
    const fitted = await scale();
    await page.setViewportSize({ width: 844, height: 390 }); await page.setViewportSize(vp);
    await expect.poll(scale).toBeCloseTo(fitted, 4);
    await page.locator('#zoom-in').click();
    await expect.poll(scale).toBeGreaterThan(fitted * 1.1);
    const moved = await scale();
    await page.setViewportSize({ width: 844, height: 390 }); await page.setViewportSize(vp);
    await page.waitForTimeout(300);
    expect(await scale()).toBeCloseTo(moved, 5);
  });

  test('dots are specks across the whole city and grow as you zoom in', async ({ page }) => {
    await page.goto('/#map');
    const map = page.getByTestId('net-map');
    await page.waitForFunction(() => document.getElementById('net-map').dataset.dot);
    await page.locator('#zoom-fit').click();
    await expect.poll(async () => Number(await map.getAttribute('data-dot'))).toBeLessThan(3.5);
    for (let i = 0; i < 5; i++) await page.locator('#zoom-in').click();
    await expect.poll(async () => Number(await map.getAttribute('data-dot'))).toBeGreaterThan(6);
  });

  test('draws the land outline, keeps the key under the map, and the heading shows no focus box', async ({ page }) => {
    await page.goto('/#map');
    await expect(page.getByTestId('net-map')).toHaveAttribute('data-geo', '1');
    const stage = await page.locator('#map-stage').boundingBox(), key = await page.locator('.maplegend').boundingBox();
    expect(key.y).toBeGreaterThanOrEqual(stage.y + stage.height - 1);
    await expect(page.locator('.maplegend')).toContainText('Subway');
    await expect(page.locator('.maplegend')).toContainText('LIRR');
    await expect(page.locator('.maplegend')).toContainText('PATH');
    const h = page.locator('#map-title');
    await expect(h).toBeFocused(); // focus still moves to the heading for screen readers
    expect(await h.evaluate((e) => getComputedStyle(e).outlineStyle)).toBe('none');
  });

  test('a synthetic two-finger pinch zooms (real touch cannot be driven here)', async ({ page }) => {
    await page.goto('/#map');
    const map = page.getByTestId('net-map');
    await page.waitForFunction(() => document.getElementById('net-map').dataset.scale);
    const s0 = Number(await map.getAttribute('data-scale'));
    // Synthetic pointer events (real touch cannot be driven here): two pointers moving apart.
    await map.evaluate((el) => {
      el.setPointerCapture = () => {}; // a synthetic pointer id is not a live pointer, so the browser would refuse to capture it
      const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const ev = (type, id, x) => el.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: x, clientY: cy, bubbles: true, isPrimary: id === 1 }));
      ev('pointerdown', 1, cx - 30); ev('pointerdown', 2, cx + 30);
      for (let i = 1; i <= 6; i++) { ev('pointermove', 1, cx - 30 - i * 12); ev('pointermove', 2, cx + 30 + i * 12); }
      ev('pointerup', 1, cx - 100); ev('pointerup', 2, cx + 100);
    });
    await expect.poll(async () => Number(await map.getAttribute('data-scale'))).toBeGreaterThan(s0 * 1.5);
  });

  test('wheel zooms and dragging pans', async ({ page, isMobile }) => {
    test.skip(isMobile, 'mouse only');
    await page.goto('/#map');
    const map = page.getByTestId('net-map');
    await page.waitForFunction(() => document.getElementById('net-map').dataset.scale);
    const box = await map.boundingBox();
    const s0 = Number(await map.getAttribute('data-scale'));
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, -400);
    await expect.poll(async () => Number(await map.getAttribute('data-scale'))).toBeGreaterThan(s0);
    const shot = await map.screenshot();
    await page.mouse.move(box.x + 200, box.y + 200); await page.mouse.down(); await page.mouse.move(box.x + 120, box.y + 150, { steps: 5 }); await page.mouse.up();
    expect((await map.screenshot()).equals(shot)).toBe(false);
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
    await page.getByLabel('Find a station on the map').fill('times sq');
    await page.locator('[data-find]').first().click();
    await page.getByRole('button', { name: /Close Times Sq/ }).click();
    await page.getByTestId('net-map').focus();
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
  });
});
