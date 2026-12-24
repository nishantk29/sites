// TEMPORARY. Sorts rows that sit in "Everything else" using import/model-types.mjs. Reads them from the remote database,
// prints how many each rule sorts and a random sample to check by hand, and writes retype.sql (at most RETYPE_PER_RUN
// updates: every update costs a free daily write, and the nightly load needs nearly all of them).
// Usage: node import/retype.mjs rows.json out.sql   (rows.json: wrangler's --json output for "SELECT id, brand, model ...")
import { readFileSync, writeFileSync } from 'node:fs';
import { typeFromEvidence } from './model-types.mjs';

const [rowsFile, outFile] = process.argv.slice(2);
const rows = JSON.parse(readFileSync(rowsFile, 'utf8'))[0].results;
const limit = Number(process.env.RETYPE_PER_RUN) || 5000;
const quote = (s) => `'${String(s).replace(/'/g, "''")}'`;

const sorted = [];
for (const r of rows) { const type = typeFromEvidence({ brand: r.brand, model: r.model }); if (type) sorted.push({ ...r, type }); }

const tally = (key) => { const m = new Map(); for (const r of sorted) m.set(r[key], (m.get(r[key]) ?? 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); };
console.log(`rows in Everything else: ${rows.length}; sorted: ${sorted.length} (${((100 * sorted.length) / rows.length).toFixed(1)}%)`);
console.log('by type', JSON.stringify(tally('type')));
console.log('by brand', JSON.stringify(tally('brand').slice(0, 25)));
const sample = [...sorted].sort(() => Math.random() - 0.5).slice(0, 150);
console.log('SAMPLE\n' + sample.map((r) => `${r.brand} | ${r.model} => ${r.type}`).join('\n'));

// Brands round-robin so one brand does not use the night's room.
const lines = sorted.slice(0, limit).map((r) => `UPDATE docs SET type = ${quote(r.type)} WHERE id = ${quote(r.id)};`);
writeFileSync(outFile, `${lines.join('\n')}\n`);
// The way back: every row this run sorts goes back to "Everything else" with this file.
writeFileSync(outFile.replace(/\.sql$/, '-undo.sql'), `${sorted.slice(0, limit).map((r) => `UPDATE docs SET type = 'Everything else' WHERE id = ${quote(r.id)};`).join('\n')}\n`);
console.log('updates written', lines.length);
