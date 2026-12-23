// Makes the still pictures shown before the 3D machine starts, and instead of it where a browser has no 3D graphics.
// Run after a change to how the machine looks: serve public/ on a port, then
//   node tools/web/poster.mjs gas-simple-cycle http://localhost:8791 [path to a Chromium, if Playwright's own is not installed]
// It opens the page in Chromium with motion reduced (so nothing is mid-move), hides the words, and saves the first view.
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';

const [name = 'gas-simple-cycle', base = 'http://localhost:8791', executablePath] = process.argv.slice(2);
const out = (file) => fileURLToPath(new URL(`../../public/how/${name}/${file}`, import.meta.url));
const browser = await chromium.launch({ executablePath, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const scheme of ['dark', 'light']) {
  for (const [suffix, width, height] of [['-wide', 1600, 957], ['', 860, 860 + 57]]) {
    const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: scheme, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(`${base}/how/${name}/?quality=high`, { waitUntil: 'load' });
    await page.waitForFunction(() => document.getElementById('gt').classList.contains('is-live'));
    // the narrow picture is square: phones show the stage about that shape
    await page.addStyleTag({ content: `.gt-story,.gt-bar,.gt-labels,.gt-lines{visibility:hidden}${suffix ? '' : '.gt-stage{height:860px}'}` });
    await page.waitForTimeout(1500);
    await page.locator('#gt-canvas').screenshot({ path: out(`poster-${scheme}${suffix}.jpg`), type: 'jpeg', quality: 78 });
    await ctx.close();
  }
}
await browser.close();
