// Takes the still pictures of the sign (public/img/sign-*.webp) shown where WebGL is missing. The sign stands alone on a clear
// ground, so the wall of the page shows round it. Run after changing src/client/marquee.ts:
// PW_DIR=<folder with node_modules/playwright> node scripts/sign-stills.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('..', import.meta.url));
const { chromium } = createRequire(`${process.env.PW_DIR || root}/`)('playwright');
const { outputFiles } = await build({ entryPoints: [`${root}/src/client/marquee.ts`], bundle: true, format: 'iife', globalName: 'M', write: false });
const font = readFileSync(`${root}/public/fonts/big-shoulders-latin-var.woff2`).toString('base64');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [name, w, h] of [['sign', 390, 184], ['sign-wide', 1000, 340]]) for (const look of ['light', 'dark']) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  await page.setContent(`<style>@font-face{font-family:"Big Shoulders";font-weight:100 900;src:url(data:font/woff2;base64,${font})}body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas></canvas>`);
  await page.addScriptTag({ content: outputFiles[0].text });
  const url = await page.evaluate(async (night) => {
    // The pictures are drawn in software here, which the page itself refuses.
    const get = WebGLRenderingContext.prototype.getParameter;
    WebGLRenderingContext.prototype.getParameter = function (k) { return k === 37446 || k === 7937 ? 'stills' : get.call(this, k); };
    await document.fonts.load('800 40px "Big Shoulders"');
    const canvas = document.querySelector('canvas');
    window.M.marquee(canvas, { night, still: true, alone: true, lines: ['Now showing', 'worldwide'], services: 4 }).resize();
    return canvas.toDataURL('image/webp', 0.86);
  }, look === 'dark');
  writeFileSync(`${root}/public/img/${name}-${look}.webp`, Buffer.from(url.split(',')[1], 'base64'));
  await page.close();
}
await browser.close();
