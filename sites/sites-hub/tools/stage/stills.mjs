// node tools/stage/stills.mjs: photographs each thing on the stage into public/art/, for browsers that don't draw it.
// Needs Playwright (PW_DIR points at it if it is not installed here) and a Chromium.
import { build } from 'esbuild';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const { chromium } = createRequire(process.env.PW_DIR ? `${process.env.PW_DIR}/` : import.meta.url)('playwright');
const page = fs.readFileSync(at('../../public/index.html'), 'utf8');
const sections = [...page.matchAll(/<section class="site [^>]*id="([a-z]+)"[^>]*>/g)];
const bundle = await build({ entryPoints: [at('./src/still.js')], bundle: true, format: 'iife', write: false, nodePaths: [at('./node_modules')] });
const font = (file, name) => `@font-face{font-family:"${name}";src:url(data:font/woff2;base64,${fs.readFileSync(at(`../../public/fonts/${file}`)).toString('base64')})}`;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const tab = await browser.newPage({ viewport: { width: 600, height: 450 }, deviceScaleFactor: 2 });
await tab.setContent(`<html data-theme="light"><style>${font('young-serif-400.woff2', 'Young Serif')}${font('familjen-grotesk-var.woff2', 'Familjen Grotesk')}body{margin:0}canvas{display:block;width:600px;height:450px}</style><canvas id="stage"></canvas>${sections.map((m) => `${m[0]}</section>`).join('')}</html>`);
await tab.addScriptTag({ content: bundle.outputFiles[0].text });
await tab.evaluate(async () => { window.studio = await window.studio; });
fs.mkdirSync(at('../../public/art'), { recursive: true });
for (const [tag, name] of sections) {
  if (tag.includes('data-art')) continue; // that site's own drawing is its still (card.json)
  const url = await tab.evaluate((n) => { window.studio.shoot(n); return document.getElementById('stage').toDataURL('image/webp', 0.86); }, name);
  fs.writeFileSync(at(`../../public/art/${name}.webp`), Buffer.from(url.split(',')[1], 'base64'));
  console.log(name, Math.round(fs.statSync(at(`../../public/art/${name}.webp`)).size / 1024), 'KB');
}
await browser.close();
