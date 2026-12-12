// The order of stations and stops: nearest first when we know where you are, otherwise north to south.
import { distanceM } from './map.js';

const byName = (a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }) || a.id.localeCompare(b.id);

/** Stations north to south (a stable order that needs no location). */
export function northToSouth(stations) {
  return [...stations].sort((a, b) => b.lat - a.lat || byName(a, b));
}

/** Stations nearest first from `here` ({ lat, lon }); each gets a `d` (metres) beside it as { s, d }. */
export function nearestFirst(stations, here) {
  return stations.map((s) => ({ s, d: distanceM(here.lat, here.lon, s.lat, s.lon) })).sort((a, b) => a.d - b.d || byName(a.s, b.s));
}

/**
 * The Stations list: every station in its place, nearest first with a location, north to south without.
 * Saved stations keep their place; they only get a marker. Returns [{ s, d }] (d is null without a location).
 */
export function orderStations(stations, here) {
  return here ? nearestFirst(stations, here) : northToSouth(stations).map((s) => ({ s, d: null }));
}

/** Saved stop ids, nearest first with a location; as they were added without one. */
export function orderStops(stopIds, stationById, here) {
  if (!here) return [...stopIds];
  const dist = (id) => { const s = stationById.get(id); return s ? distanceM(here.lat, here.lon, s.lat, s.lon) : Infinity; };
  return [...stopIds].sort((a, b) => dist(a) - dist(b));
}

export function orderNote(here, problem = '') {
  if (here) return 'Nearest first, from where you are. Your location stays on this phone.';
  const base = 'Stations run north to south. Your stops stay in the order you added them.';
  return problem ? `${problem} ${base}` : base;
}

/**
 * The By line list: lines nearest first from `here` (by the nearest station on each line), or north to south by where
 * each line runs (the middle of its stations) without a location. items: [{ stations: [{ lat, lon }] }], any extra keys kept.
 * Returns the same items, sorted, each with `d` (metres to the nearest station, or null).
 */
// The subway in the order of the MTA's own map: lines that share a trunk sit together (1 2 3, 4 5 6, A C E ...).
const SUBWAY_ORDER = ['1', '2', '3', '4', '5', '6', '6X', '7', '7X', 'A', 'C', 'E', 'B', 'D', 'F', 'FX', 'M', 'G', 'J', 'Z', 'L', 'N', 'Q', 'R', 'W', 'GS', 'FS', 'H', 'SI'];
export const subwayRank = (key) => { const i = SUBWAY_ORDER.indexOf(key); return i < 0 ? null : i; };

export function orderLines(items, here) {
  const withD = items.map((it) => {
    const pts = it.stations;
    const d = here && pts.length ? Math.min(...pts.map((s) => distanceM(here.lat, here.lon, s.lat, s.lon))) : null;
    const lat = pts.length ? pts.reduce((a, s) => a + s.lat, 0) / pts.length : -Infinity;
    return { it, d, lat };
  });
  if (here) return withD.sort((a, b) => a.d - b.d || a.it.key.localeCompare(b.it.key)).map((x) => ({ ...x.it, d: x.d }));
  // Without a location: subway lines by trunk, everything else (LIRR, PATH) north to south.
  return withD.sort((a, b) => (a.it.rank != null && b.it.rank != null ? a.it.rank - b.it.rank : b.lat - a.lat) || a.it.key.localeCompare(b.it.key)).map((x) => ({ ...x.it, d: null }));
}

export function orderLinesNote(here, problem = '') {
  if (here) return 'Lines nearest first, from where you are. Your location stays on this phone.';
  const base = 'Subway lines are grouped by trunk, as on the map. Stations on a line keep their running order.';
  return problem ? `${problem} ${base}` : base;
}
