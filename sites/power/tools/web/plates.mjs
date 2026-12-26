// Draws the picture of each machine that the home page, the plant types page and the calculator use:
// the machine alone, with its shadow, on a clear background, so it sits straight on the page in light or dark.
// Run after a change to how a machine looks: serve public/ on a port, then
//   node tools/web/plates.mjs http://localhost:8791 [path to a Chromium] [page ...]
// Writes public/plates/<page>-{light,dark}.png; tools/web/plates.py then trims them and saves WebP.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const [base = 'http://localhost:8791', executablePath, ...only] = process.argv.slice(2);
// which view of each machine reads best as a still
export const VIEWS = { 'gas-simple-cycle': 'whole', 'gas-combined-cycle': 'whole', nuclear: 'whole', hydro: 'whole', wind: 'intro', solar: 'whole', battery: 'intro&far=1.75', 'wind-sea': 'intro&sea=1&far=1.7' };
const dir = fileURLToPath(new URL('../../public/plates/', import.meta.url));
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ executablePath, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [name, shot] of Object.entries(VIEWS)) {
  if (only.length && !only.includes(name)) continue;
  for (const scheme of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport: { width: 1400, height: 1000 }, colorScheme: scheme, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(`${base}/how/${name.replace('-sea', '')}/?quality=high&plate=${shot}`, { waitUntil: 'load' });
    await page.waitForFunction(() => document.getElementById('gt').classList.contains('is-live'));
    await page.addStyleTag({ content: `html,body,#gt,.gt-stage,.gt-stage *{background:none!important}
      body{visibility:hidden} #gt-canvas{visibility:visible!important}
      .gt-stage{position:fixed!important;inset:0!important;width:1400px!important;height:1000px!important;max-width:none!important;margin:0!important;z-index:99}` });
    await page.evaluate(() => dispatchEvent(new Event('resize')));
    await page.waitForTimeout(2500);
    await page.locator('#gt-canvas').screenshot({ path: `${dir}${name}-${scheme}.png`, omitBackground: true });
    await ctx.close();
    console.log(name, scheme);
  }
}
await browser.close();
