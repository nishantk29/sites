// Writes the whole docs table as one tab-separated list (columns as build-files.mjs reads them), by id ranges so no
// single query reads more than a page. Needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID. Usage: node import/export-list.mjs out.tsv
import { execFileSync } from 'node:child_process';
import { writeFileSync, appendFileSync } from 'node:fs';

const out = process.argv[2];
const PAGE = 20000;
const clean = (v) => String(v ?? '').replace(/[\t\n\r]+/g, ' ');
writeFileSync(out, '');
let after = '';
let total = 0;
for (;;) {
  const sql = `SELECT id, brand, brand_slug, model, model_key, type, kind, title, source, url, device FROM docs WHERE id > '${after.replace(/'/g, "''")}' ORDER BY id LIMIT ${PAGE}`;
  const json = execFileSync('npx', ['wrangler', 'd1', 'execute', 'manuals-library', '--remote', '--json', '--command', sql], { maxBuffer: 1 << 30 }).toString();
  const rows = JSON.parse(json)[0].results;
  if (!rows.length) break;
  appendFileSync(out, rows.map((r) => [r.id, r.brand, r.brand_slug, r.model, r.model_key, r.type, r.kind, r.title, r.source, r.url, r.device].map(clean).join('\t')).join('\n') + '\n');
  after = rows.at(-1).id; total += rows.length;
  console.log(`exported ${total}`);
  if (rows.length < PAGE) break;
}
