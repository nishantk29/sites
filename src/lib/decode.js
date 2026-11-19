// GTFS-realtime protobuf -> compact, cacheable JSON. Pure: no I/O, no clock.
import { PbfReader } from 'pbf';
import { readFeedMessage } from './gtfs-realtime.gen.js';

/**
 * @typedef {{ ts: number, arrivals: Record<string, Array<[string, number, string]>> }} CompactFeed
 * arrivals: stop_id -> [route_id, epochSeconds, lastStopId]
 */

/** @param {Uint8Array} bytes @returns {CompactFeed} */
export function decodeFeed(bytes) {
  const msg = readFeedMessage(new PbfReader(bytes));
  return compactFeed(msg);
}

/** @param {any} msg decoded FeedMessage */
export function compactFeed(msg) {
  const arrivals = {};
  for (const e of msg.entity || []) {
    const tu = e.trip_update;
    if (!tu || e.is_deleted) continue;
    const updates = tu.stop_time_update || [];
    if (!updates.length) continue;
    const route = tu.trip?.route_id || '';
    const last = updates[updates.length - 1].stop_id;
    for (const u of updates) {
      if (u.schedule_relationship === 1) continue; // SKIPPED
      const t = (u.departure && u.departure.time) || (u.arrival && u.arrival.time) || 0;
      if (!t || !u.stop_id || u.stop_id === last) continue; // nothing departs from the last stop
      (arrivals[u.stop_id] ??= []).push([route, Number(t), last]);
    }
  }
  return { ts: Number(msg.header?.timestamp || 0), arrivals };
}
