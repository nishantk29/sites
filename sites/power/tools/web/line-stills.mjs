// node tools/web/line-stills.mjs: photographs each part of the front page's line into public/img/filings/, light and dark, for
// browsers that don't draw it. Needs Playwright (PW_DIR points at it if it is not here).
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const { chromium } = createRequire(process.env.PW_DIR ? `${process.env.PW_DIR}/` : import.meta.url)('playwright');
const server = http.createServer((ask, answer) => {
  const file = /^\/js\/filings(-scene)?\.js$/.test(ask.url) && at(`../../public${ask.url}`);
  answer.writeHead(200, { 'content-type': file ? 'text/javascript' : 'text/html' });
  answer.end(file ? fs.readFileSync(file) : '<!doctype html>');
}).listen(0);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const tab = await browser.newPage();
await tab.goto(`http://localhost:${server.address().port}/`);
for (const name of ['magnet', 'cables', 'dial', 'meter', 'switch', 'socket']) for (const day of [1, 0]) {
  const url = await tab.evaluate(async ([only, day]) => {
    const { plate } = await import('/js/filings.js'), big = document.createElement('canvas'), out = document.createElement('canvas');
    const art = plate(big, { only, loose: true, slowToo: true, thin: 0.8, shape: [2.75, 2.75] });
    art.size(500, 500, 2); art.draw({ time: 3, angle: 0.5, disc: 0.8, day });
    out.width = out.height = 500; out.getContext('2d').drawImage(big, 0, 0, 500, 500);
    return out.toDataURL('image/webp', 0.6);
  }, [name, day]);
  const file = at(`../../public/img/filings/${name}-${day ? 'light' : 'dark'}.webp`);
  fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
  console.log(name, day ? 'light' : 'dark', Math.round(fs.statSync(file).size / 1024), 'KB');
}
await browser.close(); server.close();
