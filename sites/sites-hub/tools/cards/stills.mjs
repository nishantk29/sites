// node tools/cards/stills.mjs [site ...]: photographs each card's moving picture into sites/<name>/public/art/, for reduced
// motion and for browsers that don't draw it. Run build.mjs first. Needs Playwright (PW_DIR points at it if it is not here).
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const { chromium } = createRequire(process.env.PW_DIR ? `${process.env.PW_DIR}/` : import.meta.url)('playwright');
// the second to photograph, and whether the art has a dark look of its own, and the quality (thousands of tiles need less)
const SHOTS = { 'nyc-trains': [5.4, true, 0.4], reelmap: [1, true], battles: [9, false, 0.4], power: [1, false, 0.3], 'over-the-line': [8.5, true], 'phone-help': [1.62, true], 'health-care': [8.6, false, 0.86] };
const wanted = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SHOTS);

const server = http.createServer((ask, answer) => {
  const [, site, file] = ask.url.match(/^\/([a-z-]+)\/([a-z-]+\.js)$/) ?? [];
  answer.writeHead(200, { 'content-type': SHOTS[site] ? 'text/javascript' : 'text/html' });
  answer.end(SHOTS[site] ? fs.readFileSync(at(`../../../${site}/public/art/${file}`)) : '<!doctype html>');
}).listen(0);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const tab = await browser.newPage();
await tab.addInitScript(() => {
  // some of the art keeps its still when graphics are drawn in software, as they are here
  const get = WebGLRenderingContext.prototype.getParameter;
  WebGLRenderingContext.prototype.getParameter = function named(k) { return k === 37446 || k === 7937 ? 'a graphics card' : get.call(this, k); };
  // a clock the photographer turns by hand
  let now = 0, last = 0, queue = new Map();
  window.requestAnimationFrame = (f) => { queue.set(++last, f); return last; }; window.cancelAnimationFrame = (id) => queue.delete(id); performance.now = () => now;
  window.turnTo = (end) => { while (now < end) { now = Math.min(end, now + 34); const run = queue; queue = new Map(); run.forEach((f) => f(now)); } };
});
await tab.goto(`http://localhost:${server.address().port}/`);
// The small picture for the homepage's list is a close look at one thing, so that it is clear at the size of a thumb: the size it is
// drawn at, then the middle, the width and the height of the part to keep, all in those pixels, and how it ends (a ring, a fade, or as it is).
const LIST = { 'nyc-trains': { size: [200, 128, 3], keep: [100, 64, 200, 128], sign: true, second: 1 }, battles: { size: [300, 200, 4], keep: [150, 98, 166, 166], end: 'ring' }, power: { size: [330, 220, 4], keep: [165, 110, 206, 206], end: 'fade' }, 'over-the-line': { size: [420, 280, 3], keep: [222, 176, 176, 176], end: 'fade' } };

const shoot = (site, dark, seconds, quality, [w, h, dense], { keep = [w / 2, h / 2, w, h], end = '', sign = false } = {}) => tab.evaluate(async (o) => {
  document.documentElement.dataset.theme = o.dark ? 'dark' : 'light';
  const canvas = document.createElement('canvas'), show = (await import(`/${o.site}/card.js`)).mount(canvas, { dark: o.dark, sign: o.sign }), out = document.createElement('canvas');
  show.size(o.w, o.h, o.dense);
  if ((await show.start()) === false) throw new Error(`${o.site} did not draw`);
  turnTo(performance.now() + o.seconds * 1000);
  const [x, y, wide, high] = o.keep, k = canvas.width / o.w, c = out.getContext('2d'), across = Math.min(960, Math.round(wide * k));
  out.width = o.end || o.sign ? 360 : across; out.height = Math.round((out.width * high) / wide);
  c.imageSmoothingQuality = 'high';
  c.drawImage(canvas, (x - wide / 2) * k, (y - high / 2) * k, wide * k, high * k, 0, 0, out.width, out.height);
  if (o.end) {
    const r = out.width / 2, soft = c.createRadialGradient(r, r, 0, r, r, r);
    soft.addColorStop(o.end === 'ring' ? 0.985 : 0.72, '#000'); soft.addColorStop(1, 'transparent');
    c.globalCompositeOperation = 'destination-in'; c.fillStyle = soft; c.fillRect(0, 0, out.width, out.height);
  }
  if (o.quality < 0.5) { // thousands of small edges: sixteen steps of clear to solid look the same and halve the file
    const all = c.getImageData(0, 0, out.width, out.height), d = all.data;
    for (let i = 3; i < d.length; i += 4) d[i] = Math.round(d[i] / 17) * 17;
    c.putImageData(all, 0, 0);
  }
  show.destroy();
  return out.toDataURL('image/webp', o.quality);
}, { site, dark, seconds, quality, w, h, dense, keep, end, sign });
const save = (site, name, url) => { const file = at(`../../../${site}/public/art/${name}.webp`); fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64')); console.log(site, name, Math.round(fs.statSync(file).size / 1024), 'KB'); };

for (const site of wanted) {
  const [second, both, quality = 0.84] = SHOTS[site], list = LIST[site];
  for (const dark of both ? [false, true] : [true]) {
    const tail = both && dark ? '-dark' : '';
    save(site, `card${tail}`, await shoot(site, dark, second, quality, [600, 400, 2]));
    if (list) save(site, `list${tail}`, await shoot(site, dark, list.second ?? second, 0.8, list.size, list));
  }
}
// The other small pictures are the big ones without their empty margins, so that all ten come out the same size.
const trim = async (from, to) => {
  const url = await tab.evaluate(async (data) => {
    const img = new Image(); img.src = data; await img.decode();
    const all = document.createElement('canvas'), c = all.getContext('2d'); all.width = img.width; all.height = img.height; c.drawImage(img, 0, 0);
    const d = c.getImageData(0, 0, all.width, all.height).data; let [l, t, r, b] = [all.width, all.height, 0, 0];
    for (let y = 0; y < all.height; y++) for (let x = 0; x < all.width; x++) if (d[(y * all.width + x) * 4 + 3] > 16) { l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1); }
    const out = document.createElement('canvas'); out.width = 360; out.height = Math.round((360 * (b - t)) / (r - l));
    const o = out.getContext('2d'); o.imageSmoothingQuality = 'high'; o.drawImage(img, l, t, r - l, b - t, 0, 0, out.width, out.height);
    return out.toDataURL('image/webp', 0.84);
  }, `data:image/webp;base64,${fs.readFileSync(at(from)).toString('base64')}`);
  fs.writeFileSync(at(to), Buffer.from(url.split(',')[1], 'base64'));
};
for (const site of wanted.filter((s) => !LIST[s])) for (const tail of SHOTS[site][1] ? ['', '-dark'] : ['']) await trim(`../../../${site}/public/art/card${tail}.webp`, `../../../${site}/public/art/list${tail}.webp`);
for (const thing of ['receipts', 'gamenight']) await trim(`../../public/art/${thing}.webp`, `../../public/art/${thing}-list.webp`); // from tools/stage/stills.mjs
await browser.close(); server.close();
