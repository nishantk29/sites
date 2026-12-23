// Renders the film. node render.mjs still <view> <t,t,...> <spp> <outPrefix> [scale]   one PNG per time
//                   node render.mjs film  <view> <spp> <outDir> [from] [to]           lossless chunks, one per second
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '../../../..');
const { webkit } = createRequire(path.join(root, 'package.json'))('playwright');
export const SIZE = { wide: [1440, 810], tall: [896, 1120] };
const FF = process.env.FFMPEG || 'ffmpeg', TYPES = { '.html': 'text/html', '.js': 'text/javascript' };
let sink = null;
const srv = http.createServer((q, r) => {
  if (q.method === 'POST') { const c = []; q.on('data', (d) => c.push(d)); q.on('end', async () => { await sink(Buffer.concat(c)); r.end('ok'); }); return; }
  const f = path.join(here, q.url.startsWith('/node_modules/') ? '' : 'src', decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(here) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', TYPES[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(r);
});
const ff = (args) => { const p = spawn(FF, ['-v', 'error', '-y', ...args], { stdio: ['pipe', 'inherit', 'inherit'] }); p.done = new Promise((res, rej) => p.on('close', (c) => (c ? rej(new Error('ffmpeg ' + c)) : res()))); return p; };

export async function open(view, scale = 1) {
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port, b = await webkit.launch(), p = await b.newPage();
  p.on('console', (m) => console.log('[page]', m.text())); p.on('pageerror', (e) => console.log('[error]', e.message)); await p.goto(`http://127.0.0.1:${port}/index.html`); await p.waitForFunction(() => window.film);
  const [w, h] = SIZE[view].map((v) => Math.round(v * scale / 2) * 2); await p.evaluate(([w, h]) => window.film.open(w, h), [w, h]);
  return { p, w, h, frame: (t, spp, o = {}) => p.evaluate(([t, v, s, o]) => window.film.frame(t, v, s, o, '/px'), [t, view, spp, o]), close: async () => { await b.close(); srv.close(); } };
}
const [mode, view, ...a] = process.argv.slice(2);
if (mode === 'still') {
  const [ts, spp, out, scale] = a, F = await open(view, +scale || 1);
  for (const t of ts.split(',').map(Number)) { const name = `${out}${t}.png`; sink = async (d) => { const f = ff(['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${F.w}x${F.h}`, '-i', '-', '-vf', 'vflip', '-frames:v', '1', '-pix_fmt', 'rgb24', name]); f.stdin.end(d); await f.done; }; const ms = await F.frame(t, +spp, JSON.parse(process.env.OPT || '{}')); console.log(name, Math.round(ms), 'ms'); }
  await F.close();
} else if (mode === 'film') {
  const [spp, dir, from, to] = a, F = await open(view, +process.env.SCALE || 1); fs.mkdirSync(dir, { recursive: true }); const { DUR, FPS } = await F.p.evaluate(() => ({ DUR: window.film.shots.DUR, FPS: window.film.shots.FPS })); const t0 = Date.now();
  for (let s = +from || 0; s < (+to || DUR); s++) { // a chunk per second, so a stop half way loses little
    const name = path.join(dir, `${view}-${String(s).padStart(2, '0')}.mkv`); if (fs.existsSync(name)) continue; const f = ff(['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${F.w}x${F.h}`, '-r', String(FPS), '-i', '-', '-vf', 'vflip', '-c:v', 'libx264', '-preset', 'veryfast', '-qp', '6', '-pix_fmt', 'yuv444p', '-f', 'matroska', name + '.part']);
    sink = (d) => new Promise((r) => f.stdin.write(d, r)); for (let i = 0; i < FPS; i++) await F.frame(s + i / FPS, +spp); f.stdin.end(); await f.done; fs.renameSync(name + '.part', name); console.log(name, ((Date.now() - t0) / 60000).toFixed(1), 'min');
  }
  await F.close();
}
process.exit(0);
