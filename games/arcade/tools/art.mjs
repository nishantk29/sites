// Takes public/art/table.webp from the same drawing the page plays (tools/play), at twice the size and scaled down.
// Run tools/play/build.mjs first. PW_DIR=<folder with playwright> node tools/art.mjs
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const { chromium } = createRequire(process.env.PW_DIR ? `${process.env.PW_DIR}/` : import.meta.url)('playwright');
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const tab = await browser.newPage();
await tab.route('http://still/**', (r) => (r.request().url().endsWith('.js') ? r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(at('../public/js/pieces.js')) }) : r.fulfill({ contentType: 'text/html', body: '<!doctype html>' })));
await tab.goto('http://still/');
const url = await tab.evaluate(async () => {
  const { arcade } = await import('/pieces.js'), big = document.createElement('canvas'), art = arcade(big);
  art.size(1200, 1000, { x: 0, y: 0, width: 1200 }, 2); art.draw();
  const small = document.createElement('canvas'); small.width = 1200; small.height = 1000;
  const c = small.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(big, 0, 0, 1200, 1000);
  return small.toDataURL('image/webp', 0.9);
});
fs.writeFileSync(at('../public/art/table.webp'), Buffer.from(url.split(',')[1], 'base64'));
await browser.close();
