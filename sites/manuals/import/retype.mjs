// TEMPORARY. Sorts library rows into a device type and a kind of device (import/model-types.mjs): rows still in
// "Everything else", and rows that have a type but no kind yet. Reads them from the database, prints how many each rule
// sorts and a random sample to check by hand, and writes retype.sql plus retype-undo.sql (at most RETYPE_PER_RUN updates:
// every update costs a free daily write, and the nightly load needs nearly all of them).
// Usage: node import/retype.mjs rows.json out.sql   (rows.json: wrangler's --json output for "SELECT id, brand, model, type, device ...")
import { readFileSync, writeFileSync } from 'node:fs';
import { classify, deviceFor } from './model-types.mjs';

const [rowsFile, outFile] = process.argv.slice(2);
const rows = JSON.parse(readFileSync(rowsFile, 'utf8'))[0].results;
const limit = Number(process.env.RETYPE_PER_RUN) || 5000;
const quote = (s) => (s === null ? 'NULL' : `'${String(s).replace(/'/g, "''")}'`);

const changes = [];
for (const r of rows) {
  const next = r.type === 'Everything else' ? classify({ brand: r.brand, model: r.model }) : { type: r.type, device: r.type === 'Furniture' ? 'furniture' : deviceFor(r.type, r.brand, r.model) };
  if (next && (next.type !== r.type || (next.device ?? null) !== (r.device ?? null))) changes.push({ ...r, next });
}

const tally = (f) => { const m = new Map(); for (const r of changes) m.set(f(r), (m.get(f(r)) ?? 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); };
const moved = changes.filter((r) => r.type === 'Everything else').length;
console.log(`rows read: ${rows.length}; changes: ${changes.length}; moved out of Everything else: ${moved}`);
console.log('by type', JSON.stringify(tally((r) => r.next.type)));
console.log('by kind', JSON.stringify(tally((r) => r.next.device)));
console.log('SAMPLE\n' + [...changes].sort(() => Math.random() - 0.5).slice(0, 150).map((r) => `${r.brand} | ${r.model} => ${r.next.type} / ${r.next.device}`).join('\n'));

// Rows that leave Everything else go first: they are the ones that matter most.
const todo = [...changes.filter((r) => r.type === 'Everything else'), ...changes.filter((r) => r.type !== 'Everything else')].slice(0, limit);
writeFileSync(outFile, `${todo.map((r) => `UPDATE docs SET type = ${quote(r.next.type)}, device = ${quote(r.next.device ?? null)} WHERE id = ${quote(r.id)};`).join('\n')}\n`);
// The way back: each row gets its old type and kind again.
writeFileSync(outFile.replace(/\.sql$/, '-undo.sql'), `${todo.map((r) => `UPDATE docs SET type = ${quote(r.type)}, device = ${quote(r.device ?? null)} WHERE id = ${quote(r.id)};`).join('\n')}\n`);
console.log('updates written', todo.length);
