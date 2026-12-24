// Builds public/data/entrances.json: where each subway station's entrances are, for door-to-door directions.
// Source: "MTA Subway Entrances and Exits: 2024" on New York State's open data site (data.ny.gov, dataset i9wp-a4ja; NYC Open Data
// only lists it). Fetched here at build time and saved into the site, so a visitor's phone never calls it.
// Usage: node scripts/build-entrances.mjs [saved-response.json]   (the optional file is a saved copy of the same download)
import fs from 'node:fs';
import path from 'node:path';

const URL_ = 'https://data.ny.gov/resource/i9wp-a4ja.json?$limit=50000';
let rows;
if (process.argv[2]) rows = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
else {
  const res = await fetch(URL_, { signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw new Error(`entrances: ${res.status}`);
  rows = await res.json();
}

// One short letter per kind: S stair, E elevator, L escalator, R ramp, O anything else.
const KIND = { Stair: 'S', Elevator: 'E', Escalator: 'L', Ramp: 'R' };
const by = {};
for (const r of rows) {
  const lat = Number(r.entrance_latitude), lon = Number(r.entrance_longitude);
  if (!r.gtfs_stop_id || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
  const e = [+lat.toFixed(5), +lon.toFixed(5), KIND[r.entrance_type] || 'O', r.entry_allowed === 'YES' ? 1 : 0, r.exit_allowed === 'YES' ? 1 : 0];
  (by[r.gtfs_stop_id] ||= []).push(e);
}
const file = path.join(process.cwd(), 'public', 'data', 'entrances.json');
fs.writeFileSync(file, JSON.stringify({ generated: new Date().toISOString().slice(0, 10), source: 'https://data.ny.gov/resource/i9wp-a4ja', fields: ['lat', 'lon', 'kind', 'entry', 'exit'], entrances: by }));
console.log(`entrances: ${rows.length} rows, ${Object.keys(by).length} stops, ${fs.statSync(file).size} bytes`);
