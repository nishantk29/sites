// Builds the static data the app ships with, from official static GTFS:
//   MTA subway  https://rrgtfsfeeds.s3.amazonaws.com/gtfs_subway.zip
//   MTA LIRR    https://rrgtfsfeeds.s3.amazonaws.com/gtfslirr.zip
//   MTA stations https://data.ny.gov/resource/39hk-dx4f.json  (Daytime Routes: which lines are regular at a station)
//   PATH        https://files.mobilitydatabase.org/mdb-517/latest.zip (Mobility Database mirror of the
//               PANYNJ/Trillium feed; the producer URL was returning HTTP 500 when this was written)
// Usage: node scripts/build-data.mjs [cacheDir]
// Writes public/data/stations.json, public/data/routes.json, public/data/path-schedule/<CODE>.json.
import fs from 'node:fs';
import path from 'node:path';
import { unzipSync, strFromU8 } from 'fflate';
import { SUBWAY_ROUTE_FEED } from '../src/lib/feeds.js';
import { parseCsv, PATH_CODES } from './gtfs-lib.mjs';
import { countDaytime, regularPairs, splitRoutes } from './regular-service.mjs';

const SOURCES = {
  subway: 'https://rrgtfsfeeds.s3.amazonaws.com/gtfs_subway.zip',
  lirr: 'https://rrgtfsfeeds.s3.amazonaws.com/gtfslirr.zip',
  path: 'https://files.mobilitydatabase.org/mdb-517/latest.zip',
};
const cacheDir = process.argv[2] || path.join(process.cwd(), '.gtfs-cache');
const outDir = path.join(process.cwd(), 'public', 'data');
fs.mkdirSync(cacheDir, { recursive: true });
fs.mkdirSync(outDir, { recursive: true });

async function getZip(name) {
  const file = path.join(cacheDir, `${name}.zip`);
  if (!fs.existsSync(file)) {
    const res = await fetch(SOURCES[name]);
    if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return unzipSync(new Uint8Array(fs.readFileSync(file)));
}

export { parseCsv };
const csv = (zip, f) => parseCsv(strFromU8(zip[f]));

function meters(a, b) {
  const R = 6371000, toR = (d) => (d * Math.PI) / 180;
  const dLat = toR(b.lat - a.lat), dLon = toR(b.lon - a.lon);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a.lat)) * Math.cos(toR(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
const round5 = (n) => Math.round(n * 1e5) / 1e5;

// The MTA's station list (data.ny.gov 39hk-dx4f): its "Daytime Routes" say which lines a rider is told stop at a station.
async function mtaDaytime() {
  const file = path.join(cacheDir, 'mta-stations.json');
  if (!fs.existsSync(file)) {
    const res = await fetch('https://data.ny.gov/resource/39hk-dx4f.json?$limit=2000');
    if (!res.ok) throw new Error(`mta stations: HTTP ${res.status}`);
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return new Map(JSON.parse(fs.readFileSync(file, 'utf8')).map((r) => [r.gtfs_stop_id, new Set(String(r.daytime_routes || '').split(/\s+/).filter(Boolean))]));
}

async function subway() {
  const z = await getZip('subway');
  const routes = csv(z, 'routes.txt');
  const trips = new Map(csv(z, 'trips.txt').map((t) => [t.trip_id, { route: t.route_id, service: t.service_id }]));
  const stops = csv(z, 'stops.txt');
  // Regular service (see regular-service.mjs): the MTA's own daytime routes decide `routes`; the rest the schedule has
  // stopping there go in `also`, which directions and live arrivals still use.
  const parentOf = (id) => id.replace(/[NS]$/, '');
  const stopTimes = csv(z, 'stop_times.txt');
  const heuristic = new Map();
  for (const key of regularPairs(countDaytime(stopTimes, trips, parentOf))) {
    const [parent, r] = key.split('|');
    if (!heuristic.has(parent)) heuristic.set(parent, new Set());
    heuristic.get(parent).add(r);
  }
  const allRoutes = new Map();
  for (const st of stopTimes) {
    const t = trips.get(st.trip_id); if (!t) continue;
    const parent = parentOf(st.stop_id);
    if (!allRoutes.has(parent)) allRoutes.set(parent, new Set());
    allRoutes.get(parent).add(t.route);
  }
  const mta = await mtaDaytime();
  const split = new Map([...allRoutes].map(([parent, rs]) => [parent, splitRoutes(rs, mta.get(parent), heuristic.get(parent) || new Set())]));
  const parents = stops.filter((s) => s.location_type === '1').map((s) => ({
    id: s.stop_id, name: s.stop_name, lat: +s.stop_lat, lon: +s.stop_lon,
    routes: [...(split.get(s.stop_id)?.routes || [])], also: [...(split.get(s.stop_id)?.also || [])],
  })).filter((p) => p.routes.length);
  // Merge platforms of one complex: same name and within 250 m (e.g. Times Sq-42 St).
  const stations = [];
  for (const p of parents) {
    const hit = stations.find((s) => s.name === p.name && meters(s, p) < 250);
    if (hit) { hit.stopIds.push(p.id); for (const r of p.routes) if (!hit.routes.includes(r)) hit.routes.push(r); for (const r of p.also) if (!hit.also.includes(r)) hit.also.push(r); }
    else stations.push({ name: p.name, lat: p.lat, lon: p.lon, stopIds: [p.id], routes: [...p.routes], also: [...p.also] });
  }
  const order = new Map(routes.map((r, i) => [r.route_id, Number(r.route_sort_order) || i]));
  return {
    routes: routes.map((r) => ({ sys: 'subway', id: r.route_id, short: r.route_short_name, name: r.route_long_name, color: r.route_color, text: r.route_text_color })),
    stations: stations.map((s) => {
      const byOrder = (a, b) => (order.get(a) ?? 99) - (order.get(b) ?? 99);
      const routes = s.routes.sort(byOrder);
      // A route that is regular in one platform's complex but only `also` in another stays regular.
      const also = s.also.filter((r) => !routes.includes(r)).sort(byOrder);
      // Live arrivals come from every route that stops here, so `feeds` covers `also` too.
      return {
        id: `sub:${s.stopIds[0]}`, sys: 'subway', name: s.name, lat: round5(s.lat), lon: round5(s.lon),
        stopIds: s.stopIds, routes, ...(also.length ? { also } : {}), feeds: [...new Set([...routes, ...also].map((r) => SUBWAY_ROUTE_FEED[r]).filter(Boolean))],
      };
    }),
  };
}

async function lirr() {
  const z = await getZip('lirr');
  const routes = csv(z, 'routes.txt');
  const trips = new Map(csv(z, 'trips.txt').map((t) => [t.trip_id, t.route_id]));
  const stopRoutes = new Map();
  for (const st of csv(z, 'stop_times.txt')) {
    const r = trips.get(st.trip_id); if (!r) continue;
    if (!stopRoutes.has(st.stop_id)) stopRoutes.set(st.stop_id, new Set());
    stopRoutes.get(st.stop_id).add(r);
  }
  return {
    routes: routes.map((r) => ({ sys: 'lirr', id: r.route_id, short: r.route_long_name.replace(/ Branch$/, ''), name: r.route_long_name, color: r.route_color, text: r.route_text_color })),
    stations: csv(z, 'stops.txt').filter((s) => stopRoutes.has(s.stop_id)).map((s) => ({
      id: `lirr:${s.stop_id}`, sys: 'lirr', name: s.stop_name, code: s.stop_code, lat: round5(+s.stop_lat), lon: round5(+s.stop_lon),
      stopIds: [s.stop_id], routes: [...stopRoutes.get(s.stop_id)], feeds: ['lirr'],
    })),
  };
}

const NY_TERMINALS = new Set(['World Trade Center', '33rd Street']);

async function pathData() {
  const z = await getZip('path');
  const routes = csv(z, 'routes.txt');
  const stops = csv(z, 'stops.txt');
  const parentOf = new Map(stops.map((s) => [s.stop_id, s.parent_station || s.stop_id]));
  const nameOf = new Map(stops.map((s) => [s.stop_id, s.stop_name]));
  const cal = csv(z, 'calendar.txt');
  const feedInfo = csv(z, 'feed_info.txt')[0] || {};
  // Base timetables only: one service each for weekday, Saturday, Sunday (construction specials are dated and stale).
  const dayOf = {};
  for (const c of cal) {
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((d) => c[d] === '1');
    if (days.slice(0, 5).every(Boolean) && !days[5] && !days[6]) dayOf[c.service_id] = 'weekday';
    else if (days[5] && !days[6] && days.slice(0, 5).every((d) => !d)) dayOf[c.service_id] = 'saturday';
    else if (days[6] && !days[5] && days.slice(0, 5).every((d) => !d)) dayOf[c.service_id] = 'sunday';
  }
  const routeColor = new Map(routes.map((r) => [r.route_id, r.route_color.toUpperCase()]));
  const tripInfo = new Map(csv(z, 'trips.txt').filter((t) => dayOf[t.service_id]).map((t) => [t.trip_id, { day: dayOf[t.service_id], headsign: t.trip_headsign, color: routeColor.get(t.route_id) }]));
  const lastStop = new Map();
  const rows = csv(z, 'stop_times.txt').filter((st) => tripInfo.has(st.trip_id));
  for (const st of rows) {
    const seq = +st.stop_sequence; const cur = lastStop.get(st.trip_id);
    if (!cur || seq > cur.seq) lastStop.set(st.trip_id, { seq, stop: st.stop_id });
  }
  const sched = {}; // code -> day -> [[minuteOfDay, headsign, color, dir]]
  for (const st of rows) {
    const t = tripInfo.get(st.trip_id);
    if (lastStop.get(st.trip_id).stop === st.stop_id) continue; // no departures at the trip's last stop
    const code = PATH_CODES[nameOf.get(parentOf.get(st.stop_id))]; if (!code) continue;
    const [h, m] = st.departure_time.split(':').map(Number);
    const headsign = t.headsign;
    const dest = nameOf.get(parentOf.get(lastStop.get(st.trip_id).stop));
    const dir = NY_TERMINALS.has(dest) ? 'ToNY' : 'ToNJ';
    ((sched[code] ??= {})[t.day] ??= []).push([h * 60 + m, headsign, t.color, dir]);
  }
  for (const c of Object.values(sched)) for (const d of Object.values(c)) {
    d.sort((a, b) => a[0] - b[0]);
    // de-duplicate identical departures (multiple platforms / duplicate trips)
    for (let i = d.length - 1; i > 0; i--) if (d[i][0] === d[i - 1][0] && d[i][1] === d[i - 1][1]) d.splice(i, 1);
  }
  const stations = stops.filter((s) => s.location_type === '1' && PATH_CODES[s.stop_name]).map((s) => ({
    id: `path:${PATH_CODES[s.stop_name]}`, sys: 'path', name: s.stop_name, code: PATH_CODES[s.stop_name],
    lat: round5(+s.stop_lat), lon: round5(+s.stop_lon), stopIds: [PATH_CODES[s.stop_name]], routes: [], feeds: ['path'],
  }));
  return {
    routes: routes.map((r) => ({ sys: 'path', id: r.route_id, short: 'PATH', name: r.route_long_name, color: r.route_color.toUpperCase(), text: r.route_text_color.toUpperCase() })),
    stations,
    schedule: { source: SOURCES.path, feedVersion: feedInfo.feed_version || '', validFrom: feedInfo.feed_start_date || '', validTo: feedInfo.feed_end_date || '', stations: sched },
  };
}

const [s, l, p] = [await subway(), await lirr(), await pathData()];
const stations = [...s.stations, ...l.stations, ...p.stations].sort((a, b) => a.name.localeCompare(b.name));
fs.writeFileSync(path.join(outDir, 'stations.json'), JSON.stringify({ generated: new Date().toISOString().slice(0, 10), sources: SOURCES, stations }));
// system -> stop_id -> name, bundled into the Worker so it can name a train's last stop (its headsign).
// Keyed by system because subway and LIRR reuse the same ids (subway 101 is Van Cortlandt Park, LIRR 101 is Inwood).
const names = { subway: {}, lirr: {} };
for (const st of s.stations) for (const id of st.stopIds) names.subway[id] = st.name;
for (const st of l.stations) for (const id of st.stopIds) names.lirr[id] = st.name;
fs.mkdirSync(path.join(process.cwd(), 'src', 'data'), { recursive: true });
fs.writeFileSync(path.join(process.cwd(), 'src', 'data', 'stop-names.json'), JSON.stringify(names));
fs.writeFileSync(path.join(outDir, 'routes.json'), JSON.stringify({ routes: [...s.routes, ...l.routes, ...p.routes] }, null, 1));
// One small file per PATH station so the Worker parses only what a request needs.
const schedDir = path.join(outDir, 'path-schedule');
fs.mkdirSync(schedDir, { recursive: true });
const { stations: perStation, ...meta } = p.schedule;
for (const [code, days] of Object.entries(perStation)) fs.writeFileSync(path.join(schedDir, `${code}.json`), JSON.stringify({ ...meta, code, days }));
console.log(`stations: subway ${s.stations.length}, lirr ${l.stations.length}, path ${p.stations.length}`);
