// Draws the pictures in public/art with the game's own painter: one for the front page, one for each level.
//   node tools/art.mjs [names]            needs playwright and a Chromium with WebGL 2 (CHROMIUM_PATH picks one)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { stroll } from '../test/solve.js';
import { LEVELS } from '../public/js/levels/index.js';

const pw = createRequire(import.meta.url)('playwright');
const PUB = path.join(path.dirname(fileURLToPath(import.meta.url)), '../public');
// the file, the level, and how far along it (metres). watch: seen inside a pocket watch, for the front page
const SHOTS = [
  { file: 'table', id: 'roofs', x: 170, w: 1380, h: 920, watch: true },
  { id: 'observatory', x: 6 }, { id: 'roofs', x: 66 }, { id: 'bakers', x: 160 }, { id: 'dock', x: 60 }, { id: 'trams', x: 274 }, { id: 'bell', x: 53 },
  { id: 'aqueduct', x: 109 }, { id: 'rush', x: 36 }, { id: 'exchange', x: 36 }, { id: 'glasshouse', x: 60 }, { id: 'works', x: 76 }, { id: 'noon', x: 268 },
].map((q) => ({ file: q.id, w: 960, h: 540, ...q }));
const PAGE = `<!doctype html><canvas id="c"></canvas><script type="module">
import { LEVELS } from '/js/levels/index.js'; import { begin, step, clone, press } from '/js/core/step.js'; import { makeStage } from '/js/draw/stage.js';
window.shoot = ({ id, w, h, taken, watch }) => {
  const c = document.getElementById('c'), stage = makeStage(c, {}), L = LEVELS.find((l) => l.id === id); stage.size(w, h, 1); stage.load(L); stage.shadows(2048, true);
  const s = begin(L); let was; const all = taken.length;
  taken.forEach((k, i) => { was = clone(s); step(L, s, press({ jump: !!(k & 1), tuck: !!(k & 2) })); for (const e of s.events) stage.happen(e, s); if (i === all - 1 || (i > all - 150 && i % 8 === 0)) stage.draw(s, was, 1, i / 60, 8); });
  if (!watch) return c.toDataURL('image/webp', 0.8);
  // the front page: the city inside a pocket watch
  const out = document.createElement('canvas'); out.width = 1200; out.height = 1000; const g = out.getContext('2d'), X = 600, Y = 552, R = 396, ring = (r, wide, col) => { g.lineWidth = wide; g.strokeStyle = col; g.beginPath(); g.arc(X, Y, r, 0, 7); g.stroke(); };
  g.lineWidth = 24; g.strokeStyle = '#C98F2E'; g.beginPath(); g.arc(X, 62, 44, 0, 7); g.stroke(); g.fillStyle = '#E0AC48'; g.beginPath(); g.roundRect(X - 42, 92, 84, 64, 12); g.fill(); g.fillStyle = '#C98F2E'; for (let i = 0; i < 6; i++) g.fillRect(X - 36 + i * 13, 98, 5, 40);
  g.save(); g.beginPath(); g.arc(X, Y, R, 0, 7); g.clip(); g.drawImage(c, 20, 84); g.restore();
  ring(R - 26, 60, 'rgba(255,246,224,.93)'); ring(R + 14, 26, '#E0AC48'); ring(R + 27, 5, '#F7D78C'); ring(R, 4, '#A6731F');
  for (let i = 0; i < 60; i++) { g.save(); g.translate(X, Y); g.rotate(i * Math.PI / 30); g.fillStyle = '#1E2B42'; const big = i % 5 === 0; g.fillRect(big ? -5 : -2, -(R - 8), big ? 10 : 4, big ? 38 : 16); g.restore(); }
  return out.toDataURL('image/webp', 0.8);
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
  const { taken } = stroll(LEVELS.find((l) => l.id === q.id), { leans: true, until: q.x });
  const page = await browser.newPage(); await page.goto(`http://localhost:${srv.address().port}/`); await page.waitForFunction('window.ready');
  const url = await page.evaluate((a) => window.shoot(a), { ...q, taken }), bytes = Buffer.from(url.split(',')[1], 'base64');
  fs.writeFileSync(path.join(PUB, 'art', `${q.file}.webp`), bytes); console.log(q.file, Math.round(bytes.length / 1024), 'KB'); await page.close();
}
await browser.close(); srv.close();
