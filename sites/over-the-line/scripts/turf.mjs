// Draws the grass and the painted line that run down the page (public/turf/*.webp), as seen from standing height. Each tile
// repeats without a seam. Needs Playwright: PW_DIR=<folder with node_modules/playwright> node scripts/turf.mjs
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';

const { chromium } = createRequire(`${process.env.PW_DIR || process.cwd()}/`)('playwright');
const out = new URL('../public/turf/', import.meta.url);

function draw({ kind, ground, blade, paint }) {
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const W = kind === 'grass' ? 720 : 160, H = 720, canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = canvas.getContext('2d');
  const stroke = (x, y, long, wide, colour) => { // drawn again past each edge it crosses, so the tile has no seam
    const a = -Math.PI / 2 + (rnd() - 0.5) * 1.5, dx = Math.cos(a) * long, dy = Math.sin(a) * long, bend = (rnd() - 0.5) * long * 0.5;
    c.strokeStyle = colour; c.lineWidth = wide;
    for (const ox of kind === 'grass' ? [-W, 0, W] : [0]) for (const oy of [-H, 0, H]) { c.beginPath(); c.moveTo(x + ox, y + oy); c.quadraticCurveTo(x + ox + dx * 0.5 + bend, y + oy + dy * 0.5, x + ox + dx, y + oy + dy); c.stroke(); }
  };
  c.lineCap = 'round';
  if (kind === 'grass') {
    c.fillStyle = ground; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 8200; i++) stroke(rnd() * W, rnd() * H, 9 + rnd() * 18, 1.6 + rnd() * 1.6, `rgba(${blade[i % 3]},${0.16 + rnd() * 0.28})`);
  } else {
    const edge = 7;
    c.fillStyle = paint; c.fillRect(edge, 0, W - 2 * edge, H);
    for (let i = 0; i < 1800; i++) stroke(edge + (rnd() - 0.5) * 9 + (rnd() < 0.5 ? 0 : W - 2 * edge), rnd() * H, 5 + rnd() * 12, 2 + rnd() * 1.6, paint);
    c.globalCompositeOperation = 'destination-out'; // blades the paint missed
    for (let i = 0; i < 260; i++) stroke(rnd() * W, rnd() * H, 6 + rnd() * 12, 1.2 + rnd() * 1.3, `rgba(0,0,0,${0.2 + rnd() * 0.5})`);
  }
  return canvas.toDataURL('image/webp', kind === 'grass' ? 0.5 : 0.7);
}

const TILES = {
  'grass-light': { kind: 'grass', ground: '#186a3b', blade: ['58,146,92', '14,74,40', '92,172,112'] },
  'grass-dark': { kind: 'grass', ground: '#0d3f24', blade: ['30,96,58', '6,40,22', '50,118,76'] },
  'line-light': { kind: 'line', paint: '#f6fbf7' },
  'line-dark': { kind: 'line', paint: '#dfeae2' },
};
const browser = await chromium.launch(), page = await browser.newPage();
for (const [name, tile] of Object.entries(TILES)) {
  const bytes = Buffer.from((await page.evaluate(draw, tile)).split(',')[1], 'base64');
  writeFileSync(new URL(`${name}.webp`, out), bytes);
  console.log(name, Math.round(bytes.length / 1024), 'KB');
}
await browser.close();
