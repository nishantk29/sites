// Takes one still picture of each ready battle for its row on the home page (public/stills/<slug>.webp).
// Run after a battle's art changes, then rebuild the pages: PW_DIR=<folder with playwright> node test/e2e/stills.mjs [slug ...]
// Serve public/ first on port 8788 (for example: cd public && python3 -m http.server 8788).
// To try another moment before writing it in STILL_AT: AT=0.3 node test/e2e/stills.mjs <slug>
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { BATTLES, STILL_AT } from '../../battles.mjs';
const { chromium } = createRequire((process.env.PW_DIR || process.cwd()) + '/')('playwright');

const base = process.env.BASE || 'http://localhost:8788/', only = process.argv.slice(2);
const out = new URL('../../public/stills/', import.meta.url);
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const { slug } of BATTLES.filter((b) => b.ready && (!only.length || only.includes(b.slug)))) {
  // Narrow enough that nothing is laid over the picture, and the picture itself held at 640 by 400.
  const page = await browser.newPage({ viewport: { width: 640, height: 900 } });
  await page.goto(base + slug + '/');
  await page.addStyleTag({ content: '#stage { height: 400px !important; min-height: 0 !important; max-height: none !important; aspect-ratio: auto !important; } #stage > :not(canvas) { visibility: hidden !important; }' });
  await page.waitForSelector('#stage:not(.is-flat) canvas');
  const scrub = page.locator('#scrub');
  // A whole second, since the slider takes only values on its own steps.
  await scrub.fill(String(Math.round(Number(await scrub.getAttribute('max')) * (Number(process.env.AT) || (STILL_AT[slug] ?? 0.6)))));
  await page.waitForTimeout(6000); // the camera eases to the moment, and software drawing is slow
  const png = await page.locator('#stage canvas').first().screenshot({ type: 'png' });
  // The browser makes the WebP, so the site needs no picture library.
  const webp = await page.evaluate(async (data) => {
    const picture = new Image();
    picture.src = 'data:image/png;base64,' + data;
    await picture.decode();
    const sheet = Object.assign(document.createElement('canvas'), { width: 640, height: 400 });
    sheet.getContext('2d').drawImage(picture, 0, 0, 640, 400);
    return sheet.toDataURL('image/webp', 0.7).split(',')[1];
  }, png.toString('base64'));
  writeFileSync(new URL(slug + '.webp', out), Buffer.from(webp, 'base64'));
  console.log(`wrote public/stills/${slug}.webp`);
  await page.close();
}
await browser.close();
