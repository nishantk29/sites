// Fetches a small real sample from the sources the owner allowed (2026-12-22), to judge the cleaning rules against.
// Read-only, no sign-up. LG, IKEA and Ashley are left out: their terms forbid automated reading.
// Usage: node import/fetch-sample.mjs (needs a network that reaches archive.org and vpic.nhtsa.dot.gov)
import { mkdirSync, writeFileSync } from 'node:fs';
import { BRANDS } from './brands.mjs';
import * as ia from './adapters/internet-archive.mjs';

const PICK = ['Samsung', 'LG', 'Sony', 'Whirlpool', 'Canon', 'HP', 'Yamaha', 'Roland', 'GE', 'Garmin', 'Nintendo', 'Dyson', 'Apple', 'Bosch'];
const dir = new URL('./sample/', import.meta.url);
mkdirSync(dir, { recursive: true });
const save = (name, rows) => writeFileSync(new URL(name, dir), `[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);

// TEMPORARY: the scrape API gave every brand the same 30 results. Compare it with the other search address.
for (const who of ['Sony', 'Yamaha']) {
  const q = `collection:manuals AND title:(${who}) AND -subject:manualzilla`;
  const scrape = await (await fetch(`https://archive.org/services/search/v1/scrape?${new URLSearchParams({ q, fields: 'identifier,title', count: '1000' })}`)).json();
  console.log('DIAG scrape1000', who, scrape.total, (scrape.items ?? []).slice(0, 3).map((x) => x.title).join(' ; '));
  const adv = await (await fetch(`https://archive.org/advancedsearch.php?${new URLSearchParams([['q', q], ['fl[]', 'identifier'], ['fl[]', 'title'], ['sort[]', 'downloads desc'], ['rows', '100'], ['page', '1'], ['output', 'json']])}`)).json();
  console.log('DIAG advanced', who, adv.response?.numFound, (adv.response?.docs ?? []).slice(0, 3).map((x) => x.title).join(' ; '));
}

const out = [];
for (const brand of BRANDS.filter((b) => PICK.includes(b.name))) {
  for await (const { title, url } of ia.items(brand, { limit: 30 })) out.push({ source: ia.id, title, url });
  console.log(brand.name, out.length);
}
save('internet-archive.json', out);

// Every LG washer item the archive holds, for the coverage count.
const washers = [];
let cursor;
do {
  const params = new URLSearchParams({ q: 'collection:manuals AND -subject:manualzilla AND title:(LG) AND title:(washer OR washing OR WM*)', fields: 'identifier,title', count: '1000' });
  if (cursor) params.set('cursor', cursor);
  const res = await fetch(`https://archive.org/services/search/v1/scrape?${params}`);
  if (!res.ok) throw new Error(`LG washers: HTTP ${res.status}`);
  const data = await res.json();
  washers.push(...data.items.map((d) => ({ title: d.title, url: ia.pageUrl(d.identifier) })));
  cursor = data.cursor;
} while (cursor && washers.length < 5000);
save('lg-washers.json', washers);
console.log('LG washer items', washers.length);
