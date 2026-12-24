// Takes the home page's stills: each battle's picture at its last moment, wide and square, and a strip of it for the
// opening. Run it after a picture changes, with the site served: SITE=http://localhost:8140 node test/e2e/plates.mjs [slug]
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { PLATES } from '../../public/js/plates.js';

const site = process.env.SITE ?? 'http://localhost:8140', only = process.argv[2];
const out = (name) => new URL(`../../public/plates/${name}.webp`, import.meta.url);
// How far across the square picture each strip is cut.
const CUT = { cannae: 0.5, 'red-cliffs': 0.5, agincourt: 0.5, panipat: 0.7, malta: 0.62, austerlitz: 0.42, ayacucho: 0.5, gettysburg: 0.5, adwa: 0.5, midway: 0.5 };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage(); await page.goto(`${site}/help/`);
for (const [slug, [name, end]] of Object.entries(PLATES).filter(([slug]) => !only || slug === only)) {
  const [wide, square, strip] = await page.evaluate(async ({ name, end, cut }) => {
    const make = (await import(`/js/plates/${name}.js`))[name];
    const draw = (width, height, dpr) => { const c = document.createElement('canvas'); const art = make(c, { width, height, dpr }); art.frame(end); return c; };
    const save = (c, q) => c.toDataURL('image/webp', q).split(',')[1];
    const a = draw(1600, 600, 1), b = draw(430, 430, 2), s = document.createElement('canvas'); s.width = 360; s.height = 640;
    const h = b.height * 0.86, w = h * 360 / 640, x = Math.max(0, Math.min(b.width - w, b.width * cut - w / 2)); s.getContext('2d').drawImage(b, x, 0, w, h, 0, 0, 360, 640);
    return [save(a, 0.66), save(b, 0.68), save(s, 0.72)];
  }, { name, end, cut: CUT[slug] });
  writeFileSync(out(`${slug}-wide`), Buffer.from(wide, 'base64')); writeFileSync(out(slug), Buffer.from(square, 'base64')); writeFileSync(out(`${slug}-strip`), Buffer.from(strip, 'base64'));
  console.log(slug, wide.length * 0.75 | 0, square.length * 0.75 | 0, strip.length * 0.75 | 0);
}
await browser.close();
