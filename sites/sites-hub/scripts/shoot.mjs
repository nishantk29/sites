// Refreshes public/shots/<host>.jpg from each live site (1280x800 viewport, light), then run `npm run build`.
// Needs Playwright with a Chromium: PLAYWRIGHT_CHROMIUM=/path/to/chrome node scripts/shoot.mjs
import fs from 'node:fs';
import { chromium } from 'playwright-core';
const sites = JSON.parse(fs.readFileSync('data/sites.json', 'utf8'));
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM });
for (const s of sites) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' });
  await page.goto(`https://${s.host}.hatethespurs.com/`, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `public/shots/${s.host}.jpg`, type: 'jpeg', quality: 80, scale: 'css' });
  await page.close();
  console.log(s.host);
}
await browser.close();
