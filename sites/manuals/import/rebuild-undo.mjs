// TEMPORARY. Rebuilds the undo list for re-sort night 1, whose own undo file was not saved. Night 1 moved the first
// 5,000 sortable rows of "Everything else" in id order, so every row it moved has an id before the first sortable row
// still left in "Everything else". Reads all rows (rows.json: SELECT id, brand, model, type FROM docs) and writes
// retype-undo-night1.sql. Prints the count: it must be exactly 5,000 or the list is not trusted.
import { readFileSync, writeFileSync } from 'node:fs';
import { typeFromEvidence } from './model-types.mjs';

const rows = JSON.parse(readFileSync(process.argv[2], 'utf8'))[0].results.sort((a, b) => (a.id < b.id ? -1 : 1));
const sortable = (r) => typeFromEvidence({ brand: r.brand, model: r.model });
const left = rows.find((r) => r.type === 'Everything else' && sortable(r));
const cutoff = left ? left.id : '\uffff';
const moved = rows.filter((r) => r.id < cutoff && r.type !== 'Everything else' && sortable(r) === r.type);
console.log(`first sortable row still unsorted: ${cutoff}; rows this night moved: ${moved.length} (expected 5000)`);
const quote = (s) => `'${String(s).replace(/'/g, "''")}'`;
writeFileSync(process.argv[3], `${moved.map((r) => `UPDATE docs SET type = 'Everything else' WHERE id = ${quote(r.id)};`).join('\n')}\n`);
