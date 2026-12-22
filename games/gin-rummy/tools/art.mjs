// Draws public/art/table.webp. Needs esbuild and three (tools/stage in sites/sites-hub has both): PW_DIR=<playwright> node tools/art.mjs
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const stage = createRequire(at('../../../sites/sites-hub/tools/stage/package.json'));
const { build } = stage('esbuild');
const { chromium } = createRequire(process.env.PW_DIR ? `${process.env.PW_DIR}/` : import.meta.url)('playwright');
const js = (await build({ entryPoints: [at('./art-scene.js')], bundle: true, write: false, format: 'iife', nodePaths: [at('../../../sites/sites-hub/tools/stage/node_modules')] })).outputFiles[0].text;
const font = fs.readFileSync(at('../public/fonts/geist-var.woff2')).toString('base64');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const tab = await browser.newPage();
await tab.setContent(`<style>@font-face{font-family:Geist;src:url(data:font/woff2;base64,${font});font-weight:100 900}</style><canvas></canvas>`);
await tab.addScriptTag({ content: js });
const url = await tab.evaluate(() => window.shoot());
fs.mkdirSync(at('../public/art'), { recursive: true });
fs.writeFileSync(at('../public/art/table.webp'), Buffer.from(url.split(',')[1], 'base64'));
const spread = await tab.evaluate(() => window.shootSpread());
fs.writeFileSync(at('../public/art/spread.webp'), Buffer.from(spread.split(',')[1], 'base64'));
await browser.close();
