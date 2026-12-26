// Writes the SQL that brings the library up to date: only rows the database does not have, and no more in one run than
// D1's free daily writes allow. Usage: node import/sync.mjs have.txt out.sql (have.txt: one row id per line).
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { BRANDS } from './brands.mjs';
import { group } from './group.mjs';
import { normalize, slugify } from '../src/lib/names.js';
import * as ia from './adapters/internet-archive.mjs';

export const TOTAL = 250_000; // the owner's first target
export const PER_RUN = 30_000; // each row costs three of the 100,000 free writes a day (90,000, 10% spare)

const quote = (s) => (s === null ? 'NULL' : `'${String(s).replace(/'/g, "''").replace(/\0/g, '')}'`);

// Fills the day's room one brand at a time in turn, so one big brand cannot use up the whole day.
export function toSql(products, have, { perRun = PER_RUN, total = TOTAL } = {}) {
  const room = Math.max(0, Math.min(perRun, total - have.size));
  const byBrand = new Map();
  for (const p of products) {
    for (const d of p.docs) {
      const id = `${p.key}|${d.kind}|${d.source}`;
      if (have.has(id)) continue;
      const row = [id, p.brand, slugify(p.brand), p.model, normalize(p.model), p.type, d.kind, d.title, d.source, d.url, p.device ?? null];
      if (!byBrand.has(p.brand)) byBrand.set(p.brand, []);
      byBrand.get(p.brand).push(`INSERT OR IGNORE INTO docs (id, brand, brand_slug, model, model_key, type, kind, title, source, url, device) VALUES (${row.map(quote).join(',')});`);
    }
  }
  const queues = [...byBrand.values()];
  const lines = [];
  for (let i = 0; lines.length < room && queues.some((q) => i < q.length); i += 1) {
    for (const q of queues) if (i < q.length && lines.length < room) lines.push(q[i]);
  }
  return lines;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [haveFile, outFile] = process.argv.slice(2);
  if (haveFile === '--count') {
    let sum = 0;
    for (const brand of BRANDS) { const n = await ia.count(brand); sum += n; console.log(`${brand.name}\t${n}`); }
    console.log(`total\t${sum}`);
    process.exit(0);
  }
  const have = new Set(readFileSync(haveFile, 'utf8').split('\n').filter(Boolean));
  const raw = [];
  for (const brand of BRANDS) {
    for await (const item of ia.allItems(brand)) raw.push(item);
    console.log(brand.name, raw.length);
  }
  const lines = toSql(group(raw).products, have, { perRun: Number(process.env.PER_RUN) || PER_RUN });
  writeFileSync(outFile, `${lines.join('\n')}\n`);
  console.log('new rows', lines.length, 'already there', have.size);
}
