// Draws the front page's picture: node render.mjs <out folder> [frames] [scale]. Needs ../../film's three.js (npm ci there) and Chromium.
import { build } from 'esbuild';
import { chromium } from 'playwright';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const at = (p) => fileURLToPath(new URL(p, import.meta.url)), [out, frames = 48, scale = 1, which = ''] = process.argv.slice(2);
const js = (await build({ entryPoints: [at('./draw.js')], bundle: true, write: false, format: 'iife', nodePaths: [at('../../film/node_modules')] })).outputFiles[0].text;
const jobs = [['tall', { kind: 'tall', W: 1170 }], ['tall-lit', { kind: 'tall', W: 1170, lit: true }], ['wide', { kind: 'wide', W: 2200 }], ['wide-lit', { kind: 'wide', W: 2200, lit: true }], ...['make', 'move', 'keep', 'pay', 'run'].map((kind) => [kind, { kind, W: 1100, lit: true }]), ...['make', 'up', 'carry', 'down', 'deliver', 'use'].map((k) => [`stop-${k}`, { kind: `stop-${k}`, W: 640, lit: true }]), ['rotor', { kind: 'tall', W: 240, only: 'rotor' }]].filter(([n]) => !which || which.split(',').includes(n));
fs.mkdirSync(out, { recursive: true });
await Promise.all([0, 1].map(async (k) => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [name, job] of jobs.filter((_, i) => i % 2 === k)) {
    const p = await b.newPage(); p.on('pageerror', (e) => console.log(name, e.message)); await p.setContent('<body></body>'); await p.addScriptTag({ content: js });
    const t = Date.now(), r = await p.evaluate((j) => window.draw(j), { ...job, W: job.only ? job.W : Math.round(job.W * scale), frames: +frames });
    fs.writeFileSync(`${out}/${name}.png`, Buffer.from(r.png.split(',')[1], 'base64')); if (r.points) fs.writeFileSync(`${out}/${name}.json`, JSON.stringify({ size: [r.W, r.H], span: r.span, ...r.points }));
    console.log(name, r.W, r.H, Date.now() - t, 'ms'); await p.close();
  }
  await b.close();
}));
