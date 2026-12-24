import { CSP } from '../../src/lib/csp.js';
import { test, expect } from '@playwright/test';

const DEFAULTS = [
  ['sub:127', 'Times Sq-42 St'],
  ['lirr:237', 'Penn Station'],
  ['path:HOB', 'Hoboken'],
];

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { localStorage.clear(); localStorage.setItem('nyc-tab', 'stops'); localStorage.setItem('nyc-trains:map3d', '0'); sessionStorage.setItem('seeded', '1'); } });
});

test('shows real arrivals for the default stops', async ({ page }) => {
  await page.goto('/');
  for (const [id, name] of DEFAULTS) {
    const card = page.locator(`[data-testid="card"][data-station-id="${id}"]`);
    await expect(card.getByRole('heading', { level: 2 })).toHaveText(name);
    await expect(card).toHaveAttribute('data-status', /ok|partial/, { timeout: 15_000 });
    await expect(card.locator('[data-testid="source"]')).toHaveText(/Live|Scheduled/);
  }
  await expect(page.locator('[data-station-id="sub:127"] [data-testid="arrival"]').first()).toBeVisible();
  await expect(page.locator('[data-station-id="sub:127"] [data-testid="updated"]')).toHaveText(/Updated \d+ (sec|min) ago/);
  // The MTA / PANYNJ attribution lives on the credits page now, so the footer is one compact row.
  await expect(page.locator('.nk-foot__note')).toHaveCount(0);
});

test('picker searches, adds and the stop can be removed', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add stop' }).click();
  const picker = page.getByTestId('picker');
  await expect(picker).toBeVisible();
  await picker.getByRole('searchbox', { name: 'Search stations' }).or(picker.getByLabel('Search stations')).first().fill('grand central');
  await picker.getByRole('button', { name: /Grand Central-42 St/ }).first().click();
  await expect(picker).toBeHidden();
  const card = page.locator('[data-testid="card"][data-station-id="sub:631"]');
  await expect(card).toBeVisible();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('nyc-trains:stops')));
  expect(saved).toContain('sub:631');
  await page.reload();
  await expect(card).toBeVisible();
  await card.getByRole('button', { name: 'Remove Grand Central-42 St' }).click();
  await expect(card).toHaveCount(0);
});

test('picker tells same-named stations apart by their lines', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add stop' }).click();
  const picker = page.getByTestId('picker');
  await picker.getByRole('searchbox', { name: 'Search stations' }).or(picker.getByLabel('Search stations')).first().fill('dekalb');
  await expect(picker.getByRole('button', { name: 'DeKalb Av Subway, L train' })).toBeVisible();
  await expect(picker.getByRole('button', { name: 'DeKalb Av Subway, B, Q and R trains' })).toBeVisible();
  // A name only one station has gets no extra words.
  await picker.getByRole('searchbox', { name: 'Search stations' }).or(picker.getByLabel('Search stations')).first().fill('grand central');
  await expect(picker.getByRole('button', { name: /^Grand Central-42 St Subway$/ })).toBeVisible();
});

test('partial failure, staleness and PATH fallback are labelled per card', async ({ page }) => {
  const now = Math.floor(Date.now() / 1000);
  await page.route('**/api/board**', (route) => route.fulfill({ json: { now, stations: [
    { id: 'sub:127', status: 'unavailable', reason: 'feed', groups: [] },
    { id: 'lirr:237', status: 'ok', source: 'live', updated: now - 150, fresh: { ageS: 150, state: 'stale', label: 'Updated 2m ago' },
      groups: [{ route: '1', dir: '', dirLabel: '', headsign: 'Babylon', times: [300] }] },
    { id: 'path:HOB', status: 'ok', source: 'scheduled', updated: 0, fresh: { ageS: -1, state: 'scheduled', label: 'Scheduled times' },
      timetable: { validFrom: '20250522', validTo: '20990101' },
      groups: [{ route: 'PATH', color: '4D92FB', dir: 'ToNY', dirLabel: 'To New York', headsign: '33rd Street', times: [240] }] },
  ] } }));
  await page.goto('/');
  const ts = page.locator('[data-station-id="sub:127"]');
  const penn = page.locator('[data-station-id="lirr:237"]');
  const hob = page.locator('[data-station-id="path:HOB"]');
  await expect(ts.getByTestId('unavailable')).toBeVisible();
  await expect(page.getByTestId('unavailable')).toHaveCount(1);
  await expect(penn.getByTestId('arrival')).toHaveCount(1);
  await expect(penn.getByTestId('stale')).toContainText('May not be real time');
  await expect(page.getByTestId('stale')).toHaveCount(1);
  await expect(hob).toHaveAttribute('data-source', 'scheduled');
  await expect(hob.getByTestId('source')).toHaveText(/Scheduled/);
  await expect(hob).toContainText('these come from the PATH timetable (valid to Jan 1, 2099)');
});

test('whole-request failure keeps the page and says it is retrying', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-testid="card"][data-status="ok"], [data-testid="card"][data-status="partial"]').first()).toBeVisible({ timeout: 15_000 }); // a first payload, so the failure is an update
  await page.route('**/api/board**', (r) => r.abort());
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.getByText('Couldn’t update arrivals, so these times may be out of date. Check your connection. Trying again every 20 seconds.')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('[data-testid="card"]')).toHaveCount(3);
});

test('flat surfaces (no glass), theme follows the system, targets', async ({ page }, info) => {
  await page.goto('/');
  await expect(page.locator('[data-testid="card"]').first()).toBeVisible();
  const bar = page.locator('.nk-top');
  const filter = (loc) => loc.evaluate((el) => getComputedStyle(el).backdropFilter || getComputedStyle(el).webkitBackdropFilter || 'none');
  expect(await filter(bar)).toBe('none');
  expect(await filter(page.locator('[data-testid="card"]').first())).toBe('none');
  await expect(page.getByRole('button', { name: 'Settings' })).toHaveCount(0);

  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const lum = bg.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).reduce((a, b) => a + b, 0) / 3;
  if (info.project.name.endsWith('dark')) expect(lum).toBeLessThan(80); else expect(lum).toBeGreaterThan(180);

  for (const b of await page.locator('.toolbar button, [data-testid="card"] button').all()) {
    const box = await b.boundingBox();
    if (!box) continue;
    expect(box.width, await b.getAttribute('aria-label')).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(await b.evaluate((el) => (el.getAttribute('aria-label') || el.textContent).trim().length)).toBeGreaterThan(0);
  }
});

test('remove button tooltip: keyboard focus, Escape, re-render, reduced motion, tap', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const card = page.locator('[data-testid="card"][data-station-id="sub:127"]');
  await expect(card).toBeVisible();
  const remove = card.getByRole('button', { name: 'Remove Times Sq-42 St' });
  for (let i = 0; i < 8 && !(await remove.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(remove).toBeFocused();

  // The text repeats the button's name, so the tooltip is aria-hidden rather than a description.
  const tip = page.locator('#tip[role="tooltip"]');
  await expect(tip).toBeVisible();
  await expect(tip).toHaveText('Remove Times Sq-42 St');
  await expect(tip).toHaveAttribute('aria-hidden', 'true');
  await expect(remove).not.toHaveAttribute('aria-describedby', /./);
  expect(await tip.evaluate((el) => getComputedStyle(el).transitionDuration)).toBe('0s');
  expect(await tip.evaluate((el) => { const s = getComputedStyle(el); return [s.borderRadius, s.padding, s.fontWeight]; }))
    .toEqual(['4px', '8px 12px', '700']);
  expect(await tip.evaluate((el) => !!el.closest('#cards'))).toBe(false);
  const box = await remove.boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(44);
  expect(box.height).toBeGreaterThanOrEqual(44);

  // A poll replaces every card; the tooltip follows focus to the new button.
  const polled = page.waitForResponse('**/api/board**');
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await polled;
  await expect(remove).toBeFocused();
  await expect(tip).toBeVisible();
  await expect(tip).toHaveText('Remove Times Sq-42 St');
  await expect(remove).not.toHaveAttribute('aria-describedby', /./);

  await page.keyboard.press('Escape');
  await expect(tip).toBeHidden();

  if (info.project.name.startsWith('phone')) await remove.tap(); else await remove.click();
  await expect(card).toHaveCount(0);
  await expect(tip).toBeHidden();
});

test('security headers on HTML, static assets and the API', async ({ request }) => {
  for (const path of ['/', '/app.js', '/styles.css', '/data/stations.json', '/api/health']) {
    const h = (await request.get(path)).headers();
    expect(h['strict-transport-security'], path).toBe('max-age=31536000');
    expect(h['x-content-type-options'], path).toBe('nosniff');
    expect(h['referrer-policy'], path).toBe('strict-origin-when-cross-origin');
    expect(h['content-security-policy'], path).toBe(CSP); // the app's real policy; its directives are pinned in test/unit/headers.test.js
  }
});

test('an unknown saved stop gets its own message and the other stops still load (audit T1)', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('nyc-trains:stops', JSON.stringify(['sub:127', 'path:HOB', 'sub:ZZZ'])));
  await page.goto('/');
  await expect(page.locator('[data-station-id="sub:127"]')).toHaveAttribute('data-status', /ok|partial/, { timeout: 15_000 });
  await expect(page.locator('[data-station-id="path:HOB"]')).toHaveAttribute('data-status', 'ok');
  await expect(page.locator('[data-station-id="sub:ZZZ"] [data-testid="unknown"]')).toContainText('no longer in our station list');
  await expect(page.locator('#callout')).toBeHidden();
});

test('station names keep the width on phones: later times sit under the next one', async ({ page }) => {
  await page.goto('/');
  const row = page.locator('[data-station-id="sub:127"] [data-testid="arrival"]').first();
  await expect(row).toBeVisible({ timeout: 15_000 });
  const [rowBox, timesBox] = await Promise.all([row.boundingBox(), row.locator('.times').boundingBox()]);
  expect(timesBox.width).toBeLessThan(rowBox.width * 0.35);
});

// Cards sit whole in flex columns: nothing in the list may be a stray fragment (a bar with no card body).
for (const count of [3, 4, 6]) {
  test(`${count} stops of unequal height: whole cards, no stray bars`, async ({ page }) => {
    const ids = ['sub:127', 'sub:631', 'sub:R20', 'sub:A27', 'sub:L08', 'sub:D14'].slice(0, count);
    const lines = [14, 2, 8, 1, 5, 3];
    await page.addInitScript((v) => localStorage.setItem('nyc-trains:stops', JSON.stringify(v)), ids);
    await page.route('**/api/board*', (r) => r.fulfill({ json: { now: Math.floor(Date.now() / 1000), stations: ids.map((id, i) => ({
      id, status: 'ok', source: 'live', updated: Math.floor(Date.now() / 1000),
      groups: Array.from({ length: lines[i] }, (_, k) => ({ route: '1', headsign: 'Dest ' + k, dir: k % 2 ? 'S' : 'N', dirLabel: k % 2 ? 'Downtown' : 'Uptown', times: [60 + k * 30, 300, 600], color: 'ee352e' })),
    })) } }));
    await page.goto('/');
    await expect(page.getByTestId('card')).toHaveCount(count);
    const r = await page.evaluate(() => {
      const box = document.getElementById('cards');
      const bb = (e) => e.getBoundingClientRect();
      const cols = [...box.children];
      const out = { stray: [], outside: [], cards: 0, nonCol: 0 };
      for (const c of cols) {
        if (!c.classList.contains('col')) out.nonCol++;
        const cb = bb(c);
        for (const k of c.children) {
          if (!k.matches('[data-testid="card"]')) out.stray.push(k.tagName);
          out.cards++;
          const b = bb(k);
          if (b.left < cb.left - 0.5 || b.right > cb.right + 0.5) out.outside.push(k.dataset.stationId);
          if (b.height < 40) out.stray.push('thin ' + b.height);
        }
        if (!c.children.length && cols.length > 1 && getComputedStyle(c).borderTopWidth !== '0px') out.stray.push('empty col border');
      }
      const all = [...box.querySelectorAll('[data-testid="card"]')].map(bb);
      out.overlap = all.some((a, i) => all.some((b, j) => j > i && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom));
      out.inBox = all.every((a) => a.left >= bb(box).left - 0.5 && a.right <= bb(box).right + 0.5);
      return out;
    });
    expect(r).toMatchObject({ stray: [], outside: [], cards: count, nonCol: 0, overlap: false, inBox: true });
  });
}

test('a first visit opens on the 3D city with your stops under it', async ({ page }) => {
  await page.addInitScript(() => localStorage.clear()); // a person who has chosen nothing yet
  await page.goto('/');
  await expect(page).toHaveURL(/#map$/);
  await expect(page.locator('#net-map')).toHaveAttribute('data-view', '3d');
  await expect(page.getByTestId('net-map')).toBeVisible();
});
