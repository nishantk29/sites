// node tools/cards/stills.mjs [site ...]: photographs each card's moving picture into sites/<name>/public/art/, for reduced
// motion and for browsers that don't draw it. Run build.mjs first. Needs Playwright (PW_DIR points at it if it is not here).
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const { chromium } = createRequire(process.env.PW_DIR ? `${process.env.PW_DIR}/` : import.meta.url)('playwright');
// the second to photograph, and whether the art has a dark look of its own, and the quality (thousands of tiles need less)
const SHOTS = { 'nyc-trains': [5.4, true, 0.5], reelmap: [1, true], battles: [9, false, 0.5], power: [1, false, 0.6], 'over-the-line': [8.5, true], 'phone-help': [1.62, true], 'health-care': [8.6, false, 0.86] };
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
for (const site of wanted) for (const dark of SHOTS[site][1] ? [false, true] : [true]) {
  const url = await tab.evaluate(async ([name, night, seconds, quality]) => {
    document.documentElement.dataset.theme = night ? 'dark' : 'light';
    const canvas = document.createElement('canvas'), show = (await import(`/${name}/card.js`)).mount(canvas, { dark: night }), out = document.createElement('canvas');
    show.size(1024, 683, 1);
    if ((await show.start()) === false) throw new Error(`${name} did not draw`);
    turnTo(performance.now() + seconds * 1000);
    out.width = 720; out.height = 480; out.getContext('2d').drawImage(canvas, 0, 0, 720, 480); // the clear parts make a file heavy, so no larger than it is shown
    show.destroy();
    return out.toDataURL('image/webp', quality);
  }, [site, dark, SHOTS[site][0], SHOTS[site][2] ?? 0.84]);
  const file = at(`../../../${site}/public/art/card${dark && SHOTS[site][1] ? '-dark' : ''}.webp`);
  fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
  console.log(site, dark ? 'dark' : 'light', Math.round(fs.statSync(file).size / 1024), 'KB');
}
await browser.close(); server.close();
