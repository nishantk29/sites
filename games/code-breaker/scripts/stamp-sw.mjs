// Stamps public/sw.js: VERSION is a content hash of every precached file, PRECACHE lists them all.
// usage: node scripts/stamp-sw.mjs          (rewrites public/sw.js)
// test/pwa.test.js recomputes this and fails when sw.js is stale, so a changed file can never ship under an old cache name.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const SKIP = new Set(['sw.js', '_headers', '404.html']);
export function precacheList(dir = 'public') {
  const out = [];
  const walk = (d) => { for (const f of fs.readdirSync(d).sort()) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else out.push('/' + path.relative(dir, p).split(path.sep).join('/')); } };
  walk(dir);
  return out.filter((u) => !SKIP.has(u.slice(1))).map((u) => (u === '/index.html' ? '/' : u));
}
export function versionOf(list, dir = 'public') {
  const h = crypto.createHash('sha256');
  for (const u of list) { h.update(u); h.update(fs.readFileSync(path.join(dir, u === '/' ? 'index.html' : u.slice(1)))); }
  return h.digest('hex').slice(0, 10);
}
export function stamp(src, dir = 'public') {
  const list = precacheList(dir);
  const body = list.map((u) => `  '${u}',`).join('\n');
  return src.replace(/const VERSION = '[^']*';/, `const VERSION = '${versionOf(list, dir)}';`).replace(/const PRECACHE = \[[\s\S]*?\n\];/, `const PRECACHE = [\n${body}\n];`);
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const f = 'public/sw.js';
  fs.writeFileSync(f, stamp(fs.readFileSync(f, 'utf8')));
  console.log('stamped', f, precacheList().length, 'files');
}
