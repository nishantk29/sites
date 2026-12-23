// TEMPORARY: hunts the WebKit page that never reaches `load`. Replays the real script's page sequence many times per variant.
import fs from 'node:fs'; import net from 'node:net'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const ROOT = process.cwd(); const pw = createRequire(process.env.PW_DIR + '/')('playwright');
const app = process.env.APP || 'games/hub'; const N = +(process.env.N || 40);
const freePort = () => new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });
const port = await freePort();
const child = spawn('npx', ['wrangler', 'dev', '--local', '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', String(await freePort())], { cwd: path.join(ROOT, app), stdio: 'ignore', detached: true });
const base = `http://127.0.0.1:${port}`;
for (let i = 0; i < 160; i++) { try { await fetch(base + '/'); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }
const engine = process.env.ENGINE || 'webkit'; const browser = await pw[engine].launch();
const variants = {
  base: null,
  'no-preload': (html) => html.replace(/<link rel="preload"[^>]*>/g, ''),
  'no-load-listener': (html) => html.replace(/<script>if\('serviceWorker'in navigator\).*?<\/script>/s, ''),
  'no-module-script': (html) => html.replace(/<script type="module" src="\/pwa-install.js"><\/script>/, ''),
  'no-hero-priority': (html) => html.replace(/ fetchpriority="high"/g, ''),
};
const seq = ['/', '/help', '/credits', '/nope-404', '/', '/', '/'];
for (const [name, fix] of Object.entries(variants)) {
  let hangs = 0, loads = 0; const where = {};
  for (let n = 0; n < N; n++) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'dark', serviceWorkers: 'block' });
    if (fix) await ctx.route('**/*', async (route) => { const r = route.request(); if (r.resourceType() !== 'document') return route.continue(); const res = await route.fetch(); const body = await res.text(); route.fulfill({ response: res, body: fix(body) }); });
    const page = await ctx.newPage();
    for (let k = 0; k < seq.length; k++) {
      loads++;
      let err = null; await page.goto(base + seq[k], { waitUntil: 'load', timeout: 6000 }).catch((e) => { err = e; });
      if (err) {
        hangs++; where[`${k}:${seq[k]}`] = (where[`${k}:${seq[k]}`] || 0) + 1;
        if (hangs === 1) console.log(`  first hang in ${name}:`, await page.evaluate(() => JSON.stringify({ rs: document.readyState, fonts: document.fonts.status, imgs: [...document.images].map((i) => [i.currentSrc.split('/').pop(), i.complete]), pend: performance.getEntriesByType('resource').filter((e) => !e.responseEnd).map((e) => e.name) })).catch((e) => 'eval failed'));
      }
      await page.mouse.move(0, 0); await page.waitForTimeout(250);
    }
    await ctx.close();
  }
  console.log(`${app} ${engine} ${name}: ${hangs} hangs in ${loads} loads`, JSON.stringify(where));
}
await browser.close(); try { process.kill(-child.pid); } catch {} process.exit(0);
