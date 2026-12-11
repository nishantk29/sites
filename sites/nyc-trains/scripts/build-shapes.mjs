// Builds public/data/shapes.json: the line drawings for the map on the Add stop sheet, from the shapes in the same
// static GTFS feeds as lines.json (see build-lines.mjs for the sources). Shared track is stored once.
// Usage: node scripts/build-shapes.mjs [cacheDir]
import fs from 'node:fs';
import path from 'node:path';
import { csvFrom, getZip } from './gtfs-lib.mjs';
import { SOURCES } from './build-lines.mjs';
import { simplify, pack, dedupe } from './shapes-lib.mjs';

const root = process.cwd();
const cacheDir = process.argv[2] || path.join(root, '.gtfs-cache');
fs.mkdirSync(cacheDir, { recursive: true });

function shapePoints(z) {
  const rows = csvFrom(z, 'shapes.txt');
  const by = new Map();
  for (const r of rows) { let a = by.get(r.shape_id); if (!a) by.set(r.shape_id, a = []); a.push([+r.shape_pt_sequence, +r.shape_pt_lon, +r.shape_pt_lat]); }
  return new Map([...by].map(([id, a]) => [id, a.sort((x, y) => x[0] - y[0]).map(([, lon, lat]) => [lon, lat])]));
}

const out = [];
for (const [sys, tol, routeColor] of [['subway', 12, (r) => r.route_color], ['lirr', 30, (r) => r.route_color], ['path', 12, (r) => r.route_color]]) {
  const z = await getZip(cacheDir, sys, SOURCES[sys]);
  const pts = shapePoints(z);
  const routes = csvFrom(z, 'routes.txt');
  const color = new Map(routes.map((r) => [r.route_id, routeColor(r).toUpperCase()]));
  const shapeRoute = new Map();
  for (const t of csvFrom(z, 'trips.txt')) if (t.shape_id && pts.has(t.shape_id) && !shapeRoute.has(t.shape_id)) shapeRoute.set(t.shape_id, t.route_id);
  const all = [...shapeRoute].map(([id, route]) => ({ route, pts: simplify(pts.get(id), tol) }));
  // Identical drawings (the same track run in both directions) collapse in dedupe; longest first so a trunk is drawn whole.
  all.sort((a, b) => b.pts.length - a.pts.length);
  for (const s of dedupe(all)) out.push({ sys, c: color.get(s.route), p: pack(s.pts) });
}
const file = path.join(root, 'public', 'data', 'shapes.json');
fs.writeFileSync(file, JSON.stringify({ generated: new Date().toISOString().slice(0, 10), sources: SOURCES, shapes: out }));
console.log(`shapes: ${out.length}, ${fs.statSync(file).size} bytes`);
