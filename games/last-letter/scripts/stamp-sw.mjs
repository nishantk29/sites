// Restamps VERSION in public/sw.js from the content of public/ (sha256 over sorted "/path\0" + bytes, first 10 hex).
// Run `node scripts/stamp-sw.mjs` from games/last-letter after ANY change under public/. test/design.test.js fails if stale.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export function computeVersion(pub) {
  const files = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const f = path.join(d, e.name);
      const rel = '/' + path.relative(pub, f).split(path.sep).join('/');
      if (e.isDirectory()) walk(f);
      else if (rel !== '/sw.js' && !e.name.startsWith('.')) files.push(rel);
    }
  })(pub);
  files.sort();
  const h = crypto.createHash('sha256');
  for (const rel of files) h.update(rel + '\0').update(fs.readFileSync(path.join(pub, rel)));
  return h.digest('hex').slice(0, 10);
}

const here = path.dirname(fileURLToPath(import.meta.url));
const pub = path.join(here, '..', 'public');
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const sw = path.join(pub, 'sw.js');
  const next = `last-letter-${computeVersion(pub)}`;
  fs.writeFileSync(sw, fs.readFileSync(sw, 'utf8').replace(/const VERSION = '[^']*'/, `const VERSION = '${next}'`));
  console.log(`sw.js VERSION = ${next}`);
}
