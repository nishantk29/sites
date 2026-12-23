// Draws public/art/table.webp: the hub's gloss studio (games/hub/tools/art) photographing this game's own pieces.
// Needs esbuild and three (sites/sites-hub/tools/stage has both): PW_DIR=<folder with playwright> node tools/art.mjs
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const stage = at('../../../sites/sites-hub/tools/stage/');
const { build } = createRequire(`${stage}package.json`)('esbuild');
const { chromium } = createRequire(process.env.PW_DIR ? `${process.env.PW_DIR}/` : import.meta.url)('playwright');
const js = (await build({ entryPoints: [at('../../hub/tools/art/draw.js')], bundle: true, write: false, format: 'iife', nodePaths: [`${stage}node_modules`] })).outputFiles[0].text;
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setContent('<!doctype html><body>');
await page.addScriptTag({ content: js });
const url = await page.evaluate(() => window.draw('heartsTable', 1200, 1000, '#d3202f'));
fs.mkdirSync(at('../public/art'), { recursive: true });
fs.writeFileSync(at('../public/art/table.webp'), Buffer.from(url.split(',')[1], 'base64'));
await browser.close();
