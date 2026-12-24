// Door-to-door directions by subway: from where you are (or an address) to an address, choosing the entrance to use, the live train to
// catch, the station to leave at and the entrance to leave by. Everything here is plain arithmetic on data already on the page
// (stations.json, entrances.json and the live board); the only outside call is GeoSearch, for text a person typed. Nothing is stored.

const EARTH = 6371000;
const WALK_M_PER_MIN = 80;   // an easy city walk
const DETOUR = 1.3;          // streets are not straight lines
const RIDE_M_PER_MIN = 480;  // about 29 km/h door to door on a stretch, stops included
const DWELL_MIN = 1;         // one minute for doors, stairs and the platform

export const GEOSEARCH = 'https://geosearch.planninglabs.nyc/v2';

const rad = (d) => (d * Math.PI) / 180;
/** Straight-line distance in metres between two { lat, lon } points. */
export function distM(a, b) {
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH * Math.asin(Math.sqrt(h));
}
/** Minutes to walk a straight-line distance, with the detour built in. */
export const walkMin = (m) => (m * DETOUR) / WALK_M_PER_MIN;

/** The entrances of one station as { lat, lon, kind, entry, exit }; a station with none in the list gets its own point. */
export function entrancesOf(station, entrances) {
  const out = [];
  for (const id of station.stopIds || []) for (const [lat, lon, kind, entry, exit] of entrances[id] || []) out.push({ lat, lon, kind, entry: !!entry, exit: !!exit });
  return out.length ? out : [{ lat: station.lat, lon: station.lon, kind: 'station', entry: true, exit: true }];
}

/** The closest entrance of a station to a point, for going in (entering) or coming out. */
export function nearestEntrance(station, entrances, point, entering) {
  const all = entrancesOf(station, entrances);
  const ok = all.filter((e) => (entering ? e.entry : e.exit));
  let best = null;
  for (const e of ok.length ? ok : all) {
    const d = distM(point, e);
    // An elevator is slower to reach; only pick it over stairs when it is clearly closer.
    if (!best || d + (e.kind === 'E' ? 60 : 0) < best.d + (best.kind === 'E' ? 60 : 0)) best = { ...e, d };
  }
  return best;
}

/** The few subway stations with an entrance nearest a point, within maxM metres. */
export function stationsNear(point, stations, entrances, entering, n = 4, maxM = 1500) {
  const out = [];
  for (const s of stations) {
    if (s.sys !== 'subway') continue;
    if (distM(point, s) > maxM + 400) continue; // a quick cut before the exact check
    const ent = nearestEntrance(s, entrances, point, entering);
    if (ent && ent.d <= maxM) out.push({ s, ent });
  }
  return out.sort((a, b) => a.ent.d - b.ent.d).slice(0, n);
}

const TRANSFER_MIN = 2; // a change of platform, on foot and on the stairs

/** Every pair of (station to leave from, station to arrive at), with the walks at each end. A pair that shares a line is a direct ride; one
 *  that does not may still work with a change at a station both of their lines reach (up to a few such stations per pair, the least detour). */
export function pairsFor(from, to, stations, entrances) {
  const A = stationsNear(from, stations, entrances, true);
  const B = stationsNear(to, stations, entrances, false);
  const subway = stations.filter((s) => s.sys === 'subway');
  const pairs = [];
  for (const a of A) {
    for (const b of B) {
      if (a.s.id === b.s.id) continue;
      const between = distM(a.s, b.s);
      const routes = served(a.s).filter((r) => served(b.s).includes(r));
      if (routes.length) { pairs.push({ a, b, routes, between, via: null }); continue; }
      const cand = [];
      for (const t of subway) {
        if (t.id === a.s.id || t.id === b.s.id) continue;
        const r1 = served(t).filter((r) => served(a.s).includes(r));
        const r2 = served(t).filter((r) => served(b.s).includes(r));
        if (!r1.length || !r2.length) continue;
        const detour = distM(a.s, t) + distM(t, b.s);
        if (detour > between * 1.5 + 600) continue; // not on the way
        cand.push({ t, r1, r2, detour });
      }
      cand.sort((x, y) => x.detour - y.detour);
      for (const c of cand.slice(0, 3)) pairs.push({ a, b, routes: c.r1, routes2: c.r2, between, via: c.t, viaDetour: c.detour });
    }
  }
  return pairs;
}

// Several stations share a name (two different 8 Av), so a train's last stop is the one of that name that its own line serves.
function terminals(stations) {
  const by = new Map();
  for (const s of stations) if (s.sys === 'subway') { const a = by.get(s.name); if (a) a.push(s); else by.set(s.name, [s]); }
  return (name, route) => { const c = by.get(name) || []; return c.find((s) => served(s).includes(route)) || c[0]; };
}

// Every route the schedule has stopping at a station: its regular ones and the `also` ones (nights, weekends). Whether one is coming now is the live board's job.
export const served = (s) => [...(s.routes || []), ...(s.also || [])];

const rideMin = (m) => (m * 1.2) / RIDE_M_PER_MIN + DWELL_MIN;

/** The first train of `route` at `station` heading from it toward `toward`, leaving at least `minSec` from now: { g, t } or null. */
function firstTrain(boards, terminal, station, route, toward, minSec) {
  let best = null;
  for (const g of boards[station.id] || []) {
    if (g.route !== route) continue;
    const end = terminal(g.headsign, g.route);
    if (!end || distM(end, toward) >= distM(end, station)) continue; // not heading toward where we want to go
    const times = g.times || [];
    let t = times.find((x) => x >= minSec), est = false;
    // The board lists only the next few trains. If you will walk longer than that, assume the next one comes a normal gap after the last listed
    // (gap of the last two, else 8 min, kept between 3 and 12) and say it is an estimate.
    if (t == null && times.length && minSec - times[times.length - 1] <= ESTIMATE_WINDOW_S) {
      const last = times[times.length - 1];
      const gap = Math.min(12 * 60, Math.max(3 * 60, times.length > 1 ? last - times[times.length - 2] : 8 * 60));
      t = last + gap * Math.ceil((minSec - last) / gap || 1);
      est = true;
    }
    if (t != null && (!best || t < best.t)) best = { g, t, est };
  }
  return best;
}

const ESTIMATE_WINDOW_S = 20 * 60;

/**
 * Rank the trips. boards[stationId] is that station's live groups ({ route, headsign, times in seconds from now }).
 * A train counts only if it heads from a station toward the next one (its last stop is nearer the next than this one is) and you can
 * be there in time. A change adds two minutes and needs the second train to leave after you arrive. Returns the best few, fastest first.
 */
export function rank(pairs, boards, stations, limit = 3) {
  const terminal = terminals(stations);
  const best = new Map();
  for (const p of pairs) {
    const walkA = walkMin(p.a.ent.d), walkB = walkMin(p.b.ent.d);
    const legs = [];
    let arrive; // minutes from now when we reach the last station
    if (!p.via) {
      for (const r of p.routes) {
        const f = firstTrain(boards, terminal, p.a.s, r, p.b.s, walkA * 60);
        if (!f) continue;
        legs.push([{ route: r, headsign: f.g.headsign, from: p.a.s, to: p.b.s, boardIn: f.t / 60, est: f.est, ride: rideMin(p.between) }]);
      }
    } else {
      for (const r1 of p.routes) {
        const f1 = firstTrain(boards, terminal, p.a.s, r1, p.via, walkA * 60);
        if (!f1) continue;
        const ride1 = rideMin(distM(p.a.s, p.via));
        const ready = f1.t / 60 + ride1 + TRANSFER_MIN;
        for (const r2 of p.routes2) {
          if (r2 === r1) continue;
          const f2 = firstTrain(boards, terminal, p.via, r2, p.b.s, ready * 60);
          if (!f2) continue;
          legs.push([
            { route: r1, headsign: f1.g.headsign, from: p.a.s, to: p.via, boardIn: f1.t / 60, est: f1.est, ride: ride1 },
            { route: r2, headsign: f2.g.headsign, from: p.via, to: p.b.s, boardIn: f2.t / 60, est: f2.est, ride: rideMin(distM(p.via, p.b.s)) },
          ]);
        }
      }
    }
    for (const ls of legs) {
      const last = ls[ls.length - 1];
      arrive = last.boardIn + last.ride;
      const trip = {
        a: p.a.s, b: p.b.s, entA: p.a.ent, entB: p.b.ent, via: p.via,
        walkA: Math.max(1, Math.round(walkA)), walkB: Math.max(1, Math.round(walkB)),
        legs: ls.map((l) => ({ route: l.route, headsign: l.headsign, from: l.from, to: l.to, boardIn: Math.round(l.boardIn), est: !!l.est, ride: Math.round(l.ride) })),
        leaveIn: Math.max(0, Math.floor(ls[0].boardIn - walkA)),
      };
      trip.total = Math.round(arrive) + Math.max(1, Math.round(walkB));
      const key = ls.map((l) => `${l.route}:${l.from.id}`).join('>') + `>${p.b.s.id}`;
      if (!best.has(key) || best.get(key).total > trip.total) best.set(key, trip);
    }
  }
  return [...best.values()].sort((x, y) => x.total - y.total || x.legs.length - y.legs.length).slice(0, limit);
}

/** Walking the whole way, as minutes, when it is short enough to be worth saying. */
export function walkOnly(from, to) {
  const m = distM(from, to);
  return m <= 1600 ? { minutes: Math.max(1, Math.round(walkMin(m))), metres: Math.round(m) } : null;
}

/** The GeoSearch request for text a person typed (the only thing that leaves the page). */
export const geocodeUrl = (text, size = 5) => `${GEOSEARCH}/search?text=${encodeURIComponent(text)}&size=${size}`;

/** Places out of a GeoSearch answer: { label, lat, lon }. */
export function parsePlaces(json) {
  return (json?.features || [])
    .map((f) => ({ label: f.properties?.label || f.properties?.name || '', lon: f.geometry?.coordinates?.[0], lat: f.geometry?.coordinates?.[1] }))
    .filter((p) => p.label && Number.isFinite(p.lat) && Number.isFinite(p.lon));
}
