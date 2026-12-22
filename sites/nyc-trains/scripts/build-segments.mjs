// Builds public/data/segments.json: the track between every pair of consecutive subway stops, cut from the GTFS shapes,
// with the scheduled running time of each hop and the stop a train comes from before each stop on each line.
// The live map (public/trains.js) moves each train along these, so a train follows the real curve of the track.
// Source: the MTA subway static GTFS (see build-lines.mjs SOURCES). Usage: node scripts/build-segments.mjs [cacheDir]
import fs from 'node:fs';
import path from 'node:path';
import { csvFrom, getZip } from './gtfs-lib.mjs';
import { SOURCES } from './build-lines.mjs';
import { simplify, pack } from './shapes-lib.mjs';
import { cutBetween, lineLength, median } from './segments-lib.mjs';

const root = process.cwd();
const cacheDir = process.argv[2] || path.join(root, '.gtfs-cache');
fs.mkdirSync(cacheDir, { recursive: true });
const z = await getZip(cacheDir, 'subway', SOURCES.subway);

const secs = (hms) => { const [h, m, s] = hms.split(':').map(Number); return h * 3600 + m * 60 + s; };
const parent = (id) => id.replace(/[NS]$/, '');

const stops = {};
for (const s of csvFrom(z, 'stops.txt')) if (!s.parent_station) stops[s.stop_id] = [Math.round(+s.stop_lon * 1e5) / 1e5, Math.round(+s.stop_lat * 1e5) / 1e5];

const shapes = new Map();
for (const r of csvFrom(z, 'shapes.txt')) { let a = shapes.get(r.shape_id); if (!a) shapes.set(r.shape_id, a = []); a.push([+r.shape_pt_sequence, +r.shape_pt_lon, +r.shape_pt_lat]); }
for (const [k, a] of shapes) shapes.set(k, a.sort((x, y) => x[0] - y[0]).map(([, lon, lat]) => [lon, lat]));

const trips = new Map(csvFrom(z, 'trips.txt').map((t) => [t.trip_id, { route: t.route_id, shape: t.shape_id || t.trip_id.split('_').pop() }]));
const byTrip = new Map();
for (const st of csvFrom(z, 'stop_times.txt')) {
  let a = byTrip.get(st.trip_id); if (!a) byTrip.set(st.trip_id, a = []);
  a.push([+st.stop_sequence, st.stop_id, secs(st.arrival_time), secs(st.departure_time)]);
}

const geo = {};       // 'A|B' (A < B) -> packed track from A to B
const geoLength = {};
const runs = new Map(); // 'A>B' -> [seconds]
const preds = new Map(); // route -> stopWithDir -> Map(prevParent -> count)
const shapeDone = new Set();
for (const [tid, a] of byTrip) {
  const t = trips.get(tid); if (!t) continue;
  a.sort((x, y) => x[0] - y[0]);
  for (let i = 1; i < a.length; i++) {
    const [, from, , dep] = a[i - 1], [, to, arr] = a[i];
    const A = parent(from), B = parent(to);
    if (A === B) continue;
    let r = runs.get(`${A}>${B}`); if (!r) runs.set(`${A}>${B}`, r = []);
    if (r.length < 40) r.push(Math.max(30, arr - dep));
    let p = preds.get(t.route); if (!p) preds.set(t.route, p = new Map());
    let c = p.get(to); if (!c) p.set(to, c = new Map());
    c.set(A, (c.get(A) || 0) + 1);
  }
  if (shapeDone.has(t.shape) || !shapes.has(t.shape)) continue;
  shapeDone.add(t.shape);
  const line = shapes.get(t.shape);
  let from = 0;
  for (let i = 1; i < a.length; i++) {
    const A = parent(a[i - 1][1]), B = parent(a[i][1]);
    if (A === B || !stops[A] || !stops[B]) continue;
    const key = A < B ? `${A}|${B}` : `${B}|${A}`;
    const cut = cutBetween(line, stops[A], stops[B], from);
    from = cut.end;
    // A few trips run on another line's shape, which wanders off and back between two stops: the shortest cut is the track.
    const length = lineLength(cut.pts);
    if (cut.pts.length < 2 || length >= (geoLength[key] ?? Infinity) * 0.9) continue;
    geoLength[key] = length;
    const pts = simplify(cut.pts, 6);
    geo[key] = pack(A < B ? pts : pts.slice().reverse());
  }
}

const run = Object.fromEntries([...runs].map(([k, v]) => [k, median(v)]));
const pred = {};
for (const [route, m] of preds) {
  pred[route] = {};
  for (const [to, c] of m) pred[route][to] = [...c].sort((x, y) => y[1] - x[1])[0][0];
}
const file = path.join(root, 'public', 'data', 'segments.json');
fs.writeFileSync(file, JSON.stringify({ generated: new Date().toISOString().slice(0, 10), source: SOURCES.subway, stops, geo, run, pred }));
console.log(`segments: ${Object.keys(geo).length} tracks, ${Object.keys(run).length} hops, ${fs.statSync(file).size} bytes`);
