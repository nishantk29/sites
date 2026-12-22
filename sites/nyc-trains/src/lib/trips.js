// GTFS-realtime protobuf -> every train on the line, for the live map. Pure: no I/O, no clock.
// Like decode.js it reads only the fields it needs. The feeds give no coordinates, only the stops each train will
// call at and when, so the map moves trains along the track between those stops (public/trains.js).
import { PbfReader } from 'pbf';

export const MAX_STOPS = 6; // enough upcoming stops to move a train for a few minutes between refreshes

/**
 * One train: [tripId, route, dir ('N'|'S'), stops (parent stop ids, next first), times (epoch s, same order),
 * last stop of the trip, 1 when it is standing at stops[0], seconds between its last reported movement and the feed
 * (below 0: it has not left its first stop), the stop it left last ('' when the feed does not say)].
 * @typedef {[string, string, string, string[], number[], string, 0|1, number, string]} Train
 * @param {Uint8Array} bytes @returns {{ ts: number, trains: Train[] }}
 */
export function decodeTrips(bytes) {
  const pbf = new PbfReader(bytes);
  const feed = { ts: 0, trips: [], vehicles: new Map() };
  pbf.readFields(readFeedField, feed);
  return { ts: feed.ts, trains: compactTrips(feed.trips, feed.vehicles, feed.ts) };
}

function readFeedField(tag, f, pbf) {
  if (tag === 1) f.ts = pbf.readMessage(readHeaderField, { ts: 0 }).ts;
  else if (tag === 2) {
    const e = pbf.readMessage(readEntityField, { deleted: false, trip: null, veh: null });
    if (e.deleted) return;
    if (e.trip) f.trips.push(e.trip);
    if (e.veh && e.veh.id) f.vehicles.set(e.veh.id, e.veh);
  }
}
function readHeaderField(tag, h, pbf) { if (tag === 3) h.ts = pbf.readVarint(); }
// FeedEntity: 2 is_deleted, 3 trip_update, 4 vehicle
function readEntityField(tag, e, pbf) {
  if (tag === 2) e.deleted = pbf.readBoolean();
  else if (tag === 3) e.trip = pbf.readMessage(readTripUpdateField, { id: '', route: '', stops: [] });
  else if (tag === 4) e.veh = pbf.readMessage(readVehicleField, { id: '', stop: '', status: 2, ts: 0 });
}
// TripUpdate: 1 trip, 2 stop_time_update
function readTripUpdateField(tag, t, pbf) {
  if (tag === 1) { const d = pbf.readMessage(readTripField, { id: '', route: '' }); t.id = tripKey(d); t.route = d.route; }
  else if (tag === 2) t.stops.push(pbf.readMessage(readStopTimeField, { stop: '', arr: 0, dep: 0, skipped: false }));
}
// TripDescriptor: 1 trip_id, 5 route_id, 1001 the subway's own extension. Two trains can run under one trip_id (seen on
// the 7), so the last part of the extension's train id is added to tell them apart: "042450_7..S/0704+111/34H".
function readTripField(tag, d, pbf) { if (tag === 1) d.id = pbf.readString(); else if (tag === 5) d.route = pbf.readString(); else if (tag === 1001) d.train = pbf.readMessage(readNyctField, { id: '' }).id; }
function readNyctField(tag, n, pbf) { if (tag === 1) n.id = pbf.readString(); }
const tripKey = (d) => (d.train ? `${d.id}/${d.train.slice(d.train.indexOf(' ') + 1).replace(/\s+/g, '')}` : d.id);
// VehiclePosition: 1 trip, 4 current_status (1 = STOPPED_AT), 5 timestamp of the last detected movement, 7 stop_id
function readVehicleField(tag, v, pbf) {
  if (tag === 1) v.id = tripKey(pbf.readMessage(readTripField, { id: '', route: '' }));
  else if (tag === 4) v.status = pbf.readVarint();
  else if (tag === 5) v.ts = pbf.readVarint();
  else if (tag === 7) v.stop = pbf.readString();
}
function readStopTimeField(tag, s, pbf) {
  if (tag === 2) s.arr = pbf.readMessage(readEventField, { time: 0 }).time;
  else if (tag === 3) s.dep = pbf.readMessage(readEventField, { time: 0 }).time;
  else if (tag === 4) s.stop = pbf.readString();
  else if (tag === 5) s.skipped = pbf.readVarint() === 1;
}
function readEventField(tag, ev, pbf) { if (tag === 2) ev.time = pbf.readVarint(true); }

const parent = (id) => id.replace(/[NS]$/, '');

/**
 * Trips -> trains. A trip with no vehicle is a scheduled train that has not left its terminal yet, so it is left off
 * the map (when the feed reports vehicles at all).
 * Two habits of the lettered lines' feeds are straightened out here: a train that has left a stop still reads "stopped
 * at" it, so that stop is the one it left; and a stop it has already passed can stay in its list for a while.
 */
export function compactTrips(trips, vehicles, ts = 0) {
  const needVehicle = vehicles.size > 0;
  const out = [];
  for (const t of trips) {
    const v = vehicles.get(t.id);
    if (needVehicle && !v) continue;
    let stops = t.stops.filter((s) => !s.skipped && s.stop && (s.arr || s.dep));
    const atStop = Boolean(v && v.status === 1 && v.stop);
    const at = atStop ? stops.findIndex((s) => s.stop === v.stop) : -1;
    if (at > 0 && at < MAX_STOPS) stops = stops.slice(at);
    if (!t.route || !stops.length) continue;
    const dir = /S$/.test(stops[0].stop) ? 'S' : 'N';
    const next = stops.slice(0, MAX_STOPS);
    const quiet = ts && v && v.ts ? ts - v.ts : 0;
    const waiting = !atStop && quiet < 0; // the movement time is its departure, still to come
    const standing = at >= 0 || waiting ? 1 : 0;
    const left = atStop && at === -1 ? parent(v.stop) : '';
    out.push([t.id, t.route, dir, next.map((s) => parent(s.stop)), next.map((s) => s.dep || s.arr), parent(stops[stops.length - 1].stop), standing, atStop ? Math.max(0, quiet) : quiet, left]);
  }
  return out;
}

/** Trains from several feeds, dropping any whose every stop is more than two minutes past. */
export function mergeTrains(feeds, now) {
  const out = [];
  for (const f of feeds) for (const tr of f.trains) if (tr[4][tr[4].length - 1] >= now - 120) out.push(tr);
  return out;
}
