// The real offline proof: load the stamped app in WebKit, wait for "Ready offline", cut the network, and play every game.
// Needs Playwright. Set PW_DIR to a folder that has it (otherwise this test is skipped and says so).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { pw, serveApp } from './serve-app.js';

const IDS = [...readFileSync('public/js/registry.js', 'utf8').matchAll(/\bid: '([a-z0-9-]+)'/g)].map((m) => m[1]);

test('offline: home and every game start and play with the network cut', { skip: pw ? false : 'Playwright not found (set PW_DIR)', timeout: 180000 }, async () => {
  const { base, close } = serveApp();
  const browser = await pw.webkit.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
    const page = await ctx.newPage();
    const external = [];
    page.on('request', (r) => { if (!r.url().startsWith(base)) external.push(r.url()); });
    await page.goto(base + '/');
    await page.waitForFunction(() => /Ready offline, \d+ KB/.test(document.getElementById('ar-status')?.textContent || ''), null, { timeout: 60000 });
    const status = await page.textContent('#ar-status');
    assert.match(status, /^Ready offline, \d+ KB$/);
    await ctx.setOffline(true);
    await page.reload();
    await page.waitForSelector('.ar-tile');
    assert.equal(await page.locator('.ar-tile').count(), IDS.length);
    for (const id of IDS) {
      await page.goto(base + '/');
      await page.waitForSelector(`[data-play="${id}"]`);
      await page.click(`[data-play="${id}"]`);
      await page.click('#ar-start');
      await page.waitForTimeout(700);
      // the playfield is drawing: it is not one flat colour, and the page did not scroll
      const info = await page.evaluate(() => {
        const c = document.querySelector('canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        const seen = new Set(); for (let i = 0; i < d.length; i += 4 * 37) seen.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
        return { colours: seen.size, scrollY: window.scrollY, h: document.documentElement.scrollHeight, vh: innerHeight };
      });
      assert.ok(info.colours > 2, `${id}: playfield drew ${info.colours} colours`);
      assert.equal(info.scrollY, 0, id);
      assert.ok(info.h <= info.vh + 1, `${id}: page scrolls (${info.h} > ${info.vh})`);
    }
    await page.goto(base + '/help');
    assert.match(await page.textContent('h1'), /How to play/);
    assert.deepEqual(external, [], 'no request left the origin');
  } finally { await browser.close(); close(); }
});
