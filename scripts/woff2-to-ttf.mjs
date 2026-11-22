// resvg reads TTF/OTF, not WOFF2. Decompress the design system's Inter WOFF2
// once into a build cache (node_modules/.cache, never committed).
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { ROOT } from './validate.mjs';

export async function ensureTtf(woff2Path, cacheDir = join(ROOT, 'node_modules', '.cache', 'promise-tracker')) {
  const out = join(cacheDir, basename(woff2Path).replace(/\.woff2$/, '.ttf'));
  if (existsSync(out) && statSync(out).mtimeMs >= statSync(woff2Path).mtimeMs) return out;
  const { default: wawoff2 } = await import('wawoff2');
  const ttf = await wawoff2.decompress(readFileSync(woff2Path));
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(out, Buffer.from(ttf));
  return out;
}
