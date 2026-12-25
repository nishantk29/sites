// Draws one flute of the cinema's wall (public/img/wall-light.png, wall-dark.png), which repeats across the page. The sums
// are the ones in src/client/marquee.ts, so the live picture of the sign runs into it.
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(`${process.env.PW_DIR || process.cwd()}/`)('playwright');
const browser = await chromium.launch(), page = await browser.newPage();
for (const night of [0, 1]) {
  const url = await page.evaluate((night) => {
    const n = 88, c = Object.assign(document.createElement('canvas'), { width: n, height: 8 }), g = c.getContext('2d'), px = g.createImageData(n, 8);
    const step = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
    for (let i = 0; i < n * 8; i++) {
      const s = (((i % n) + 0.5) / n) * 2 - 1, groove = step(1, 0.84, Math.abs(s));
      const rgb = night ? [0.05, 0.145, 0.16].map((v) => v * (1 - 0.16 * s) * (0.66 + 0.34 * groove)) : [0.858, 0.918, 0.918].map((v) => v * (0.985 - 0.03 * s) * (0.93 + 0.07 * groove));
      px.data.set([...rgb.map((v) => Math.round(v * 255)), 255], i * 4);
    }
    g.putImageData(px, 0, 0);
    return c.toDataURL('image/png');
  }, night);
  writeFileSync(new URL(`../public/img/wall-${night ? 'dark' : 'light'}.png`, import.meta.url), Buffer.from(url.split(',')[1], 'base64'));
}
await browser.close();
