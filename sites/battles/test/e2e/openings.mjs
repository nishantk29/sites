// Takes each battle's first frame, exactly as the page draws it: what stands in the picture's place until the moving one is
// there (public/openings/<slug>.webp, and <slug>-small.webp for a phone). One wide picture serves every screen, because the
// camera keeps its height of view and a narrower stage only shows less at the sides.
// Run after a battle's art or opening shot changes: PW_DIR=<folder with playwright> node test/e2e/openings.mjs [slug ...]
// Serve public/ first on port 8788 (for example: cd public && python3 -m http.server 8788).
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { BATTLES } from '../../battles.mjs';
const { chromium } = createRequire((process.env.PW_DIR || process.cwd()) + '/')('playwright');

const base = process.env.BASE || 'http://localhost:8788/', only = process.argv.slice(2);
const out = new URL('../../public/openings/', import.meta.url);
mkdirSync(out, { recursive: true });
const SIZES = [['', 1280, 0.6], ['-small', 800, 0.55]];

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const { slug } of BATTLES.filter((b) => b.ready && (!only.length || only.includes(b.slug)))) {
  // Wide enough for the picture; held at the shape of the widest stage, a small phone's.
  const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
  // Time stands still, so the camera has not begun to move.
  await page.addInitScript(() => { const next = requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => next(() => f(1000)); });
  await page.goto(base + slug + '/');
  await page.addStyleTag({ content: '#stage { position: fixed !important; inset: 0 auto auto 0 !important; z-index: 99 !important; width: 1280px !important; height: 712px !important; max-height: none !important; } #stage > :not(canvas) { visibility: hidden !important; } #field { transition: none !important; }' });
  await page.waitForSelector('#stage.is-drawn');
  await page.waitForTimeout(5000); // the finer figures take the plain ones' places
  const png = await page.locator('#field').screenshot({ type: 'png' });
  for (const [name, width, quality] of SIZES) {
    // The browser makes the WebP, so the site needs no picture library.
    const webp = await page.evaluate(async ([data, w, q]) => {
      const picture = new Image();
      picture.src = 'data:image/png;base64,' + data;
      await picture.decode();
      const sheet = Object.assign(document.createElement('canvas'), { width: w, height: Math.round(w * 712 / 1280) }), to = sheet.getContext('2d');
      to.imageSmoothingQuality = 'high';
      to.drawImage(picture, 0, 0, sheet.width, sheet.height);
      return sheet.toDataURL('image/webp', q).split(',')[1];
    }, [png.toString('base64'), width, quality]);
    writeFileSync(new URL(`${slug}${name}.webp`, out), Buffer.from(webp, 'base64'));
  }
  console.log(`wrote public/openings/${slug}.webp`);
  await page.close();
}
await browser.close();
