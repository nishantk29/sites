// Draws the pictures in public/art with the game's own painter: one for the front page, one for each lock.
//   node tools/art.mjs [names]            needs playwright and a Chromium with WebGL 2 (CHROMIUM_PATH picks one)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { play } from '../test/bot.mjs';
import { LOCKS } from '../public/js/locks/index.js';

const pw = createRequire(import.meta.url)('playwright');
const PUB = path.join(path.dirname(fileURLToPath(import.meta.url)), '../public');
// the file, the lock, and the second the test player had reached. hole: seen through a keyhole, for the front page
const SHOTS = [
  { file: 'table', id: 'levers', t: 8, w: 1100, h: 1000, hole: true },
  { id: 'latch', t: 20 }, { id: 'levers', t: 8 }, { id: 'warded', t: 20 }, { id: 'pins', t: 8 }, { id: 'wheel', t: 20 }, { id: 'padlock', t: 36 },
  { id: 'timelock', t: 20 }, { id: 'box', t: 20 }, { id: 'letters', t: 8 }, { id: 'magnet', t: 8 }, { id: 'skeleton', t: 20 }, { id: 'master', t: 52 },
].map((q) => ({ file: q.id, w: 960, h: 720, ...q }));
const PAGE = `<!doctype html><style>@font-face{font-family:Geist;src:url(/fonts/geist-var.woff2);font-weight:100 900}</style><canvas id="c"></canvas><script type="module">
import { LOCKS } from '/js/locks/index.js'; import { read } from '/js/core/logic.js'; import { begin, step } from '/js/core/step.js'; import { makeStage } from '/js/draw/stage.js';
await document.fonts.load("700 100px Geist");
window.shoot = ({ id, w, h, taken, hole }) => {
  const c = document.getElementById('c'), stage = makeStage(c, {}), p = read(LOCKS.find((l) => l.id === id)); stage.size(w, h, 1); stage.load(p); stage.shadows(2048, true);
  const s = begin(p, { pins: 5 }); let was; const all = taken.length;
  taken.forEach((k, i) => { was = { x: s.odo.x, y: s.odo.y }; step(p, s, k); for (const e of s.events) stage.happen(e, s); if (i === all - 1 || (i > all - 150 && i % 8 === 0)) stage.draw(s, was, 1, i / 60, 8); });
  if (!hole) return c.toDataURL('image/webp', 0.8);
  // the front page: the lock seen through its own keyhole
  const out = document.createElement('canvas'); out.width = 1200; out.height = 1000; const g = out.getContext('2d'), X = 600, Y = 400, R = 330;
  const shape = (n) => { const a = 0.98, r = R + n; g.beginPath(); g.arc(X, Y, r, Math.PI / 2 + a, Math.PI / 2 - a); g.lineTo(X + 330 + n * 1.2, 930 + n * 0.8); g.quadraticCurveTo(X, 960 + n, X - 330 - n * 1.2, 930 + n * 0.8); g.closePath(); };
  shape(40); g.fillStyle = '#7A5316'; g.fill(); shape(36); g.fillStyle = '#E0AC48'; g.fill(); shape(14); g.fillStyle = '#A6731F'; g.fill(); shape(8); g.fillStyle = '#F7D78C'; g.fill();
  g.save(); shape(0); g.clip(); g.drawImage(c, 50, -10); g.restore();
  return out.toDataURL('image/webp', 0.82);
};
window.ready = 1</script>`;
const srv = http.createServer((q, r) => {
  if (q.url === '/') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(PAGE); }
  const f = path.join(PUB, q.url); if (!f.startsWith(PUB) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(fs.readFileSync(f));
}).listen(0);
const browser = await pw.chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
fs.mkdirSync(path.join(PUB, 'art'), { recursive: true });
const asked = process.argv.slice(2);
for (const q of SHOTS.filter((s) => !asked.length || asked.includes(s.file))) {
  const taken = [], n = LOCKS.findIndex((l) => l.id === q.id) + 1; play(n, { each: (s, h) => taken.push({ ...h }) >= (process.env.AT || q.t) * 60 });
  const page = await browser.newPage(); await page.goto(`http://localhost:${srv.address().port}/`); await page.waitForFunction('window.ready');
  const url = await page.evaluate((a) => window.shoot(a), { ...q, taken }), bytes = Buffer.from(url.split(',')[1], 'base64');
  fs.writeFileSync(path.join(process.env.OUT || path.join(PUB, 'art'), `${q.file}.webp`), bytes); console.log(q.file, Math.round(bytes.length / 1024), 'KB'); await page.close();
}
await browser.close(); srv.close();
