// Triggers the cron once against a running `wrangler dev --test-scheduled`
// (which fetches the REAL nyc.gov API), then saves the review queue to
// ./CRON-LOCAL-RUN.json for inspection. Needs REVIEW_TOKEN in .dev.vars.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.BASE_URL || 'http://localhost:8787';
const token = /^REVIEW_TOKEN\s*=\s*"?([^"\n]+)"?/m.exec(readFileSync(join(ROOT, '.dev.vars'), 'utf8'))?.[1];
if (!token) throw new Error('REVIEW_TOKEN missing from .dev.vars');
const auth = { authorization: `Basic ${Buffer.from(`local:${token}`).toString('base64')}` };

const trig = await fetch(`${BASE}/__scheduled?cron=0+13+*+*+1`);
console.log('__scheduled', trig.status, (await trig.text()).slice(0, 200));

const res = await fetch(`${BASE}/review.json`, { headers: auth });
if (!res.ok) throw new Error(`/review.json HTTP ${res.status}`);
const body = await res.json();
writeFileSync(join(ROOT, 'CRON-LOCAL-RUN.json'), JSON.stringify(body, null, 2) + '\n');

const run = body.runs['zohran-mamdani'];
console.log('run log:', JSON.stringify(run, null, 2));
console.log(`candidates: ${body.candidates.length} (matched to an item: ${body.candidates.filter((c) => !c.unmatched).length})`);
const top = body.candidates.filter((c) => c.matches.length).sort((a, b) => b.matches[0].score - a.matches[0].score).slice(0, 5);
for (const c of top) console.log(`  ${c.matches[0].score}  ${c.title}  ->  ${c.matches.map((m) => m.itemId).join(', ')}`);
