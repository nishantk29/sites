// Builds public/data/lines.json: for every subway line, LIRR branch and PATH line, the stations it serves in order from
// one end to the other, with branches and the stops it skips. Reads public/data/stations.json (run build-data.mjs first).
//   MTA subway  https://rrgtfsfeeds.s3.amazonaws.com/gtfs_subway.zip
//   MTA LIRR    https://rrgtfsfeeds.s3.amazonaws.com/gtfslirr.zip
//   PATH        https://files.mobilitydatabase.org/mdb-3696/latest.zip (Mobility Database mirror of the Port Authority's
//               feed on RAPID/NationalRTAP, which is the producer URL below; confirmed 2026-12-10)
// Usage: node scripts/build-lines.mjs [cacheDir]
import fs from 'node:fs';
import path from 'node:path';
import { unzipSync } from 'fflate';
import { csvFrom, PATH_CODES } from './gtfs-lib.mjs';
import { buildLine, buildLirrLine } from './lines-lib.mjs';

export const SOURCES = {
  subway: 'https://rrgtfsfeeds.s3.amazonaws.com/gtfs_subway.zip',
  lirr: 'https://rrgtfsfeeds.s3.amazonaws.com/gtfslirr.zip',
  path: 'https://rapid.nationalrtap.org/GTFSFileManagement/UserUploadFiles/14843/PATHGTFS.zip',
};
// Stable URL keys for the PATH lines (a card knows a PATH train only by its colour).
const PATH_KEYS = { ATW: 'path-jsq-33', YEL: 'path-jsq-33', BLU: 'path-hob-33', GRE: 'path-hob-wtc', RED: 'path-nwk-wtc' };
const PREFIX = { subway: 'sub', lirr: 'lirr', path: 'path' };

const root = process.cwd();
const outFile = path.join(root, 'public', 'data', 'lines.json');

async function getZip(cacheDir, name) {
  const file = path.join(cacheDir, `${name}.zip`);
  if (!fs.existsSync(file)) {
    const res = await fetch(SOURCES[name]);
    if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return unzipSync(new Uint8Array(fs.readFileSync(file)));
}

/** route id -> [{seq, n}] with every trip running the same way (the other direction is reversed). */
function patternsByRoute(z, stationOf, routeKey = (r) => r) {
  const trips = new Map(csvFrom(z, 'trips.txt').map((t) => [t.trip_id, { route: routeKey(t.route_id), dir: t.direction_id }]));
  const seqs = new Map();
  for (const st of csvFrom(z, 'stop_times.txt')) {
    if (!trips.has(st.trip_id)) continue;
    const id = stationOf(st.stop_id); if (!id) continue;
    let a = seqs.get(st.trip_id); if (!a) seqs.set(st.trip_id, a = []);
    a.push([+st.stop_sequence, id]);
  }
  const out = new Map();
  for (const [tid, a] of seqs) {
    const t = trips.get(tid);
    let seq = a.sort((x, y) => x[0] - y[0]).map((x) => x[1]).filter((id, i, all) => id !== all[i - 1]);
    if (t.dir === '1') seq = seq.reverse();
    const m = out.get(t.route) || new Map(); out.set(t.route, m);
    const k = seq.join('|'); const e = m.get(k) || { seq, n: 0 }; e.n++; m.set(k, e);
  }
  return new Map([...out].map(([r, m]) => [r, [...m.values()]]));
}

export async function buildAll(cacheDir) {
  const stations = JSON.parse(fs.readFileSync(path.join(root, 'public', 'data', 'stations.json'), 'utf8')).stations;
  const byId = new Map(stations.map((s) => [s.id, s]));
  const nameOf = (id) => byId.get(id)?.name || id;
  const latOf = (id) => byId.get(id)?.lat ?? 0;
  const lines = [];
  const add = (sys, key, route, name, color, text, groups, opts, others) => {
    const lirrOk = opts.pivot && groups.some((p) => { const j = p.seq.indexOf(opts.pivot); return j > 0 && j < p.seq.length - 1; });
    const r = lirrOk ? buildLirrLine({ patterns: groups, nameOf, ...opts }) : buildLine({ patterns: groups, nameOf, latOf, others, ...(opts.pivot ? { flat: true, rareShare: 1.1, reverse: (o) => !opts.nyc.test(nameOf(o[0])) && opts.nyc.test(nameOf(o.at(-1))) } : opts) });
    const strip = (id) => id.slice(PREFIX[sys].length + 1);
    lines.push({ key, sys, route, name, color, text,
      ends: r.ends.map(strip),
      segs: r.segs.map((g) => ({ label: g.label, st: g.st.map(([id, skip, some]) => (some ? [strip(id), skip.map(strip), 1] : skip ? [strip(id), skip.map(strip)] : [strip(id)])) })) });
  };

  // Subway
  {
    const z = await getZip(cacheDir, 'subway');
    const toStation = new Map(stations.filter((s) => s.sys === 'subway').flatMap((s) => s.stopIds.map((p) => [p, s.id])));
    const pats = patternsByRoute(z, (sid) => toStation.get(sid.replace(/[NS]$/, '')));
    const all = [...pats].flatMap(([r, ps]) => ps.map((p) => ({ r, seq: p.seq })));
    for (const r of csvFrom(z, 'routes.txt')) {
      const groups = pats.get(r.route_id); if (!groups) continue;
      // Only routes that share a good part of this line's track count as its local or express partner;
      // a crossing line that meets it at a few stations does not (the 1 passes between the A's Canal St and Chambers St).
      const mine = new Set(groups.flatMap((p) => p.seq));
      const partner = new Set();
      for (const [other, ps] of pats) {
        if (other === r.route_id) continue;
        const theirs = new Set(ps.flatMap((p) => p.seq));
        if ([...theirs].filter((x) => mine.has(x)).length >= 0.25 * mine.size) partner.add(other);
      }
      const others = all.filter((x) => partner.has(x.r)).map((x) => x.seq);
      add('subway', r.route_id, r.route_short_name === 'S' ? r.route_id : r.route_short_name, r.route_long_name, r.route_color, r.route_text_color, groups, {}, others);
    }
  }
  // LIRR: Manhattan and Brooklyn terminals first.
  {
    const z = await getZip(cacheDir, 'lirr');
    const toStation = new Map(stations.filter((s) => s.sys === 'lirr').map((s) => [s.stopIds[0], s.id]));
    const pats = patternsByRoute(z, (sid) => toStation.get(sid));
    const jamaica = stations.find((x) => x.sys === 'lirr' && x.name === 'Jamaica').id;
    const NYC = /^(Penn Station|Grand Central|Atlantic Terminal|Hunterspoint|Long Island City)/;
    for (const r of csvFrom(z, 'routes.txt')) {
      const groups = pats.get(r.route_id); if (!groups) continue;
      const short = r.route_long_name.replace(/ Branch$/, '');
      const key = `lirr-${short.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
      add('lirr', key, short, r.route_long_name, r.route_color, r.route_text_color, groups, { pivot: jamaica, nyc: NYC });
    }
  }
  // PATH
  {
    const z = await getZip(cacheDir, 'path');
    const stops = csvFrom(z, 'stops.txt');
    const code = new Map(stops.map((s) => [s.stop_id, PATH_CODES[s.stop_name]]));
    const pats = patternsByRoute(z, (sid) => (code.get(sid) ? `path:${code.get(sid)}` : null), (r) => PATH_KEYS[r]);
    const routes = new Map(csvFrom(z, 'routes.txt').map((r) => [PATH_KEYS[r.route_id], r]));
    const NY = new Set(['path:WTC', 'path:33S']);
    for (const [key, groups] of pats) {
      const r = routes.get(key);
      const names = { 'path-jsq-33': 'Journal Square - 33rd Street', 'path-hob-33': 'Hoboken - 33rd Street', 'path-hob-wtc': 'Hoboken - World Trade Center', 'path-nwk-wtc': 'Newark - World Trade Center' };
      // Jersey end first, so a line reads from New Jersey to Manhattan.
      add('path', key, 'PATH', names[key], r.route_color.toUpperCase(), r.route_text_color.toUpperCase(), groups, { reverse: (o) => NY.has(o[0]) && !NY.has(o.at(-1)) }, []);
    }
  }
  const order = (l) => ({ subway: 0, lirr: 1, path: 2 }[l.sys]);
  lines.sort((a, b) => order(a) - order(b));
  return { generated: new Date().toISOString().slice(0, 10), sources: SOURCES, lines };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const cacheDir = process.argv[2] || path.join(root, '.gtfs-cache');
  fs.mkdirSync(cacheDir, { recursive: true });
  const data = await buildAll(cacheDir);
  fs.writeFileSync(outFile, JSON.stringify(data));
  console.log(`lines: ${data.lines.length}, ${fs.statSync(outFile).size} bytes`);
}
