// Shared by the data build scripts (build-data.mjs, build-lines.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { strFromU8, unzipSync } from 'fflate';

/** Minimal RFC 4180 CSV parser (handles quotes and commas in quotes). */
export function parseCsv(text) {
  const rows = []; let row = []; let cell = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.length > 1 || r[0] !== '');
  const h = head.map((s) => s.replace(/^\uFEFF/, '').trim());
  return body.map((r) => Object.fromEntries(h.map((k, j) => [k, r[j] ?? ''])));
}

// PATH station codes as used by the PANYNJ ridepath.json feed.
export const PATH_CODES = { 'Newark': 'NWK', 'Harrison': 'HAR', 'Journal Square': 'JSQ', 'Grove Street': 'GRV', 'Exchange Place': 'EXP',
  'Newport': 'NEW', 'Hoboken': 'HOB', 'World Trade Center': 'WTC', 'Christopher Street': 'CHR', '9th Street': '09S',
  '14th Street': '14S', '23rd Street': '23S', '33rd Street': '33S' };

export const csvFrom = (zip, f) => parseCsv(strFromU8(zip[f]));

/** Download a GTFS zip once into cacheDir and unzip it. */
export async function getZip(cacheDir, name, url) {
  const file = path.join(cacheDir, `${name}.zip`);
  if (!fs.existsSync(file)) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return unzipSync(new Uint8Array(fs.readFileSync(file)));
}
