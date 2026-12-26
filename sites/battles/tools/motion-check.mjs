// Checks for a battle's movement, the same for every battle. Not part of `npm test` (it needs a browser and ffmpeg).
//
//   PW_DIR=<folder with playwright> node tools/motion-check.mjs record <base-url> <slug> <out-dir> <phone|laptop> <t0> <t1> [fps]
//       Steps the page's clock one frame at a time (so the picture is exactly what the page draws, however slow this
//       machine is), seeks the battle to each moment, saves a JPEG of the picture per frame and encodes <out-dir>.mp4.
//   PW_DIR=... node tools/motion-check.mjs verts <base-url> <slug> [t,t,...]
//       Counts the vertices of the instanced draws (figures, props, flags, smoke; not the ground) in one frame, in the main
//       picture and in the shadow pass, at the default camera and zoomed right out. Software GL time is no guide to a phone; this number is.
//   PW_DIR=... node tools/motion-check.mjs cost <base-url> <slug> <t0> <t1> [slowdown]
//       Plays that stretch in real time at phone size on a processor slowed down (4 times unless told otherwise) and prints how
//       long the page's own script takes per frame. A phone has about 16 ms for everything; keep the middle under 6 and the
//       95th under 12. It says nothing about the graphics chip: for that, count passes, pieces and texture uploads.
//   PW_DIR=... node tools/motion-check.mjs ready <base-url> <slug> [slowdown]
//       Plays the seconds in which the close-up is made ready, on the same slowed processor, and prints the longest frames.
//       One far longer than the rest is a freeze the reader sees: the maker needs another `yield` there (engine/parts.js).
//   node tools/motion-check.mjs change <frames-dir> [fps]
//       Frame-to-frame change over a recording. A jump on one frame is a pop; a run of them is a camera move.
//
// Needs: playwright (PW_DIR), ffmpeg on the path. Chromium is run on software GL with the clock stubbed.
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const [cmd, ...args] = process.argv.slice(2);
const SIZES = { phone: [390, 844], laptop: [1280, 800] };
const LAUNCH = { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] };

// Replace requestAnimationFrame and performance.now with a clock the script steps by hand.
const STEPPED = () => {
  window.__q = []; window.__now = 1000;
  window.requestAnimationFrame = (cb) => window.__q.push(cb);
  performance.now = () => window.__now;
  window.__step = (n, ms) => { for (let i = 0; i < n; i++) { window.__now += ms; for (const cb of window.__q.splice(0)) cb(window.__now); } };
};
// The slider moves in tenths of a second, which makes a film stutter, so go through the player and only pause with the slider.
const seek = (page, t) => page.evaluate((t) => { if (window.battle && !window.battle.playing) return window.battle.seek(t); const s = document.getElementById('scrub'); s.value = String(t); s.dispatchEvent(new Event('input', { bubbles: true })); }, t);
const open = async (chromium, base, slug, [w, h]) => {
  const browser = await chromium.launch(LAUNCH);
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: process.env.SCHEME || 'light', deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('page error:', String(e).slice(0, 300)));
  await page.addInitScript(STEPPED);
  await page.goto(`${base}/${slug}/`, { waitUntil: 'load' });
  await page.waitForTimeout(700);
  await page.evaluate(() => window.__step(10, 100));
  return { browser, page };
};
const playwright = () => createRequire((process.env.PW_DIR || process.cwd()) + '/')('playwright').chromium;

async function record([base, slug, out, size, t0, t1, fps = '24']) {
  mkdirSync(out, { recursive: true });
  const { browser, page } = await open(playwright(), base, slug, SIZES[size]);
  const dt = 1 / Number(fps), n = Math.round((Number(t1) - Number(t0)) * Number(fps));
  // Let the camera settle on the chapter first, a little way before the clip starts.
  await seek(page, Number(t0) - 0.1);
  await page.evaluate(() => window.__step(80, 50));
  const started = Date.now();
  for (let i = 0; i < n; i++) {
    await seek(page, Number(t0) + i * dt);
    await page.evaluate((ms) => { window.__step(1, ms); window.scrollTo(0, 0); }, dt * 1000);
    await page.locator('#stage').screenshot({ path: `${out}/f${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 82 });
  }
  await browser.close();
  console.log(`${n} frames in ${((Date.now() - started) / 1000).toFixed(0)} s`);
  // yuv420p wants even sides.
  const mp4 = `${out}.mp4`;
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', fps, '-i', `${out}/f%04d.jpg`, '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-preset', 'medium', '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4]);
  console.log(r.status === 0 ? `wrote ${mp4}` : `ffmpeg failed: ${r.stderr}`);
}

// Opens a battle at phone size on a slowed processor, playing from t0, and keeps how long the page's own script takes in each frame.
async function timed(base, slug, t0, slowdown) {
  const browser = await playwright().launch(LAUNCH), ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
  page.on('pageerror', (e) => console.log('page error:', String(e).slice(0, 300)));
  // Every callback of one frame is given the same time stamp, so they add up under it.
  await page.addInitScript(() => {
    const ask = window.requestAnimationFrame.bind(window); window.__cost = new Map();
    window.requestAnimationFrame = (cb) => ask((now) => { const a = performance.now(); cb(now); window.__cost.set(now, (window.__cost.get(now) || 0) + performance.now() - a); });
  });
  await page.goto(`${base}/${slug}/`, { waitUntil: 'load' }); await page.waitForTimeout(700);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(slowdown) });
  await page.evaluate((t) => { const s = document.getElementById('speed'); s.value = '1'; s.dispatchEvent(new Event('change')); window.battle.seek(t); }, Number(t0) - 1);
  await page.waitForTimeout(1500);
  await page.evaluate(() => { window.__cost.clear(); window.battle.setPlaying(true); });
  return { browser, page };
}

async function ready([base, slug, slowdown = '4']) {
  const { MOMENT } = await import(`../public/js/${slug}/battle.js`), { browser, page } = await timed(base, slug, MOMENT.from - 7, slowdown);
  await page.waitForFunction((t) => window.battle.t >= t || !window.battle.playing, MOMENT.from - 0.5, { timeout: 60000, polling: 250 });
  const all = (await page.evaluate(() => [...window.__cost.values()])).sort((a, b) => b - a);
  await browser.close();
  console.log(`${slug}, the seven seconds before its close-up, processor ${slowdown}x slower: ${all.length} frames, longest ${all.slice(0, 5).map((ms) => ms.toFixed(0)).join(', ')} ms, middle ${all[all.length >> 1]?.toFixed(1)} ms`);
}

async function cost([base, slug, t0, t1, slowdown = '4']) {
  const { browser, page } = await timed(base, slug, t0, slowdown);
  await page.waitForFunction((t) => window.battle.t >= t || !window.battle.playing, Number(t1), { timeout: 180000, polling: 250 });
  const all = (await page.evaluate(() => [...window.__cost.values()])).sort((a, b) => a - b), at = (q) => all[Math.min(all.length - 1, Math.floor(all.length * q))]?.toFixed(1);
  await browser.close();
  console.log(`${slug} ${t0} to ${t1} s, processor ${slowdown}x slower: ${all.length} frames, script per frame: middle ${at(0.5)} ms, 95th ${at(0.95)} ms, worst ${at(1)} ms`);
}

async function verts([base, slug, when = '10,50,80']) {
  const chromium = playwright(), out = [];
  for (const t of when.split(',').map(Number)) for (const whole of [false, true]) {
    const { browser, page } = await open(chromium, base, slug, SIZES.phone);
    await page.evaluate(() => {
      window.__v = { shadow: 0, main: 0 }; let fb = null;
      const P = WebGL2RenderingContext.prototype, bind = P.bindFramebuffer, draw = P.drawArraysInstanced;
      P.bindFramebuffer = function (target, f) { fb = f; return bind.call(this, target, f); };
      const count = (n) => { window.__v[fb ? 'shadow' : 'main'] += n; };
      P.drawArraysInstanced = function (m, first, n, inst) { count(n * inst); return draw.call(this, m, first, n, inst); };
    });
    await seek(page, t);
    if (whole) await page.evaluate(() => { document.getElementById('follow')?.click(); const c = window.battle?.cam; if (c) c.dist = Math.max(c.dist, 170); });
    await page.evaluate(() => window.__step(80, 50));
    const v = await page.evaluate(() => { window.__v.shadow = window.__v.main = 0; window.__step(1, 16); return window.__v; });
    await browser.close();
    out.push(`${String(t).padStart(4)} s ${whole ? 'zoomed out ' : 'chapter shot'}  main ${(v.main / 1000).toFixed(0)}k + shadow ${(v.shadow / 1000).toFixed(0)}k = ${((v.main + v.shadow) / 1000).toFixed(0)}k`);
  }
  console.log(out.join('\n'));
}

function change([dir, fps = '24']) {
  const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-framerate', fps, '-i', `${dir}/f%04d.jpg`, '-vf', 'tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-', '-f', 'null', '-'], { encoding: 'utf8' });
  const diffs = [...r.stdout.matchAll(/YAVG=([\d.]+)/g)].map((m) => Number(m[1])).slice(1);
  if (!diffs.length) return console.log('no frames read', r.stderr);
  const sorted = [...diffs].sort((a, b) => a - b), median = sorted[Math.floor(sorted.length / 2)], p95 = sorted[Math.floor(sorted.length * 0.95)];
  const spikes = diffs.map((d, i) => [i, d]).filter(([, d]) => d > 3 * median + 1);
  // Runs of neighbouring frames are a camera move; a lone one is a pop.
  const runs = []; for (const [i] of spikes) { const last = runs[runs.length - 1]; if (last && i - last[1] <= 1) last[1] = i; else runs.push([i, i]); }
  console.log(`frames ${diffs.length + 1}, change per frame: median ${median.toFixed(2)}, 95th percentile ${p95.toFixed(2)}, max ${sorted[sorted.length - 1].toFixed(2)}`);
  console.log(runs.length ? 'jumps: ' + runs.map(([a, b]) => (a === b ? `a lone frame at ${a} (a pop)` : `frames ${a} to ${b} (a camera move)`)).join('; ') : 'no jumps');
}

const run = { record, verts, cost, ready, change }[cmd];
if (!run) { console.log('usage: record | verts | cost | ready | change (see the top of this file)'); process.exit(1); }
await run(args);
