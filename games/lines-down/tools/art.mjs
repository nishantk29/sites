// Draws the pictures in public/art with the game's own painter: one for the front page, one for each level.
//   node tools/art.mjs            needs playwright and a Chromium with WebGL 2 (CHROMIUM_PATH picks one)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { solve, bait } from '../test/solve.js';
import { begin } from '../public/js/core/step.js';
import { LEVELS } from '../public/js/levels/index.js';

const pw = createRequire(import.meta.url)('playwright');
const PUB = path.join(path.dirname(fileURLToPath(import.meta.url)), '../public');
// level, how far along (tiles) or what the boss is doing, size, the post to set out from. bulb: seen inside a light bulb
const SHOTS = [
  { file: 'table', level: 0, x: 98, w: 880, h: 880, bulb: true },
  { file: 'low-terrace', level: 0, x: 104, w: 960, h: 540 }, { file: 'washing-day', level: 1, x: 40, w: 960, h: 540 },
  { file: 'mill-race', level: 2, x: 105, w: 960, h: 540 }, { file: 'the-bailiff', level: 3, boss: 'stuck', w: 960, h: 540, post: 2 },
  { file: 'ferry-cable', level: 4, x: 29, w: 960, h: 540 }, { file: 'cable-cars', level: 5, x: 34, w: 960, h: 540 },
  { file: 'under-the-bridge', level: 6, x: 33, w: 960, h: 540 }, { file: 'the-toll', level: 7, boss: 'gulp', w: 960, h: 540, post: 3 },
  { file: 'snow-fence', level: 8, x: 110.5, w: 960, h: 540 }, { file: 'hut-to-hut', level: 9, x: 86, w: 960, h: 540 },
  { file: 'whiteout', level: 10, x: 83, w: 960, h: 540 }, { file: 'the-auditor', level: 11, boss: 'look', w: 960, h: 540, post: 3 },
  { file: 'penstock', level: 12, x: 104, w: 960, h: 540 }, { file: 'turbine-hall', level: 13, x: 66, w: 960, h: 540 },
  { file: 'live-side', level: 14, x: 90, w: 960, h: 540 }, { file: 'the-collector', level: 15, boss: 'sweep', w: 960, h: 540, post: 2 },
];
const PAGE = `<!doctype html><canvas id="c"></canvas><script type="module">
import { LEVELS } from '/js/levels/index.js'; import { begin, step, clone, press } from '/js/core/step.js'; import { makeStage } from '/js/draw/stage.js';
const M = [{ right: true }, { right: true, jump: true }, {}, { jump: true }, { left: true }, { left: true, jump: true }, { right: true, swing: true }, { swing: true }].map(press);
window.shoot = ({ level, w, h, post = 0, moves, bulb }) => {
  const c = document.getElementById('c'), stage = makeStage(c, {}), L = LEVELS[level]; stage.size(w, h, 1, 0); stage.load(L);
  const s = begin(L, { post }); let was, n = 0; const all = moves.length * 8;
  for (const m of moves) for (let i = 0; i < 8; i++) { was = clone(s); step(L, s, M[m]); for (const e of s.events) stage.happen(e, s); if (++n === all || (n > all - 200 && n % 8 === 0)) stage.draw(s, was, 1, n / 60, 8); }
  if (!bulb) return c.toDataURL('image/webp', 0.82);
  // the front page: a lit bulb on its wire, with the hillside inside it
  const out = document.createElement('canvas'); out.width = 1200; out.height = 1000; const g = out.getContext('2d'), X = 600, Y = 590, R = 372;
  const wire = () => { g.beginPath(); g.moveTo(-20, 20); g.quadraticCurveTo(600, 190, 1220, 20); };
  const globe = () => { g.beginPath(); g.moveTo(X - 92, 232); g.bezierCurveTo(X - 96, 300, X - R, 330, X - R, Y); g.arc(X, Y, R, Math.PI, 0, true); g.bezierCurveTo(X + R, 330, X + 96, 300, X + 92, 232); g.closePath(); };
  const halo = g.createRadialGradient(X, Y - 20, R * 0.9, X, Y - 20, 428); halo.addColorStop(0, 'rgba(255,190,96,.5)'); halo.addColorStop(0.5, 'rgba(255,160,90,.1)'); halo.addColorStop(1, 'rgba(255,150,90,0)');
  g.fillStyle = halo; g.fillRect(0, 0, 1200, 1000);
  g.lineCap = 'round'; g.lineWidth = 13; const far = g.createLinearGradient(0, 0, 1200, 0); for (const [k, a] of [[0, 0], [0.2, 1], [0.8, 1], [1, 0]]) far.addColorStop(k, \`rgba(141,123,184,\${a})\`); g.strokeStyle = far; wire(); g.stroke();
  g.save(); globe(); g.clip(); g.drawImage(c, X - 440, 150, 880, 880); g.restore();
  g.lineWidth = 9; g.strokeStyle = '#FFE3AE'; globe(); g.stroke();
  g.lineWidth = 15; g.strokeStyle = 'rgba(255,244,226,.62)'; g.beginPath(); g.arc(X, Y, R - 42, Math.PI * 1.03, Math.PI * 1.24); g.stroke(); g.beginPath(); g.arc(X, Y, R - 42, Math.PI * 1.29, Math.PI * 1.32); g.stroke();
  g.fillStyle = '#5A4A86'; g.beginPath(); g.roundRect(X - 66, 84, 132, 74, 16); g.fill(); g.fillStyle = '#7A68AC'; for (const [y, w] of [[146, 208], [180, 208], [214, 208]]) { g.beginPath(); g.roundRect(X - w / 2, y, w, 27, 13); g.fill(); }
  return out.toDataURL('image/webp', 0.76);
};
window.ready = 1</script>`;
const TYPES = { js: 'text/javascript' };
const srv = http.createServer((q, r) => {
  if (q.url === '/') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(PAGE); }
  const f = path.join(PUB, q.url); if (!f.startsWith(PUB) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
}).listen(0);
const browser = await pw.chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
fs.mkdirSync(path.join(PUB, 'art'), { recursive: true });
const asked = process.argv.slice(2);
for (const s of SHOTS.filter((q) => !asked.length || asked.includes(q.file))) {
  const L = LEVELS[s.level], { moves } = solve(L, { from: begin(L, { post: s.post || 0 }), want: (q) => (s.boss ? q.boss.mode === s.boss : q.hero.x > s.x * 32), ...(s.boss ? { rate: bait(L) } : {}) });
  const page = await browser.newPage(); await page.goto(`http://localhost:${srv.address().port}/`); await page.waitForFunction('window.ready');
  const url = await page.evaluate((a) => window.shoot(a), { ...s, moves }), bytes = Buffer.from(url.split(',')[1], 'base64');
  fs.writeFileSync(path.join(PUB, 'art', `${s.file}.webp`), bytes); console.log(s.file, Math.round(bytes.length / 1024), 'KB'); await page.close();
}
await browser.close(); srv.close();
