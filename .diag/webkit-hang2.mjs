// TEMPORARY: hub's page sequence in WebKit, many times, against a served copy of the page (no request interception), one variant per job.
import fs from 'node:fs'; import net from 'node:net'; import path from 'node:path'; import { spawn, execSync } from 'node:child_process'; import { createRequire } from 'node:module';
const ROOT = process.cwd(); const pw = createRequire(process.env.PW_DIR + '/')('playwright');
const variant = process.env.VARIANT || 'base'; const N = +(process.env.N || 400); const src = 'games/hub'; const dst = 'games/_hubx';
execSync(`rm -rf ${dst} && mkdir ${dst} && cp -r ${src}/public ${src}/src ${src}/wrangler.jsonc ${dst}/ && cp ${src}/package.json ${dst}/ 2>/dev/null || true`, { cwd: ROOT });
const idx = path.join(ROOT, dst, 'public/index.html'); let html = fs.readFileSync(idx, 'utf8');
const fixes = {
  base: (h) => h,
  'no-preload': (h) => h.replace(/<link rel="preload"[^>]*>/g, ''),
  'no-sw-listener': (h) => h.replace(/<script>if\('serviceWorker'in navigator\).*?<\/script>/s, ''),
};
fs.writeFileSync(idx, fixes[variant](html)); console.log('variant', variant, 'differs from the page:', fixes[variant](html) !== html);
const freePort = () => new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });
const port = await freePort();
const child = spawn('npx', ['wrangler', 'dev', '--local', '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', String(await freePort())], { cwd: path.join(ROOT, dst), stdio: 'ignore', detached: true });
const base = `http://127.0.0.1:${port}`;
for (let i = 0; i < 160; i++) { try { await fetch(base + '/'); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }
const browser = await pw.webkit.launch(); const seq = ['/', '/help', '/credits', '/nope-404', '/', '/', '/'];
let hangs = 0, loads = 0; const where = {}; const t0 = Date.now();
for (let n = 0; n < N; n++) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: n % 2 ? 'dark' : 'light', serviceWorkers: 'block' }); const page = await ctx.newPage();
  for (let k = 0; k < seq.length; k++) {
    loads++; let err = null; await page.goto(base + seq[k], { waitUntil: 'load', timeout: 6000 }).catch((e) => { err = e; });
    if (err) { hangs++; where[`${k}:${seq[k]}`] = (where[`${k}:${seq[k]}`] || 0) + 1; console.log(`hang #${hangs} at context ${n} step ${k} ${seq[k]} ${n % 2 ? 'dark' : 'light'}`, await page.evaluate(() => document.readyState).catch(() => '?')); }
    await page.mouse.move(0, 0);
  }
  await ctx.close();
}
console.log(`RESULT ${variant}: ${hangs} hangs in ${loads} loads (${((Date.now() - t0) / 1000).toFixed(0)}s)`, JSON.stringify(where));
await browser.close(); try { process.kill(-child.pid); } catch {} process.exit(0);
