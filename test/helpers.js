import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
export function walk(dir, exts) {
  const out = [];
  const go = (d) => { for (const f of fs.readdirSync(path.join(ROOT, d))) { const rel = path.join(d, f); if (fs.statSync(path.join(ROOT, rel)).isDirectory()) go(rel); else if (!exts || exts.includes(path.extname(f))) out.push(rel); } };
  go(dir);
  return out;
}
export const textFiles = () => [...walk('public', ['.html', '.js', '.css', '.webmanifest', '.svg']), ...walk('src', ['.js']), 'wrangler.jsonc'];
export const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
