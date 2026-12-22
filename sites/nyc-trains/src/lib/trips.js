// GTFS-realtime protobuf -> every train on the line, for the live map. Pure: no I/O, no clock.
// Like decode.js it reads only the fields it needs. The feeds give no coordinates, only the stops each train will
// call at and when, so the map moves trains along the track between those stops (public/trains.js).
import { PbfReader } from 'pbf';

export const MAX_STOPS = 6; // enough upcoming stops to move a train for a few minutes between refreshes

/**
 * One train: [tripId, route, dir ('N'|'S'), stops (parent stop ids, next first), times (epoch s, same order),
 * last stop of the trip, 1 when it is standing at stops[0]].
 * @typedef {[string, string, string, string[], number[], string, 0|1]} Train
 * @param {Uint8Array} bytes @returns {{ ts: number, trains: Train[] }}
 */
export function decodeTrips(bytes) {
  const pbf = new PbfReader(bytes);
  const feed = { ts: 0, trips: [], vehicles: new Map() };
  pbf.readFields(readFeedField, feed);
  return { ts: feed.ts, trains: compactTrips(feed.trips, feed.vehicles) };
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
  else if (tag === 4) e.veh = pbf.readMessage(readVehicleField, { id: '', stop: '', status: 2 });
}
// TripUpdate: 1 trip, 2 stop_time_update
function readTripUpdateField(tag, t, pbf) {
  if (tag === 1) Object.assign(t, pbf.readMessage(readTripField, { id: '', route: '' }));
  else if (tag === 2) t.stops.push(pbf.readMessage(readStopTimeField, { stop: '', arr: 0, dep: 0, skipped: false }));
}
// TripDescriptor: 1 trip_id, 5 route_id
function readTripField(tag, d, pbf) { if (tag === 1) d.id = pbf.readString(); else if (tag === 5) d.route = pbf.readString(); }
// VehiclePosition: 1 trip, 4 current_status (1 = STOPPED_AT), 7 stop_id
function readVehicleField(tag, v, pbf) {
  if (tag === 1) v.id = pbf.readMessage(readTripField, { id: '', route: '' }).id;
  else if (tag === 4) v.status = pbf.readVarint();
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
 */
export function compactTrips(trips, vehicles) {
  const needVehicle = vehicles.size > 0;
  const out = [];
  for (const t of trips) {
    const v = vehicles.get(t.id);
    if (needVehicle && !v) continue;
    const stops = t.stops.filter((s) => !s.skipped && s.stop && (s.arr || s.dep));
    if (!t.route || !stops.length) continue;
    const dir = /S$/.test(stops[0].stop) ? 'S' : 'N';
    const next = stops.slice(0, MAX_STOPS);
    const standing = v && v.status === 1 && v.stop === stops[0].stop ? 1 : 0;
    out.push([t.id, t.route, dir, next.map((s) => parent(s.stop)), next.map((s) => s.dep || s.arr), parent(stops[stops.length - 1].stop), standing]);
  }
  return out;
}

/** Trains from several feeds, dropping any whose every stop is more than two minutes past. */
export function mergeTrains(feeds, now) {
  const out = [];
  for (const f of feeds) for (const tr of f.trains) if (tr[4][tr[4].length - 1] >= now - 120) out.push(tr);
  return out;
}
