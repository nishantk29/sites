// Card previews: node scripts/previews.mjs (by hand, after a site's look changes; CI never runs it).
// Opens each live site from data/sites.json at 390px wide in light and dark, keeps the top of the page, and writes
// public/previews/<host>-<light|dark>.avif and .webp at 480px wide. The build only links the files; it never runs a browser.
// A site's "shot" field in data/sites.json picks the path to capture (default "/"), and "shotAt" a line of text on that page
// to start the crop just above (default: the top of the page).
// Needs playwright (WebKit) and sharp: set PW_DIR to a folder that has both installed, or have them resolvable from here.
import fs from 'node:fs';
import { createRequire } from 'node:module';

const W = 390, H = 420, OUT_W = 480;
const require = createRequire((process.env.PW_DIR || process.cwd()) + '/');
const { webkit } = require('playwright');
const sharp = require('sharp');
const sites = JSON.parse(fs.readFileSync('data/sites.json', 'utf8'));
const only = process.argv.slice(2);
fs.mkdirSync('public/previews', { recursive: true });
const browser = await webkit.launch();
for (const s of sites) {
  if (only.length && !only.includes(s.host)) continue;
  for (const scheme of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport: { width: W, height: 844 }, deviceScaleFactor: 2, colorScheme: scheme, reducedMotion: 'reduce', isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await page.goto(`https://${s.host}.hatethespurs.com${s.shot || '/'}`, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(1500);
    let y = 0;
    if (s.shotAt) {
      const box = await page.getByText(s.shotAt, { exact: false }).first().boundingBox();
      if (!box) throw new Error(`${s.host}: "${s.shotAt}" not found on the page`);
      y = Math.max(0, Math.round(box.y + (await page.evaluate(() => scrollY)) - 28));
    }
    const png = await page.screenshot({ fullPage: true, clip: { x: 0, y, width: W, height: H } });
    await ctx.close();
    const img = sharp(png).resize({ width: OUT_W });
    const base = `public/previews/${s.host}-${scheme}`;
    await img.clone().avif({ quality: 50, effort: 6 }).toFile(`${base}.avif`);
    await img.clone().webp({ quality: 72 }).toFile(`${base}.webp`);
    console.log(base, fs.statSync(`${base}.avif`).size, fs.statSync(`${base}.webp`).size);
  }
}
await browser.close();
