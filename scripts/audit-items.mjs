// Prints a review table for a politician file: section | id | status | lastUpdated | title | first evidence source.
// Usage: node scripts/audit-items.mjs [politician-id] [--sample N]
// --sample N also prints N random items in full, for re-reading against their sources.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DATA_DIR } from './validate.mjs';

const args = process.argv.slice(2);
const id = args.find((a) => !a.startsWith('--') && !/^\d+$/.test(a)) || 'zohran-mamdani';
const sampleAt = args.indexOf('--sample');
const sample = sampleAt >= 0 ? Number(args[sampleAt + 1] || 10) : 0;
const data = JSON.parse(readFileSync(join(DATA_DIR, `${id}.json`), 'utf8'));

const firstEvidence = (item) => (item.sources.find((s) => !s.url.includes('web.archive.org')) || item.sources[0]).title;
for (const item of data.items) {
  console.log([item.section, item.id, item.status, item.dates.lastUpdated, item.title, firstEvidence(item)].join(' | '));
}

const counts = {};
for (const item of data.items) counts[`${item.section}/${item.status}`] = (counts[`${item.section}/${item.status}`] || 0) + 1;
console.log('\ncounts:', JSON.stringify(counts));
const topicCounts = Object.fromEntries(data.topics.map((t) => [t.id, 0]));
for (const item of data.items) for (const t of item.topics) topicCounts[t] = (topicCounts[t] || 0) + 1;
console.log('topics:', JSON.stringify(topicCounts));

// Date sanity: lastUpdated should not predate the action date or the newest cited source.
for (const item of data.items) {
  const newest = item.sources.map((s) => s.date || '').sort().pop();
  if (item.dates.taken && item.dates.taken > item.dates.lastUpdated) console.log(`WARN ${item.id}: taken ${item.dates.taken} after lastUpdated`);
  if (item.dates.promised && item.dates.promised > item.dates.lastUpdated) console.log(`WARN ${item.id}: promised ${item.dates.promised} after lastUpdated`);
  if (newest && newest > item.dates.lastUpdated) console.log(`note ${item.id}: newest source ${newest} is after lastUpdated ${item.dates.lastUpdated}`);
}

if (sample) {
  const pool = [...data.items];
  console.log(`\n--- ${sample} random items ---`);
  for (let i = 0; i < sample && pool.length; i++) {
    const [item] = pool.splice(Math.floor(Math.random() * pool.length), 1);
    console.log(JSON.stringify(item, null, 2));
  }
}
