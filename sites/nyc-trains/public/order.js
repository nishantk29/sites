// The order of stations and stops: nearest first when we know where you are, otherwise out from Times Square.
import { distanceM } from './map.js';

const byName = (a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }) || a.id.localeCompare(b.id);

// Times Sq-42 St stands in when we can't use where you are: you are outside New York, or your browser won't say.
export const FALLBACK_ID = 'sub:127';
const TIMES_SQ = { lat: 40.75529, lon: -73.98749 }; // where that station is, for a list that a search has narrowed
const AWAY_M = 10000; // every corner of the five boroughs is within this of a station; so is anyone who could walk or drive to one
/** Is this point too far from every station for "nearest" to mean anything? No answer (false) until the stations load. */
export const isAway = (stations, here) => stations.length > 0 && stations.every((s) => distanceM(here.lat, here.lon, s.lat, s.lon) > AWAY_M);

const WHY = {
  away: 'You’re outside New York',
  denied: 'Location is off for this site in your browser',
  unavailable: 'We couldn’t find your location',
};
/** "You're outside New York, so this is Times Square." Says out loud that it is not your nearest station. */
export function insteadNote(why, what) {
  return `${WHY[why]}, so ${what}.${why === 'denied' ? ' To see what’s near you, allow location in your browser settings.' : ''}`;
}

/** Stations nearest first from `here` ({ lat, lon }); each gets a `d` (metres) beside it as { s, d }. */
export function nearestFirst(stations, here) {
  return stations.map((s) => ({ s, d: distanceM(here.lat, here.lon, s.lat, s.lon) })).sort((a, b) => a.d - b.d || byName(a.s, b.s));
}

/**
 * The Stations list: every station in its place, nearest first with a location, out from Times Square without
 * (north to south would open on the far end of Long Island, where few trains run).
 * Saved stations keep their place; they only get a marker. Returns [{ s, d }] (d is null without a location).
 */
export function orderStations(stations, here) {
  return here ? nearestFirst(stations, here) : nearestFirst(stations, TIMES_SQ).map(({ s }) => ({ s, d: null }));
}

/** Saved stop ids, nearest first with a location; as they were added without one. */
export function orderStops(stopIds, stationById, here) {
  if (!here) return [...stopIds];
  const dist = (id) => { const s = stationById.get(id); return s ? distanceM(here.lat, here.lon, s.lat, s.lon) : Infinity; };
  return [...stopIds].sort((a, b) => dist(a) - dist(b));
}

export function orderNote(here, why = '') {
  if (why) return insteadNote(why, 'stations start from Times Square');
  if (here) return 'Nearest first, from where you are. Your location stays on this phone.';
  return 'Stations start from Times Square.';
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

export function orderLinesNote(here, why = '') {
  if (why) return insteadNote(why, 'lines start from Times Square');
  if (here) return 'Lines nearest first, from where you are. Your location stays on this phone.';
  return 'Subway lines are grouped by trunk, as on the map. Stations on a line keep their running order.';
}
