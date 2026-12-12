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
 * The all-stations list: saved stations pinned first, then the rest. Nearest first with a location, north to south without.
 * Returns [{ s, d }] (d is null without a location).
 */
export function orderStations(stations, here, savedIds = []) {
  const saved = new Set(savedIds);
  const rank = (list) => (here ? nearestFirst(list, here) : northToSouth(list).map((s) => ({ s, d: null })));
  return [...rank(stations.filter((s) => saved.has(s.id))), ...rank(stations.filter((s) => !saved.has(s.id)))];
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
