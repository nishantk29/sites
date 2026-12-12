// Builds public/data/geo.json: a light land outline behind the network map, so you can tell where the rivers and boroughs are.
// Sources (both public domain / open data, see docs/credits.json):
//   NYC Open Data, "Borough Boundaries (Clipped to Shoreline)": https://data.cityofnewyork.us/resource/gthc-hcne.geojson
//   US Census cartographic county boundaries via plotly/datasets (MIT): https://github.com/plotly/datasets (geojson-counties-fips.json)
// Output: { "nyc": [ring, ...], "region": [ring, ...] }, each ring packed as in shapes-lib.mjs (1e-5 degrees, deltas).
// Usage: node scripts/build-geo.mjs [cacheDir]   (needs the network once; the output is committed)
import fs from 'node:fs';
import path from 'node:path';
import { simplify, pack } from './shapes-lib.mjs';

const root = process.cwd();
const cacheDir = process.argv[2] || path.join(root, '.gtfs-cache');
fs.mkdirSync(cacheDir, { recursive: true });
const get = async (name, url) => {
  const f = path.join(cacheDir, name);
  if (!fs.existsSync(f)) fs.writeFileSync(f, Buffer.from(await (await fetch(url)).arrayBuffer()));
  return JSON.parse(fs.readFileSync(f, 'utf8'));
};

// Counties around the city that the network reaches. The five boroughs come from the sharper NYC file instead.
const REGION = new Set(['34003', '34013', '34017', '34023', '34025', '34031', '34039', '34035', '36119', '36087', '36059', '36103', '09001']);

const rings = (g) => (g.type === 'Polygon' ? g.coordinates : g.coordinates.flat());
const spanM = (r) => {
  const xs = r.map((p) => p[0]), ys = r.map((p) => p[1]);
  return Math.max((Math.max(...xs) - Math.min(...xs)) * 84000, (Math.max(...ys) - Math.min(...ys)) * 111000);
};
// A ring starts and ends on the same point, which Douglas-Peucker cannot handle, so it is simplified in two halves.
const ring = (r, tol) => { const m = r.length >> 1; return [...simplify(r.slice(0, m + 1), tol), ...simplify(r.slice(m), tol).slice(1)]; };
const prep = (rs, tol, minSpan) => rs.filter((r) => spanM(r) > minSpan).map((r) => pack(ring(r, tol).map(([x, y]) => [Math.round(x * 1e5) / 1e5, Math.round(y * 1e5) / 1e5]))).filter((p) => p.length >= 8);

const boro = await get('boro.geojson', 'https://data.cityofnewyork.us/resource/gthc-hcne.geojson');
const counties = await get('counties.json', 'https://raw.githubusercontent.com/plotly/datasets/master/geojson-counties-fips.json');
const nyc = prep(boro.features.flatMap((f) => rings(f.geometry)), 60, 250);
const region = prep(counties.features.filter((f) => REGION.has(f.properties.STATE + f.properties.COUNTY)).flatMap((f) => rings(f.geometry)), 300, 1500);
const json = JSON.stringify({ nyc, region });
fs.writeFileSync(path.join(root, 'public/data/geo.json'), json);
console.log(`geo.json ${json.length} bytes: ${nyc.length} NYC rings, ${region.length} regional rings`);
