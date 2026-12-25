// Draws the pictures in public/art with the game's own painter: one for the front page, one for each floor. The
// computer player (test/bot.mjs) polishes the floor up to the moment the picture is taken.
//   node tools/art.mjs [names]     needs playwright and a Chromium with WebGL 2 (CHROMIUM_PATH picks one)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const pw = createRequire(import.meta.url)('playwright');
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), PUB = path.join(ROOT, 'public');
// floor, how much of it shines, how wide the view is (in tiles), and what to look at: a cleaner with the star of
// the floor close by, or a spot on the plan
const SHOTS = [
  { file: 'table', floor: 'long-gallery', star: 'armour', done: 0.55, wide: 7.5, w: 880, h: 640, frame: true },
  { file: 'cloakroom', star: 'armour', done: 0.6, wide: 9.5 }, { file: 'long-gallery', star: 'armour', done: 0.5, wide: 10 }, { file: 'marble-hall', star: 'bust', done: 0.35, wide: 9.5 }, { file: 'moths', star: 'moths', done: 0.4, wide: 9.5 }, { file: 'bones', star: 'skeleton', done: 0.6, wide: 10 },
  { file: 'clocks', star: 'wax', done: 0.5, wide: 10 }, { file: 'map-room', star: 'armour', done: 0.5, wide: 10 }, { file: 'ceramics', star: 'armour', done: 0.45, wide: 9.5 }, { file: 'egypt', star: 'cat', done: 0.5, wide: 10 }, { file: 'ships', star: 'armour', done: 0.5, wide: 10 },
  { file: 'mirrors', star: 'bust', done: 0.5, wide: 10 }, { file: 'whale', done: 0.5, wide: 15, at: [10, 6.2] }, { file: 'lab', star: 'moths', done: 0.5, wide: 10 }, { file: 'stores', star: 'cat', done: 0.5, wide: 11 }, { file: 'opening-time', star: 'guest', done: 0.75, wide: 11 },
];
const PAGE = `<!doctype html><canvas id="c"></canvas><script type="module">
import { PLANS, find } from '/js/floors/index.js'; import { begin, step, clone, place } from '/js/core/step.js'; import { makeStage } from '/js/draw/stage.js'; import { makeBot } from '/test/bot.mjs';
window.shoot = ({ file, floor = file, star, done, wide, at, w = 640, h = 400, frame }) => {
  const c = document.getElementById('c'), stage = makeStage(c, {}), f = PLANS[find(floor)]; stage.load(f);
  const s = begin(f, { cleaners: 2, seed: 5 }), bots = s.cleaners.map((q) => makeBot(f, q.n)); let was, n = 0, extra = 0; const total = s.left;
  // stop at the first good moment: enough shine, both cleaners up and about, and the star of the floor close to one
  const kin = s.exhibits.filter((e) => e.kind === star), pairs = () => s.cleaners.flatMap((q) => kin.filter((e) => !e.sleep && !e.cover).map((e) => { const a = place(f, q), b = place(f, e); return { far: Math.hypot(a.x - b.x, a.y - b.y), at: [(a.x + b.x) / 2, (a.y + b.y) / 2] }; })).sort((a, b) => a.far - b.far);
  const good = () => 1 - s.left / total >= done && s.cleaners.every((q) => q.state === 'free' && q.d >= 0) && !s.locked && (at || (pairs()[0]?.far < 3.6 && pairs()[0].far > 1.7) || extra++ > 1200);
  stage.size(1920, 1200, 1, { left: 0, right: 0, top: 0, bottom: 0 });
  while (s.state === 'play') { was = clone(s); step(f, s, bots.map((b) => b(s))); for (const e of s.events) stage.happen(e, s); n++; if (good()) break; if (n % 30 === 0) stage.draw(s, was, 1, n / 60, 30); }
  for (let k = 0; k < 6; k++) stage.draw(s, was, 1, n / 60, 5);
  const p = at || (pairs()[0]?.far < 6 ? pairs()[0].at : (({ x, y }) => [x, y])(place(f, s.cleaners[0]))), a = stage.aim(p[0] - wide / 2, p[1]), b = stage.aim(p[0] + wide / 2, p[1]), m = stage.aim(...p);
  const cw = Math.min(1920, (b[0] - a[0]) * 1920), ch = cw * h / w, k = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), x = k(m[0] * 1920 - cw / 2, 0, 1920 - cw), y = k(m[1] * 1200 - ch * 0.56, 0, 1200 - ch);
  const out = document.createElement('canvas'), g = out.getContext('2d'); g.imageSmoothingQuality = 'high';
  if (!frame) { out.width = w; out.height = h; g.drawImage(c, x, y, cw, ch, 0, 0, w, h); return out.toDataURL('image/webp', 0.8); }
  // the front page: the museum as a painting on its own wall, in a gilt frame under a picture light
  out.width = 1200; out.height = 1000; const X = 160, Y = 214, L = 62;
  const edge = (d, tones) => { // four mitred sides, each lit from above
    const [x0, y0, x1, y1] = [X - d[0], Y - d[0], X + w + d[0], Y + h + d[0]], [a0, b0, a1, b1] = [X - d[1], Y - d[1], X + w + d[1], Y + h + d[1]];
    [[x0, y0, x1, y0, a1, b0, a0, b0], [x1, y0, x1, y1, a1, b1, a1, b0], [x1, y1, x0, y1, a0, b1, a1, b1], [x0, y1, x0, y0, a0, b0, a0, b1]].forEach((q, i) => { g.fillStyle = tones[i]; g.beginPath(); g.moveTo(q[0], q[1]); for (let j = 2; j < 8; j += 2) g.lineTo(q[j], q[j + 1]); g.closePath(); g.fill(); });
  };
  g.fillStyle = 'rgba(4,16,13,.42)'; g.beginPath(); g.moveTo(X - L, Y - L + 26); g.lineTo(X + w + L + 22, Y - L + 26); g.lineTo(X + w + L + 22, Y + h + L + 34); g.lineTo(X - L + 14, Y + h + L + 34); g.closePath(); g.fill();
  edge([L, 44], ['#F3D58B', '#C08F3C', '#8F6527', '#D9B05A']); edge([44, 22], ['#A97A30', '#8A6026', '#E3BC68', '#96692A']); edge([22, 8], ['#F7E0A2', '#CFA04A', '#A87B31', '#E4BE6C']); edge([8, 0], ['#3B2A12', '#4A3516', '#6B4D20', '#3B2A12']);
  g.drawImage(c, x, y, cw, ch, X, Y, w, h);
  g.strokeStyle = '#B98A3A'; g.lineWidth = 13; g.lineCap = 'round'; g.beginPath(); g.moveTo(600, 156); g.bezierCurveTo(600, 96, 600, 66, 600, 60); g.stroke();
  g.fillStyle = '#E4BE6C'; g.beginPath(); g.roundRect(372, 40, 456, 40, 20); g.fill(); g.fillStyle = '#FFF1C4'; g.beginPath(); g.roundRect(388, 66, 424, 12, 6); g.fill();
  g.fillStyle = '#D9B05A'; g.beginPath(); g.roundRect(520, Y + h + 12, 160, 40, 5); g.fill(); g.fillStyle = '#5A3F17'; for (const [d, q] of [[24, 92], [34, 58]]) g.fillRect(600 - q / 2, Y + h + d, q, 4);
  return out.toDataURL('image/webp', 0.8);
};
window.ready = 1</script>`;
const srv = http.createServer((q, r) => {
  if (q.url === '/') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(PAGE); }
  // the computer player asks for the rules by their place in the repository
  const f = path.join(q.url.startsWith('/test/') || q.url.startsWith('/public/') ? ROOT : PUB, q.url); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': /js$/.test(f) ? 'text/javascript' : 'application/octet-stream' }); r.end(fs.readFileSync(f));
}).listen(0);
const browser = await pw.chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
fs.mkdirSync(path.join(PUB, 'art'), { recursive: true });
const asked = process.argv.slice(2);
for (const s of SHOTS.filter((q) => !asked.length || asked.includes(q.file))) {
  const page = await browser.newPage(); page.on('pageerror', (e) => console.log(s.file, e.message)); await page.goto(`http://localhost:${srv.address().port}/`); await page.waitForFunction('window.ready');
  const url = await page.evaluate((a) => window.shoot(a), s), bytes = Buffer.from(url.split(',')[1], 'base64');
  fs.writeFileSync(path.join(PUB, 'art', `${s.file}.webp`), bytes); console.log(s.file, Math.round(bytes.length / 1024), 'KB'); await page.close();
}
await browser.close(); srv.close();
