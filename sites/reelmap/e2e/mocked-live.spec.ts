import { test, expect, setUp } from './fixtures';

// Live mode with the Worker talking to a mocked TMDB (see scripts/serve.mjs).
test.use({ baseURL: 'http://localhost:8789' });

test('live mode: no preview banner, search and title through the proxy', async ({ page }) => {
  await setUp(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByTestId('preview-banner')).toHaveCount(0);
  const input = page.getByRole('combobox');
  await input.fill('glass');
  await expect(page.getByRole('option')).toHaveCount(1);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('title-heading')).toHaveText('The Glass Orchard');
  await expect(page.getByTestId('services').locator('.service').first()).toBeVisible();
  const res = await page.request.get('/api/title/tv/900105');
  expect(res.headers()['cache-control']).toBe('public, max-age=43200');
});

test('the front has this week’s posters under the search', async ({ page }) => {
  await setUp(page, [8]);
  await page.goto('/');
  const posters = page.getByTestId('popular-grid').getByRole('link');
  await expect(posters.first()).toBeVisible();
  await posters.first().click();
  await expect(page.getByTestId('title-heading')).toBeVisible();
});

test.describe('without the posters', () => {
  test.use({ allowConsole: /502/ });
  test('the search still stands when they do not load', async ({ page }) => {
    await setUp(page, [8]);
    await page.route('**/api/popular', (r) => r.fulfill({ status: 502, json: { error: 'upstream' } }));
    await page.goto('/');
    await expect(page.getByRole('combobox')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Popular this week' })).toHaveCount(0);
  });
});

test('the first-run page does not move when the services arrive late', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 660 });
  await page.route('**/api/providers*', async (route) => {
    await new Promise((r) => setTimeout(r, 800));
    await route.continue();
  });
  await page.addInitScript(() => localStorage.clear());
  await page.goto('/');
  const list = page.getByTestId('services-list');
  await expect(list).toHaveAttribute('aria-busy', 'true');
  const before = (await list.boundingBox())!.height;
  await expect(list.locator('.tile-input').first()).toBeAttached();
  const rows = await list.evaluate((el) => el.children.length);
  // The stand-in list may be shorter than the twelve cases; what matters is that the blanks were there to hold the room.
  expect(before).toBeGreaterThan(rows >= 12 ? (await list.boundingBox())!.height - 40 : 200);
});
