// TEMPORARY diagnosis of the no-resting-shadow timeouts (removed before the fix is merged). Mirrors that script's start-up and page loads,
// keeps the wrangler log, and says what is still pending when a page does not reach `load`.
import fs from 'node:fs'; import net from 'node:net'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const ROOT = process.cwd(); const pw = createRequire(process.env.PW_DIR + '/')('playwright');
const [si, sn] = (process.env.SHARD || '0/1').split('/').map(Number); const LIMIT = +(process.env.APPS || 4);
const all = fs.readdirSync(path.join(ROOT, 'games')).map((g) => `games/${g}`).filter((a) => fs.existsSync(path.join(ROOT, a, 'wrangler.jsonc')));
const todo = all.filter((_, i) => i % sn === si).slice(0, LIMIT);
const t0 = Date.now(); const T = () => ((Date.now() - t0) / 1000).toFixed(1).padStart(6);
const freePort = () => new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });
const browsers = { chromium: await pw.chromium.launch(), webkit: await pw.webkit.launch() };
let bad = 0;
for (const app of todo) {
  const port = await freePort(); const logf = `/tmp/wr-${path.basename(app)}.log`; const out = fs.openSync(logf, 'w');
  const child = spawn('npx', ['wrangler', 'dev', '--local', '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', String(await freePort())], { cwd: path.join(ROOT, app), stdio: ['ignore', out, out], detached: true });
  const base = `http://127.0.0.1:${port}`; const s0 = Date.now();
  for (let i = 0; i < 160; i++) { try { await fetch(base + '/'); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }
  console.log(T(), app, `server answered / after ${Date.now() - s0}ms`);
  for (const engine of ['chromium', 'webkit']) for (const [w, h, scheme] of [[390, 844, 'light'], [1280, 800, 'dark']]) {
    const ctx = await browsers[engine].newContext({ viewport: { width: w, height: h }, colorScheme: scheme, serviceWorkers: 'block' }); const page = await ctx.newPage();
    const pend = new Map(); const cons = [];
    page.on('request', (r) => pend.set(r, Date.now())); page.on('requestfinished', (r) => pend.delete(r)); page.on('requestfailed', (r) => pend.delete(r));
    page.on('console', (m) => cons.push(m.type() + ': ' + m.text().slice(0, 160))); page.on('pageerror', (e) => cons.push('pageerror: ' + String(e.message).slice(0, 160)));
    for (const route of ['/', '/help', '/credits', '/nope-404', '/']) {
      const a = Date.now(); let err = null; pend.clear(); cons.length = 0;
      await page.goto(base + route, { waitUntil: 'load', timeout: 30000 }).catch((e) => { err = e; });
      const ms = Date.now() - a;
      if (ms > 3000 || err) {
        bad++; console.log(T(), `SLOW ${app} ${engine} ${w} ${scheme} ${route} ${ms}ms ${err ? 'TIMEOUT' : ''}`);
        if (err) {
          console.log('   pending:', [...pend].map(([r, t]) => `${r.method()} ${r.url().replace(base, '')} (${Date.now() - t}ms)`).join(' | ') || 'none');
          console.log('   readyState:', await page.evaluate(() => document.readyState).catch((e) => 'eval failed ' + e.message.split('\n')[0]));
          console.log('   unfinished resources:', await page.evaluate(() => performance.getEntriesByType('resource').filter((e) => !e.responseEnd).map((e) => e.name)).catch(() => 'n/a'));
          const probe = Date.now(); const r = await fetch(base + route, { signal: AbortSignal.timeout(8000) }).then((x) => x.status).catch((e) => e.name);
          console.log(`   node fetch of the same page: ${r} in ${Date.now() - probe}ms`);
        }
        if (cons.length) console.log('   console:', cons.slice(0, 8).join(' || '));
      } else if (route === '/' ) console.log(T(), `ok ${app} ${engine} ${w} ${scheme} ${route} ${ms}ms`);
    }
    await ctx.close();
  }
  try { process.kill(-child.pid); } catch {}
  const log = fs.readFileSync(logf, 'utf8'); if (bad) console.log(`--- wrangler log ${app} (${log.length} chars, last 40 lines)\n` + log.split('\n').slice(-40).join('\n'));
}
await browsers.chromium.close(); await browsers.webkit.close(); console.log(T(), 'done, slow or timed-out loads:', bad); process.exit(0);
