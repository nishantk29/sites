// Writes public/art/<group>.webp and hero.webp. PW_DIR=<folder with playwright> node tools/art/build.mjs
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), out = path.join(here, '../../public/art');
const { chromium } = createRequire(path.join(process.env.PW_DIR || here, 'x.js'))('playwright');
const js = (await build({ entryPoints: [path.join(here, 'draw.js')], bundle: true, write: false, format: 'iife', minify: true })).outputFiles[0].text;
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setContent('<!doctype html><body>');
await page.addScriptTag({ content: js });
fs.mkdirSync(out, { recursive: true });
for (const name of ['hero', 'cars', 'phones', 'computers', 'tv', 'audio', 'dj', 'cameras', 'kitchen', 'cleaning', 'smarthome', 'networking', 'tools']) {
  const [w, h] = name === 'hero' ? [1280, 800] : [520, 390];
  const url = await page.evaluate(([n, x, y]) => window.draw(n, x, y), [name, w, h]);
  fs.writeFileSync(path.join(out, `${name}.webp`), Buffer.from(url.split(',')[1], 'base64'));
  console.log(name);
}
await browser.close();
