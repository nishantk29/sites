// Draws the pictures in public/art with the game's own painter: one for the front page, one for each track, one for each
// cart. The races in them were driven by core/bot.js.
//   node tools/art.mjs [names]            needs playwright and a Chromium with WebGL 2 (CHROMIUM_PATH picks one)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { CARTS } from '../public/js/core/carts.js';

const pw = createRequire(import.meta.url)('playwright');
const PUB = path.join(path.dirname(fileURLToPath(import.meta.url)), '../public');
const front = { turn: 2.6, back: 5.2, high: 1.6, look: 1.2, past: 6, zoom: 0.15 };
// the file, the track, the second it is taken, which place in the race it looks at, and where the camera stands
const SHOTS = [
  { file: 'table', id: 'crescent', at: 12, place: 1, w: 1200, h: 1000, pose: { ...front, zoom: 0.5, look: 1.35 } },
  { id: 'dairy', at: 12 }, { id: 'market', at: 24 }, { id: 'crescent', at: 12 }, { id: 'canal', at: 10, place: 1 }, { id: 'yard', at: 6 }, { id: 'hill', at: 24 }, { id: 'roof', at: 12 }, { id: 'icehouse', at: 6 }, { id: 'under', at: 12 }, { id: 'tram', at: 30 }, { id: 'pier', at: 6 }, { id: 'ring', at: 12 },
].map((q) => ({ file: q.id, w: 960, h: 600, place: 2, pose: front, ...q }));
for (const [i, c] of CARTS.entries()) SHOTS.push({ file: `cart-${c.id}`, id: 'pier', at: 9, until: 70, cart: i, w: 640, h: 480, pose: { turn: 2.35, back: 3.7, high: 1.35, look: 0.85, past: 3, zoom: 0.35 } });
const PAGE = `<!doctype html><canvas id="c"></canvas><script type="module">
import { TRACKS, find } from '/js/tracks/index.js'; import { makeTrack } from '/js/core/track.js'; import { begin, step, clone } from '/js/core/step.js'; import { makeBot } from '/js/core/bot.js'; import { makeStage } from '/js/draw/stage.js';
window.shoot = ({ id, at, until = 1e9, place, cart, w, h, pose }) => {
  const c = document.getElementById('c'), stage = makeStage(c, {}), T = makeTrack(TRACKS[find(id)]); stage.load(T); stage.size(w, h, 1, 0); stage.shadows(2048, true);
  const s = begin(T, { kinds: cart == null ? [1, 0, 4, 3, 5, 2] : [cart] }), bots = s.carts.map((_, n) => makeBot(T, n, { skill: 0.9, seed: 3 + n * 17 })); let was; const all = 210 + at * 60;
  for (let i = 0; i < all; i++) { was = clone(s); const me = cart == null ? s.order[place] : 0; step(T, s, bots.map((b) => b(s))); for (const e of s.events) stage.happen(e, s, me); if (i > all - 50 && i % 6 === 0 || i === all - 1) stage.draw(s, was, 1, i / 60, 6, me, { pose }); if (s.carts[me].gone > until) { for (let k = 0; k < 6; k++) stage.draw(s, was, 1, i / 60, 6, me, { pose }); break; } }
  return c.toDataURL('image/webp', 0.82);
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
  const page = await browser.newPage(); page.on('pageerror', (e) => console.log(e.message)); await page.goto(`http://localhost:${srv.address().port}/`); await page.waitForFunction('window.ready');
  const url = await page.evaluate((a) => window.shoot(a), q), bytes = Buffer.from(url.split(',')[1], 'base64');
  fs.writeFileSync(path.join(PUB, 'art', `${q.file}.webp`), bytes); console.log(q.file, Math.round(bytes.length / 1024), 'KB'); await page.close();
}
await browser.close(); srv.close();
