// For the browser tests: Playwright, if there is one (PW_DIR, else this machine's copy), and the stamped app on a local port.
import http from 'node:http';
import { createRequire } from 'node:module';
import { readFileSync, existsSync, mkdtempSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { stampAssets } from '../../../scripts/stamp-assets.mjs';

const PW = process.env.PW_DIR || '/Users/nishantkumar/Documents/AI-Projects/wt-adopt-mafia';
export let pw = null;
try { pw = createRequire(PW + '/')('playwright'); } catch { /* the browser tests skip and say so */ }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff2': 'font/woff2' };

export function serveApp() {
  const out = join(mkdtempSync(join(tmpdir(), 'arcade-')), 'public');
  stampAssets(resolve('.'), { out, name: 'arcade' });
  const server = http.createServer((req, res) => {
    const p = new URL(req.url, 'http://x').pathname;
    const f = [p, p + '.html', p + '/index.html'].map((x) => join(out, x)).find((x) => existsSync(x) && !x.endsWith('/') && /\.[a-z0-9]+$/.test(x));
    const file = f || join(out, '404.html');
    res.writeHead(f ? 200 : 404, { 'content-type': TYPES[extname(file)] || 'text/plain', 'cache-control': 'no-cache' });
    res.end(readFileSync(file));
  }).listen(0);
  return { base: `http://localhost:${server.address().port}`, close: () => server.close() };
}
