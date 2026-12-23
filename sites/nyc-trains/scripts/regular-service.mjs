// Which routes really serve a station? The static schedule lists every trip, including a few late-night, evening
// and track-work detours (an N that turns at 96 St twice a day, a D that stops at DeKalb Av after 9 PM). Counting
// those showed N and R as transfers on the Q line where the MTA lists none. A route serves a station when it stops
// there in daytime service about as often as a tenth of the route's busiest station (and at least five times a day).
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
