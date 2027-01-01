// Prints real sizes of the built plain-file library. Usage: node import/measure-files.mjs public/lib
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
const dir = process.argv[2];
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const kinds = { s: 'model files (s/)', b: 'brand and kind files (b/)' };
for (const [k, label] of Object.entries(kinds)) {
  const files = walk(join(dir, k)).map((f) => ({ f, raw: statSync(f).size, gz: gzipSync(readFileSync(f)).length }));
  const sum = (a, key) => a.reduce((n, x) => n + x[key], 0);
  files.sort((a, b) => b.gz - a.gz);
  const q = (p) => files[Math.floor(files.length * p)]?.gz;
  console.log(`${label}: ${files.length} files, raw ${(sum(files, 'raw') / 1e6).toFixed(1)} MB, gzip ${(sum(files, 'gz') / 1e6).toFixed(1)} MB`);
  console.log(`  gzip size: biggest ${files[0].gz} B (${files[0].f}), p99 ${q(0.01)}, p90 ${q(0.1)}, median ${q(0.5)}; files over 100 KB gz: ${files.filter((x) => x.gz > 1e5).length}; over 200 KB: ${files.filter((x) => x.gz > 2e5).length}`);
}
