// Takes the home page's still picture (public/cannae.jpg) from the live mosaic, so the two match.
// Run after the mosaic changes: PW_DIR=<folder with playwright> node test/e2e/hero.mjs
// Serve public/ first on port 8788 (for example: cd public && python3 -m http.server 8788).
import { createRequire } from 'node:module';
const { chromium } = createRequire((process.env.PW_DIR || process.cwd()) + '/')('playwright');

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// The picture is the window's height less the top bar (58px) and the strip left below it (96px).
const page = await browser.newPage({ viewport: { width: 1280, height: 640 + 58 + 96 } });
await page.goto(process.env.BASE || 'http://localhost:8788/');
// No words over the picture, and no slide to make room for them.
await page.addStyleTag({ content: '.hero__title, .hero__go { visibility: hidden; } .hero__picture { --picture-shift: 0 !important; border: 0 !important; }' });
await page.setViewportSize({ width: 1280, height: 640 + 58 + 96 + 1 });
await page.waitForSelector('#hero.is-live');
await page.waitForTimeout(2500);
await page.locator('.hero__picture').screenshot({ path: new URL('../../public/cannae.jpg', import.meta.url).pathname, type: 'jpeg', quality: 72 });
await browser.close();
console.log('wrote public/cannae.jpg');
