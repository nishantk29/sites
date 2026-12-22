// A stand-in for the live feeds: real trains and stops from a recorded feed, run forward with the faults the live
// feeds show, so the map's movement can be checked over many updates without the network.
//  - Trains run early or late against their predictions, and some are held between stations.
//  - Predictions are not updated while a train is held (MTA GTFS-realtime reference, VehiclePosition).
//  - "station" trains report only when they reach a stop, as the recorded N, Q, R and W feed does; "track" trains also
//    report between stops, as the numbered lines do.
//  - A new feed every 20 s, then two 15 s caches (src/worker.js), so an answer is up to about 45 s behind.
import { compactTrips, mergeTrains } from '../src/lib/trips.js';

const FEED_S = 20, PUBLISH_S = 8, CACHE_S = 15, DWELL_S = 20;

function random(seed) { // mulberry32: the same run every time
  let a = seed;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/**
 * trains: decodeTrips(...).trains as recorded at `ts`; `start`: the time the run starts (epoch s).
 * Returns { truth: [{ id, arr, hold }], feedAt(t), answerAt(t) }; answerAt is what GET /api/trains gives at time t.
 */
export function feedSim(trains, ts, { start = ts, seed = 1, holdShare = 0.1 } = {}) {
  const rnd = random(seed);
  const world = trains.filter((t) => t[4][0] - ts < 240 && t[3].length > 1).map((t) => {
    const plan = t[4].map((x) => x - ts + start);
    const arr = [plan[0]];
    for (let i = 1; i < plan.length; i++) arr.push(arr[i - 1] + Math.max(35, (plan[i] - plan[i - 1]) * (0.8 + rnd() * 0.45) + (rnd() - 0.5) * 16));
    let hold = null;
    if (rnd() < holdShare) {
      const k = 1 + Math.floor(rnd() * Math.min(2, arr.length - 1));
      const from = arr[k - 1] + DWELL_S + (arr[k] - arr[k - 1] - DWELL_S) * (0.3 + rnd() * 0.4), secs = 90 + rnd() * 120;
      for (let i = k; i < arr.length; i++) arr[i] += secs;
      hold = { k, from, to: from + secs };
    }
    return { id: t[0], route: t[1], dir: t[2], stops: t[3], plan, arr, hold, track: rnd() < 0.5, lingers: rnd() < 0.15 };
  });

  function feedAt(ts2) {
    const jitter = random(ts2 % 100000);
    const trips = [], vehicles = new Map();
    for (const w of world) {
      const k = w.arr.findIndex((a) => a > ts2); // the stop it reaches next
      if (k === -1) continue;
      const stops = [];
      const standing = k > 0 && ts2 < w.arr[k - 1] + DWELL_S;
      const held = w.hold && ts2 >= w.hold.from && ts2 < w.hold.to;
      const first = standing ? k - 1 : k;
      if (w.lingers && first > 0 && ts2 < w.arr[first] - 20) stops.push({ stop: w.stops[first - 1] + w.dir, arr: w.arr[first - 1], dep: 0 });
      if (standing) stops.push({ stop: w.stops[k - 1] + w.dir, arr: Math.round(w.arr[k - 1]), dep: 0 });
      // A prediction is the last stop's time plus the timetable run; it learns of a hold only once the train moves again.
      const known = k > 0 ? w.arr[k - 1] + (w.plan[k] - w.plan[k - 1]) : w.plan[0];
      const late = w.hold && w.hold.k === k && ts2 >= w.hold.to ? w.hold.to - w.hold.from : 0;
      const next = Math.max(known + late, held ? 0 : ts2 + 3) + (held ? 0 : (jitter() - 0.5) * 10);
      for (let i = k; i < w.stops.length; i++) stops.push({ stop: w.stops[i] + w.dir, arr: Math.round(next + w.plan[i] - w.plan[k]), dep: 0 });
      const seen = held ? w.hold.from : ts2;
      const last = k > 0 ? w.arr[k - 1] : ts2 - 60;
      vehicles.set(w.id, w.track && !standing
        ? { id: w.id, status: 2, stop: w.stops[k] + w.dir, ts: Math.round(Math.max(last, Math.floor(seen / 15) * 15)) }
        : { id: w.id, status: 1, stop: (k > 0 ? w.stops[k - 1] : 'X00') + w.dir, ts: Math.round(last) });
      trips.push({ id: w.id, route: w.route, stops });
    }
    return { ts: ts2, trains: compactTrips(trips, vehicles, ts2) };
  }

  function answerAt(t, key = 'nqrw') {
    const built = Math.floor((t - 5) / CACHE_S) * CACHE_S + 5;
    const fetched = Math.floor((built - 11) / CACHE_S) * CACHE_S + 11;
    const feed = feedAt(Math.floor((fetched - PUBLISH_S) / FEED_S) * FEED_S);
    return { now: built, feeds: { [key]: feed.ts }, trains: mergeTrains([feed], built) };
  }
  return { world, feedAt, answerAt };
}
