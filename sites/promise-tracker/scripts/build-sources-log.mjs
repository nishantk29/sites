// Builds data/sources-log.json from the research fetch log, keeping only URLs
// that are actually cited in data/politicians/*.json:
//   { "<url>": { "title", "fetched_at", "http_status" } }
//
// The fetch log is local research material and is not committed. Its path is
// .research/fetch-log.json by default or the FETCH_LOG environment variable.
// When it is absent (e.g. a clean checkout), the committed sources-log is kept
// as is and only checked: every cited URL must already be in it.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, citedUrls, loadPoliticianFiles } from './validate.mjs';

const LOG_OUT = join(ROOT, 'data', 'sources-log.json');
const fetchLogPath = process.env.FETCH_LOG || join(ROOT, '.research', 'fetch-log.json');

const cited = [...new Set(loadPoliticianFiles().flatMap(({ data }) => citedUrls(data)))].sort();
const existing = existsSync(LOG_OUT) ? JSON.parse(readFileSync(LOG_OUT, 'utf8')) : {};

let out = existing;
const missing = [];
if (existsSync(fetchLogPath)) {
  const fetchLog = JSON.parse(readFileSync(fetchLogPath, 'utf8'));
  out = {};
  for (const url of cited) {
    const entry = fetchLog[url] || existing[url];
    if (!entry) { missing.push(url); continue; }
    out[url] = { title: entry.title.trim(), fetched_at: entry.fetched_at, http_status: entry.http_status };
  }
  writeFileSync(LOG_OUT, JSON.stringify(out, null, 2) + '\n');
} else {
  for (const url of cited) if (!out[url]) missing.push(url);
  console.log('sources-log: no fetch log found; checking the committed sources-log only');
}

const bad = Object.entries(out).filter(([, v]) => v.http_status !== 200).map(([u]) => u);
if (missing.length || bad.length) {
  if (missing.length) console.error(`Cited URLs never fetched (add a fetched source first):\n  ${missing.join('\n  ')}`);
  if (bad.length) console.error(`Cited URLs whose fetch did not return 200:\n  ${bad.join('\n  ')}`);
  process.exit(1);
}
console.log(`sources-log: ${Object.keys(out).length} cited URL(s), all fetched`);
