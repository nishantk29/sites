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
