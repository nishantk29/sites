// Turns the library list (a folder data/library/, or one tab-separated line per document as export-list.mjs writes it) into the shard files the site
// serves from public/lib/s/. Usage: node import/build-files.mjs list.tsv public/lib
// Columns: id, brand, brand_slug, model, model_key, type, kind, title, source, url, device
import { readFileSync, writeFileSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { readdirSync } from 'node:fs';
import { shardOf } from '../src/lib/files.js';
import { normalize } from '../src/lib/names.js';
import { unpackUrl } from './compact-list.mjs';

// The repo's copy (data/library/<brand>.tsv, see compact-list.mjs) back into the lines shardsFrom reads.
export function linesFromDir(dir) {
  const out = [];
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.tsv'))) {
    const slug = f.slice(0, -4);
    const [head, ...rows] = readFileSync(`${dir}/${f}`, 'utf8').split('\n');
    const name = head.split('\t')[1];
    for (const r of rows) {
      if (!r) continue;
      const [model, type, device, kind, source, url] = r.split('\t');
      out.push(['', name, slug, model, normalize(model), type, kind, '', source, unpackUrl(url), device].join('\t'));
    }
  }
  return out;
}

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
  // Same order as the database: model key, then its id (brand/key|kind|source).
  const idOf = (r) => `${r[1]}/${r[0]}|${r[4]}|${r[5]}`;
  for (const rows of shards.values()) rows.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : idOf(a) < idOf(b) ? -1 : idOf(a) > idOf(b) ? 1 : 0));
  return shards;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [list, out] = process.argv.slice(2);
  const lines = statSync(list).isDirectory() ? linesFromDir(list) : readFileSync(list, 'utf8').split('\n');
  const shards = shardsFrom(lines);
  rmSync(`${out}/s`, { recursive: true, force: true });
  mkdirSync(`${out}/s`, { recursive: true });
  for (const [s, rows] of shards) writeFileSync(`${out}/s/${s}.json`, JSON.stringify(rows));
  // The same rows again by brand and kind, for plain-word searches ("lg washer").
  rmSync(`${out}/b`, { recursive: true, force: true });
  const byBK = new Map();
  const kinds = new Map(lines.filter(Boolean).map((l) => { const c = l.split('\t'); return [`${c[4]}|${c[9]}`, c[10] || 'other']; }));
  for (const rows of shards.values()) for (const r of rows) { const k = `${r[1]}/${kinds.get(`${r[0]}|${r[6]}`)}`; if (!byBK.has(k)) byBK.set(k, []); byBK.get(k).push(r); }
  for (const [k, rows] of byBK) { mkdirSync(`${out}/b/${k.split('/')[0]}`, { recursive: true }); writeFileSync(`${out}/b/${k}.json`, JSON.stringify(rows)); }
  console.log(`${shards.size} model files, ${byBK.size} brand and kind files`);
}
