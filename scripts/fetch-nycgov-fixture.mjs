// One-off helper: fetches a small page of the public NYC Mayor's Office
// article search JSON and saves it as a test fixture.
// Usage: node scripts/fetch-nycgov-fixture.mjs [type] [pageSize]
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const type = process.argv[2] || 'press-releases';
const pageSize = Number(process.argv[3] || 12);
const url = `https://www.nyc.gov/bin/nyc/articlesearch.json?pageSize=${pageSize}&currentPage=1&types=${type}`;
const res = await fetch(url, { headers: { accept: 'application/json' } });
console.log(res.status, url);
const body = await res.json();
const file = join(root, 'test', 'fixtures', `nycgov-articlesearch-${type}.json`);
writeFileSync(file, JSON.stringify(body, null, 2) + '\n');
console.log(`saved ${body.results?.length} results to ${file}; totalResults=${body.totalResults} totalPages=${body.totalPages}`);
