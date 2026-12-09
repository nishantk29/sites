// Restamps public/sw.js: VERSION becomes a hash of every precached file, so phones fetch the new files after a change.
// Run from the game folder: `node scripts/stamp-sw.mjs`. `npm run sync-kit` at the repo root runs it after a kit copy changes.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

export function computeVersion(sw = readFileSync('public/sw.js', 'utf8')) {
  const list = sw.split('const PRECACHE = [')[1].split('];')[0];
  const h = createHash('sha256');
  for (const [, f] of list.matchAll(/^ {2}'(\/[^']*)',$/gm)) {
    h.update(f); h.update(readFileSync(f === '/' ? 'public/index.html' : 'public' + f));
  }
  return h.digest('hex').slice(0, 10);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const sw = readFileSync('public/sw.js', 'utf8');
  const next = computeVersion(sw);
  writeFileSync('public/sw.js', sw.replace(/const VERSION = '[0-9a-f]{10}'/, `const VERSION = '${next}'`));
  console.log(`sw.js VERSION ${next}`);
}
