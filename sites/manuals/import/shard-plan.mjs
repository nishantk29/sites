// Compares ways of splitting the list into files: by a fixed number of leading characters of the model key, or by as many
// as it takes to keep each file under a row limit. Prints file counts and gzip sizes. Usage: node import/shard-plan.mjs list.tsv
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const rows = readFileSync(process.argv[2], 'utf8').split('\n').filter(Boolean).map((l) => { const c = l.split('\t'); return [c[4], c[2], c[1], c[3], c[6], c[8], c[9]]; });
rows.sort((a, b) => (a[0] < b[0] ? -1 : 1));
const sizeOf = (list) => gzipSync(JSON.stringify(list)).length;
function report(name, groups) {
  const sizes = [...groups.values()].map(sizeOf).sort((a, b) => b - a);
  const total = sizes.reduce((n, x) => n + x, 0);
  const slow = (b) => Math.round(150 + (b / 200000) * 1000);
  console.log(`${name}: ${groups.size} files, ${(total / 1e6).toFixed(1)} MB gz, biggest ${sizes[0]} B, p99 ${sizes[Math.floor(sizes.length * 0.01)]}, median ${sizes[Math.floor(sizes.length / 2)]}; biggest over slow 4G about ${slow(sizes[0])} ms`);
}
for (const depth of [2, 3]) {
  const g = new Map();
  for (const r of rows) { const k = r[0].slice(0, depth); (g.get(k) ?? g.set(k, []).get(k)).push(r); }
  report(`fixed ${depth} characters`, g);
}
for (const max of [1500, 4000]) {
  const g = new Map();
  const split = (list, depth) => {
    const byKey = new Map();
    for (const r of list) { const k = r[0].slice(0, depth); (byKey.get(k) ?? byKey.set(k, []).get(k)).push(r); }
    for (const [k, l] of byKey) { if (l.length > max && depth < 6 && l.some((r) => r[0].length > depth)) split(l, depth + 1); else g.set(k, l); }
  };
  split(rows, 2);
  const depths = {}; for (const k of g.keys()) depths[k.length] = (depths[k.length] ?? 0) + 1;
  report(`adaptive, split above ${max} rows (files by length ${JSON.stringify(depths)})`, g);
}
