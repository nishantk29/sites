// Starts every game and site the way the browser checks need them (used by scripts/theme-toggle.test.mjs and by hand for
// screenshots): games and static sites are served from public/ on 127.0.0.1; the Worker-rendered sites (Manuals, Policy
// Receipts, Reelmap) run under `wrangler dev --local`. Each app is { id, kind, base, pages, stop() }.
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };

// What to open per app: the home, plus a deeper page where one exists. Pages are paths.
export const EXTRA = {
  'sites/promise-tracker': ['/zohran-mamdani/'],
  'sites/reelmap': ['/search?q=dune'],
  'sites/manuals': ['/search?q=flx4'],
  'sites/nyc-trains': ['/help'],
  'sites/power': ['/cost/'],
  'sites/sites-hub': ['/help/'],
  'sites/watch-next': ['/help/'],
};
export const DYNAMIC = ['sites/manuals', 'sites/promise-tracker', 'sites/reelmap'];

const free = () => new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });

function serveStatic(root) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      let f = path.join(root, p);
      if (!f.startsWith(root) || !fs.existsSync(f)) f = fs.existsSync(f + '.html') ? f + '.html' : null;
      if (!f || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('not found'); }
      res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(res);
    }).listen(0, '127.0.0.1', () => resolve(srv));
  });
}

async function startWrangler(app) {
  const cwd = path.join(ROOT, app);
  const pkg = JSON.parse(fs.readFileSync(path.join(cwd, 'package.json'), 'utf8'));
  if (pkg.scripts?.build) execFileSync('npm', ['run', 'build'], { cwd, stdio: 'ignore' });
  const port = await free();
  const child = spawn('npx', ['wrangler', 'dev', '--local', '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', String(await free())], { cwd, stdio: 'ignore', detached: true });
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 160; i++) {
    try { const r = await fetch(base + '/'); if (r.status < 500) return { base, stop: () => { try { process.kill(-child.pid); } catch {} } }; } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  try { process.kill(-child.pid); } catch {}
  throw new Error(`wrangler dev did not start for ${app}`);
}

export function listApps() {
  const out = [];
  for (const group of ['games', 'sites']) {
    for (const n of fs.readdirSync(path.join(ROOT, group)).sort()) {
      const app = `${group}/${n}`;
      if (fs.existsSync(path.join(ROOT, app, 'public/index.html')) || DYNAMIC.includes(app)) out.push(app);
    }
  }
  return out;
}

export async function startApps({ only = null, dynamic = true } = {}) {
  const apps = [];
  for (const app of listApps()) {
    if (only && !only.includes(app)) continue;
    const dyn = DYNAMIC.includes(app);
    if (dyn && !dynamic) continue;
    try {
      if (dyn) { const s = await startWrangler(app); apps.push({ id: app, kind: 'site', base: s.base, pages: ['/', ...(EXTRA[app] || [])], stop: s.stop }); }
      else {
        const srv = await serveStatic(path.join(ROOT, app, 'public'));
        apps.push({ id: app, kind: app.startsWith('games/') ? 'game' : 'site', base: `http://127.0.0.1:${srv.address().port}`, pages: ['/', ...(EXTRA[app] || [])], stop: () => srv.close() });
      }
    } catch (e) { console.log(`skipped ${app}: ${e.message}`); }
  }
  return apps;
}
