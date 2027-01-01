// Turns the exported list into the copy that lives in the repo: one small text file per brand, data/library/<brand>.tsv.
// A load rewrites only the brands it touched. First line: #<TAB>brand name. Then: model, type, device, kind, source, url
// (the address of an Internet Archive item is kept as just its name). Usage: node import/compact-list.mjs list.tsv data/library
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';

const IA = 'https://archive.org/details/';
export const packUrl = (u) => (u.startsWith(IA) ? `~${u.slice(IA.length)}` : u);
export const unpackUrl = (u) => (u.startsWith('~') ? IA + u.slice(1) : u);

if (import.meta.url === `file://${process.argv[1]}`) {
  const [list, out] = process.argv.slice(2);
  const byBrand = new Map();
  for (const line of readFileSync(list, 'utf8').split('\n')) {
    if (!line) continue;
    const c = line.split('\t'); // id, brand, brand_slug, model, model_key, type, kind, title, source, url, device
    if (!byBrand.has(c[2])) byBrand.set(c[2], { name: c[1], rows: [] });
    byBrand.get(c[2]).rows.push([c[3], c[5], c[10] || '', c[6], c[8], packUrl(c[9])].join('\t'));
  }
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  for (const [slug, { name, rows }] of byBrand) writeFileSync(`${out}/${slug}.tsv`, `#\t${name}\n${rows.sort().join('\n')}\n`);
  console.log(`${byBrand.size} brand files`);
}
