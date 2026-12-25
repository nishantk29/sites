import { test, expect } from '@playwright/test';

// The trains are drawn on a canvas every frame. Scrolled out of view they are only looked at about four times a second (so none jumps
// when the map returns), not every frame.
test('the train canvas is drawn about four times a second at most while the map is scrolled out of view, and at full rate when it returns', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.clear(); localStorage.setItem('nyc-tab', 'map'); localStorage.setItem('nyc-trains:map3d', '0');
    window.__clears = 0;
    const clear = CanvasRenderingContext2D.prototype.clearRect;
    CanvasRenderingContext2D.prototype.clearRect = function (...a) { if (this.canvas.dataset.testid === 'trains-canvas') window.__clears++; return clear.apply(this, a); };
  });
  await page.goto('/');
  await expect(page.getByTestId('trains-canvas')).toBeAttached();
  await expect.poll(() => page.evaluate(() => window.__clears), { timeout: 20_000 }).toBeGreaterThan(2);
  const rate = async (ms) => { const a = await page.evaluate(() => window.__clears); await page.waitForTimeout(ms); return (await page.evaluate(() => window.__clears)) - a; };
  expect(await rate(1000)).toBeGreaterThan(2); // on screen: drawn
  // Out of view for the browser's IntersectionObserver, as if scrolled away (display none works at every layout; a real scroll is checked by hand).
  const hide = (on) => page.evaluate((v) => { document.querySelector('[data-testid=trains-canvas]').parentElement.style.display = v ? 'none' : ''; }, on);
  await hide(true);
  await page.waitForTimeout(500);
  expect(await rate(1000)).toBeLessThanOrEqual(6); // off screen: a few a second, not every frame
  await hide(false);
  await expect.poll(() => rate(500), { timeout: 5000 }).toBeGreaterThan(2); // back: drawn again
});
