// Builds data/sources-log.json from the research fetch log, keeping only URLs
// that are actually cited in data/politicians/*.json:
//   { "<url>": { "title", "fetched_at", "http_status", "fetched_via"?, "extract_id"? } }
//
// Most entries are direct fetches that returned HTTP 200. A page read through
// the Parallel extract API has no HTTP code to report, so it is logged with
// http_status null, fetched_via "parallel-extract" and the extract_id Parallel
// returned. Writing 200 for a code nobody saw would be a false record.
//
// The fetch log is local research material and is not committed. Its path is
// .research/fetch-log.json by default or the FETCH_LOG environment variable.
// When it is absent (e.g. a clean checkout), the committed sources-log is kept
// as is and only checked: every cited URL must already be in it.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, citedUrls, fetchedOk, loadPoliticianFiles } from './validate.mjs';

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
    if (entry.fetched_via) out[url].fetched_via = entry.fetched_via;
    if (entry.extract_id) out[url].extract_id = entry.extract_id;
  }
  writeFileSync(LOG_OUT, JSON.stringify(out, null, 2) + '\n');
} else {
  for (const url of cited) if (!out[url]) missing.push(url);
  console.log('sources-log: no fetch log found; checking the committed sources-log only');
}

const bad = Object.entries(out).filter(([, v]) => !fetchedOk(v)).map(([u]) => u);
if (missing.length || bad.length) {
  if (missing.length) console.error(`Cited URLs never fetched (add a fetched source first):\n  ${missing.join('\n  ')}`);
  if (bad.length) console.error(`Cited URLs whose fetch did not return 200 (or a Parallel extract id):\n  ${bad.join('\n  ')}`);
  process.exit(1);
}
console.log(`sources-log: ${Object.keys(out).length} cited URL(s), all fetched`);
