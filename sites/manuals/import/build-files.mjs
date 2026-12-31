// Turns the library list (one tab-separated line per document, as `export` writes it) into the shard files the site
// serves from public/lib/s/. Usage: node import/build-files.mjs list.tsv public/lib
// Columns: id, brand, brand_slug, model, model_key, type, kind, title, source, url, device
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { shardOf } from '../src/lib/files.js';

export function shardsFrom(lines) {
  const shards = new Map();
  for (const line of lines) {
    if (!line) continue;
    const c = line.split('\t');
    const row = [c[4], c[2], c[1], c[3], c[6], c[8], c[9]];
    const s = shardOf(row[0]);
    if (!shards.has(s)) shards.set(s, []);
    shards.get(s).push(row);
  }
  for (const rows of shards.values()) rows.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[6] < b[6] ? -1 : 1));
  return shards;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [list, out] = process.argv.slice(2);
  const shards = shardsFrom(readFileSync(list, 'utf8').split('\n'));
  rmSync(`${out}/s`, { recursive: true, force: true });
  mkdirSync(`${out}/s`, { recursive: true });
  for (const [s, rows] of shards) writeFileSync(`${out}/s/${s}.json`, JSON.stringify(rows));
  // The same rows again by brand and kind, for plain-word searches ("lg washer").
  rmSync(`${out}/b`, { recursive: true, force: true });
  const byBK = new Map();
  const kinds = new Map(readFileSync(list, 'utf8').split('\n').filter(Boolean).map((l) => { const c = l.split('\t'); return [`${c[4]}|${c[9]}`, c[10] || 'other']; }));
  for (const rows of shards.values()) for (const r of rows) { const k = `${r[1]}/${kinds.get(`${r[0]}|${r[6]}`)}`; if (!byBK.has(k)) byBK.set(k, []); byBK.get(k).push(r); }
  for (const [k, rows] of byBK) { mkdirSync(`${out}/b/${k.split('/')[0]}`, { recursive: true }); writeFileSync(`${out}/b/${k}.json`, JSON.stringify(rows)); }
  console.log(`${shards.size} model files, ${byBK.size} brand and kind files`);
}
