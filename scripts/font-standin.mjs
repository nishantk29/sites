#!/usr/bin/env node
// Prints a stand-in for a font of ours: Arial, stretched to the same width and height, so the page is laid out at its final
// size before the font arrives and nothing moves when it does. Run it when a game or site gets a new font.
//   PW_DIR=/path/with/node_modules node scripts/font-standin.mjs <font.woff2> "<stand-in name>" [weight=400] [range="400 900"] [size-adjust=100%] ["sample text"]
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const SAMPLE = 'How to play. Set up the game and pass the phone to the next player. Who is at the table? Everyone answers in turn, then you vote.';
const ARIAL = (bold) => (bold ? 'local("Arial Bold"),local("Arial-BoldMT"),local("Liberation Sans Bold")' : 'local("Arial"),local("ArialMT"),local("Liberation Sans")');
const pct = (n) => `${Math.round(n * 1000) / 10}%`;

export async function standin(page, { file, name, weight = 400, range = '400 900', adjust = '100%', sample = SAMPLE }) {
  const src = `url(data:font/woff2;base64,${fs.readFileSync(file).toString('base64')})`;
  const bold = weight >= 600;
  const m = await page.evaluate(async ({ src, arial, weight, adjust, sample }) => {
    const add = async (family, source, extra) => { const f = new FontFace(family, source, extra); await f.load(); document.fonts.add(f); };
    await add('ours', src, { weight: '100 900', sizeAdjust: adjust });
    await add('arial-here', arial, { weight: '100 900' });
    const c = document.createElement('canvas').getContext('2d');
    const read = (family) => { c.font = `${weight} 200px ${family}`; const t = c.measureText(sample); return [t.width, t.fontBoundingBoxAscent / 200, t.fontBoundingBoxDescent / 200]; };
    return [read('ours'), read('arial-here')];
  }, { src, arial: ARIAL(bold), weight, adjust, sample });
  const scale = m[0][0] / m[1][0];
  return `@font-face{font-family:"${name}";font-weight:${range};src:${ARIAL(bold)};size-adjust:${pct(scale)};ascent-override:${pct(m[0][1] / scale)};descent-override:${pct(m[0][2] / scale)};line-gap-override:0%}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [file, name, weight = '400', range, adjust, sample] = process.argv.slice(2);
  if (!file || !name) { console.error('usage: node scripts/font-standin.mjs <font.woff2> "<stand-in name>" [weight] [range] [size-adjust] ["sample text"]'); process.exit(1); }
  const { chromium } = createRequire(`${process.env.PW_DIR || process.cwd()}/`)('playwright');
  const browser = await chromium.launch();
  console.log(await standin(await browser.newPage(), { file, name, weight: Number(weight), range, adjust, sample }));
  await browser.close();
}
