// The real offline proof: load the stamped app in WebKit, wait for "Ready offline", cut the network, and play every game.
// Needs Playwright. Set PW_DIR to a folder that has it (otherwise this test is skipped and says so).
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
import { readFileSync, existsSync, mkdtempSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import test from 'node:test';
import { stampAssets } from '../../../scripts/stamp-assets.mjs';

const PW = process.env.PW_DIR || '/Users/nishantkumar/Documents/AI-Projects/wt-adopt-mafia';
let pw = null;
try { const r = createRequire(PW + '/'); pw = r('playwright'); } catch { /* skipped below */ }
const IDS = [...readFileSync('public/js/registry.js', 'utf8').matchAll(/\bid: '([a-z0-9-]+)'/g)].map((m) => m[1]);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff2': 'font/woff2' };

test('offline: home and every game start and play with the network cut', { skip: pw ? false : 'Playwright not found (set PW_DIR)', timeout: 180000 }, async () => {
  const out = join(mkdtempSync(join(tmpdir(), 'arcade-')), 'public');
  stampAssets(resolve('.'), { out, name: 'arcade' });
  const server = http.createServer((req, res) => {
    const p = new URL(req.url, 'http://x').pathname;
    const f = [p, p + '.html', p + '/index.html'].map((x) => join(out, x)).find((x) => existsSync(x) && !x.endsWith('/') && /\.[a-z0-9]+$/.test(x));
    const file = f || join(out, '404.html');
    res.writeHead(f ? 200 : 404, { 'content-type': TYPES[extname(file)] || 'text/plain', 'cache-control': 'no-cache' });
    res.end(readFileSync(file));
  }).listen(0);
  const base = `http://localhost:${server.address().port}`;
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
  } finally { await browser.close(); server.close(); }
});
