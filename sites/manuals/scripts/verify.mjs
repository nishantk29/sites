// Checks every catalog document the same way the download route does (real PDF, no error status).
//   node scripts/verify.mjs            report only
//   node scripts/verify.mjs --write    also stamp `checked` and `bytes` on good docs
//   node scripts/verify.mjs --prune    also drop docs that fail (models left with no docs are dropped)
// Needs the network, so it is not part of `npm test`.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { probePdf } from '../src/lib/pdf.js';

const dataDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'catalog');
const write = process.argv.includes('--write') || process.argv.includes('--prune');
const prune = process.argv.includes('--prune');
const today = new Date().toISOString().slice(0, 10);

async function pool(items, size, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (i < items.length) {
        const k = i++;
        out[k] = await fn(items[k]);
      }
    }),
  );
  return out;
}

let good = 0;
const bad = [];
for (const file of readdirSync(dataDir).filter((f) => f.endsWith('.json')).sort()) {
  const path = join(dataDir, file);
  const entries = JSON.parse(readFileSync(path, 'utf8'));
  const jobs = entries.flatMap((e) => (e.docs ?? []).map((d) => ({ e, d })));
  const results = await pool(jobs, 6, async ({ e, d }) => ({ e, d, r: await probePdf(d.url, { signal: AbortSignal.timeout(30000) }) }));
  for (const { e, d, r } of results) {
    if (r.ok) {
      good++;
      d.checked = today;
      if (r.length) d.bytes = r.length;
    } else {
      d.dead = r.reason;
      bad.push(`${e.brand} ${e.model} [${d.type}/${d.lang}] ${r.reason}  ${d.url}`);
    }
  }
  if (write) {
    const kept = entries
      .map((e) => ({ ...e, docs: e.docs.filter((d) => !(prune && d.dead)).map(({ dead, ...rest }) => (prune ? rest : { ...rest, ...(dead ? { dead } : {}) })) }))
      .filter((e) => e.docs.length);
    writeFileSync(path, JSON.stringify(kept, null, 2) + '\n');
  }
}
console.log(`ok: ${good}   failed: ${bad.length}`);
if (bad.length) console.log(bad.join('\n'));
