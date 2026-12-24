// Which routes really serve a station? The static schedule lists every trip, including a few late-night, evening,
// weekend and track-work detours (an N that turns at 96 St twice a day, a D that stops at DeKalb Av after 9 PM).
// Counting those showed N and R as transfers on the Q line where the MTA lists none.
// A station's `routes` are the MTA's own "Daytime Routes" for it (data.ny.gov, saved at build time); every other route
// that the schedule has stopping there goes in `also`, so directions and live arrivals still offer a train that is
// really coming (the D at DeKalb Av at night, the N on Broadway at weekends). Where the MTA list has no row for a station,
// a route counts when it stops there in daytime service about as often as a tenth of its busiest station.
export const DAYTIME = [7, 18]; // departures from 7:00 to 17:59
const MIN_TRIPS = 5, SHARE = 0.1;

/** counts: Map of "station|route" -> Map of service_id -> daytime stops. */
export function countDaytime(stopTimes, tripOf, parentOf) {
  const counts = new Map();
  for (const st of stopTimes) {
    const t = tripOf.get(st.trip_id); if (!t) continue;
    const h = Number(String(st.departure_time || st.arrival_time || '').slice(0, 2));
    if (!(h >= DAYTIME[0] && h <= DAYTIME[1])) continue;
    const key = `${parentOf(st.stop_id)}|${t.route}`;
    let m = counts.get(key); if (!m) counts.set(key, (m = new Map()));
    m.set(t.service, (m.get(t.service) || 0) + 1);
  }
  return counts;
}

const best = (m) => Math.max(0, ...m.values());

/** The set of "station|route" pairs that are regular service. */
export function regularPairs(counts) {
  const top = new Map();
  for (const [key, m] of counts) { const r = key.split('|')[1]; top.set(r, Math.max(top.get(r) || 0, best(m))); }
  const keep = new Set();
  for (const [key, m] of counts) {
    const r = key.split('|')[1];
    if (best(m) >= Math.max(MIN_TRIPS, SHARE * top.get(r))) keep.add(key);
  }
  return keep;
}

/** GTFS route id -> the name the MTA uses in its station list (shuttles are all "S", express diamonds the plain letter). */
export function mtaName(r) {
  if (r === 'GS' || r === 'FS' || r === 'H') return 'S';
  if (r === 'SI') return 'SIR';
  return /^[1-7FX]X$/.test(r) ? r[0] : r;
}

/**
 * Split the routes the schedule has at one station into regular ones and the rest.
 * mta: the MTA's daytime routes for the station (a Set of names) or undefined; heuristic: the daytime-count result
 * for this station (a Set of route ids); express diamonds (6X, 7X) also need the schedule to show them stopping often.
 */
export function splitRoutes(all, mta, heuristic) {
  const routes = [], also = [];
  for (const r of all) {
    const regular = mta ? mta.has(mtaName(r)) && (mtaName(r) === r || heuristic.has(r)) : heuristic.has(r);
    (regular ? routes : also).push(r);
  }
  // A station must show something: if nothing qualified, everything that stops there counts.
  return routes.length ? { routes, also } : { routes: [...all], also: [] };
}
