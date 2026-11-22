// Triggers the cron once against a running `wrangler dev --test-scheduled`
// (which fetches the REAL nyc.gov API), then saves the run log to
// ./CRON-LOCAL-RUN.json for inspection. The live /review queue is behind
// Cloudflare Access; pass ACCESS_JWT to also fetch /review.json.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.BASE_URL || 'http://localhost:8787';

const trig = await fetch(`${BASE}/__scheduled?cron=0+13+*+*+1`);
const trigText = await trig.text();
console.log('__scheduled', trig.status, trigText.slice(0, 200));
let body;
try { body = JSON.parse(trigText); } catch { body = { raw: trigText }; }

if (process.env.ACCESS_JWT) {
  const res = await fetch(`${BASE}/review.json`, { headers: { 'Cf-Access-Jwt-Assertion': process.env.ACCESS_JWT } });
  if (!res.ok) throw new Error(`/review.json HTTP ${res.status}`);
  body = await res.json();
}

writeFileSync(join(ROOT, 'CRON-LOCAL-RUN.json'), JSON.stringify(body, null, 2) + '\n');

const run = body.runs?.['zohran-mamdani'] || body.runs?.[0];
console.log('run log:', JSON.stringify(run, null, 2));
if (body.candidates) {
  console.log(`candidates: ${body.candidates.length} (matched to an item: ${body.candidates.filter((c) => !c.unmatched).length})`);
  const top = body.candidates.filter((c) => c.matches?.length).sort((a, b) => b.matches[0].score - a.matches[0].score).slice(0, 5);
  for (const c of top) console.log(`  ${c.matches[0].score}  ${c.title}  ->  ${c.matches.map((m) => m.itemId).join(', ')}`);
}
