// GTFS-realtime protobuf -> compact, cacheable JSON. Pure: no I/O, no clock.
// decodeFeed reads only the fields the app uses (pbf skips the rest), which keeps a cache-miss
// decode inside the Workers Free CPU budget. compactFeed does the same from a fully decoded
// FeedMessage and is the reference the tests compare against.
import { PbfReader } from 'pbf';

/**
 * @typedef {{ ts: number, arrivals: Record<string, Array<[string, number, string, string?]>> }} CompactFeed
 * arrivals: stop_id -> [route_id, epochSeconds, lastStopId, carNumber if the feed gives one]
 */

/** @param {Uint8Array} bytes @returns {CompactFeed} */
export function decodeFeed(bytes) {
  const pbf = new PbfReader(bytes);
  const out = { ts: 0, arrivals: {} };
  pbf.readFields(readFeedField, out);
  return out;
}

// FeedMessage: 1 header, 2 entity
function readFeedField(tag, out, pbf) {
  if (tag === 1) out.ts = pbf.readMessage(readHeaderField, { ts: 0 }).ts;
  else if (tag === 2) addTrip(pbf.readMessage(readEntityField, { deleted: false, trip: null }), out.arrivals);
}
// FeedHeader: 3 timestamp
function readHeaderField(tag, h, pbf) { if (tag === 3) h.ts = pbf.readVarint(); }
// FeedEntity: 2 is_deleted, 3 trip_update
function readEntityField(tag, e, pbf) {
  if (tag === 2) e.deleted = pbf.readBoolean();
  else if (tag === 3) e.trip = pbf.readMessage(readTripUpdateField, { route: '', car: '', stops: [] });
}
// TripUpdate: 1 trip, 2 stop_time_update, 3 vehicle
function readTripUpdateField(tag, t, pbf) {
  if (tag === 1) t.route = pbf.readMessage(readTripField, { route: '' }).route;
  else if (tag === 2) t.stops.push(pbf.readMessage(readStopTimeField, { stop: '', arr: 0, dep: 0, skipped: false }));
  else if (tag === 3) t.car = pbf.readMessage(readVehicleField, { label: '' }).label;
}
// VehicleDescriptor: 2 label (on the Long Island Rail Road, the car number)
function readVehicleField(tag, v, pbf) { if (tag === 2) v.label = pbf.readString(); }
// TripDescriptor: 5 route_id
function readTripField(tag, d, pbf) { if (tag === 5) d.route = pbf.readString(); }
// StopTimeUpdate: 2 arrival, 3 departure, 4 stop_id, 5 schedule_relationship (1 = SKIPPED)
function readStopTimeField(tag, s, pbf) {
  if (tag === 2) s.arr = pbf.readMessage(readEventField, { time: 0 }).time;
  else if (tag === 3) s.dep = pbf.readMessage(readEventField, { time: 0 }).time;
  else if (tag === 4) s.stop = pbf.readString();
  else if (tag === 5) s.skipped = pbf.readVarint() === 1;
}
// StopTimeEvent: 2 time
function readEventField(tag, ev, pbf) { if (tag === 2) ev.time = pbf.readVarint(true); }

function addTrip(e, arrivals) {
  const t = e.trip;
  if (e.deleted || !t || !t.stops.length) return;
  const last = t.stops[t.stops.length - 1].stop;
  for (const s of t.stops) {
    if (s.skipped) continue;
    const time = s.dep || s.arr;
    if (!time || !s.stop || s.stop === last) continue; // nothing departs from the last stop
    (arrivals[s.stop] ??= []).push(t.car ? [t.route, time, last, t.car] : [t.route, time, last]);
  }
}

/** @param {any} msg FeedMessage decoded with the full generated reader */
export function compactFeed(msg) {
  const arrivals = {};
  for (const e of msg.entity || []) {
    const tu = e.trip_update;
    const stops = (tu?.stop_time_update || []).map((u) => ({
      stop: u.stop_id || '', arr: Number(u.arrival?.time || 0), dep: Number(u.departure?.time || 0), skipped: u.schedule_relationship === 1,
    }));
    addTrip({ deleted: !!e.is_deleted, trip: tu ? { route: tu.trip?.route_id || '', car: tu.vehicle?.label || '', stops } : null }, arrivals);
  }
  return { ts: Number(msg.header?.timestamp || 0), arrivals };
}
