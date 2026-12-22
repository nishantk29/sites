// Where each subway train is right now, for the live map. Pure: no DOM, no MapLibre, so Vitest covers it.
// The feeds only say which stops a train will reach and when. A train between stop A and stop B is placed along the
// real track from A to B (public/data/segments.json) at the share of the hop's time already run. The hop's start is
// the departure from A when the feed still lists A, otherwise B's arrival minus the timetable's running time for A to B.
const K = 1e5;

/** segments.json -> a lookup that unpacks each stretch of track the first time it is needed. */
export function segmentIndex(data) {
  const cache = new Map();
  const geo = data.geo || {};
  return {
    stops: data.stops || {},
    run: data.run || {},
    pred: data.pred || {},
    /** Points from stop a to stop b along the track, or a straight line when the track is not known. */
    path(a, b) {
      const key = a < b ? `${a}|${b}` : `${b}|${a}`;
      let pts = cache.get(key);
      if (!pts) {
        const packed = geo[key];
        pts = packed ? unpack(packed) : [this.stops[a < b ? a : b], this.stops[a < b ? b : a]].filter(Boolean);
        cache.set(key, pts);
      }
      return a < b ? pts : pts.slice().reverse();
    },
  };
}

export function unpack(a) {
  const pts = [];
  let x = 0, y = 0;
  for (let i = 0; i < a.length; i += 2) { x = i ? x + a[i] : a[i]; y = i ? y + a[i + 1] : a[i + 1]; pts.push([x / K, y / K]); }
  return pts;
}

const metres = ([x1, y1], [x2, y2]) => Math.hypot((x2 - x1) * 84300, (y2 - y1) * 111320); // 84300 m per degree of longitude at 40.7 N

/** The point a share f (0..1) of the way along pts, and the heading there in degrees clockwise from north. */
export function pointAlong(pts, f) {
  if (!pts.length) return null;
  if (pts.length === 1) return { lon: pts[0][0], lat: pts[0][1], bearing: 0 };
  let total = 0;
  const lens = [];
  for (let i = 1; i < pts.length; i++) { const l = metres(pts[i - 1], pts[i]); lens.push(l); total += l; }
  let want = Math.min(1, Math.max(0, f)) * total;
  for (let i = 0; i < lens.length; i++) {
    if (want <= lens[i] || i === lens.length - 1) {
      const t = lens[i] ? Math.min(1, want / lens[i]) : 0;
      const [a, b] = [pts[i], pts[i + 1]];
      return { lon: a[0] + (b[0] - a[0]) * t, lat: a[1] + (b[1] - a[1]) * t, bearing: bearingOf(a, b) };
    }
    want -= lens[i];
  }
  return null;
}

const bearingOf = (a, b) => ((Math.atan2((b[0] - a[0]) * 84300, (b[1] - a[1]) * 111320) * 180) / Math.PI + 360) % 360;

/**
 * Which hop a train is on at `now`, and how far along it.
 * train: [id, route, dir, stops, times, dest, standing] (see src/lib/trips.js).
 * Returns { from, to, f, next } where next is the index in stops of the stop it reaches next; from is null when the
 * train is standing at `to` (or the stop before is unknown).
 */
export function hopAt(train, now, seg) {
  const [, route, dir, stops, times, , standing] = train;
  let k = times.findIndex((t) => t > now);
  if (k === -1) return { from: null, to: stops[stops.length - 1], f: 1, next: stops.length - 1 };
  if (k === 0 && standing) return { from: null, to: stops[0], f: 1, next: 0 };
  const to = stops[k];
  let from, start;
  if (k > 0) { from = stops[k - 1]; start = times[k - 1]; }
  else {
    from = seg.pred[route]?.[`${to}${dir}`] || null;
    if (!from) return { from: null, to, f: 1, next: k };
    start = times[k] - (seg.run[`${from}>${to}`] || 120);
  }
  const span = Math.max(1, times[k] - start);
  return { from, to, f: Math.min(1, Math.max(0, (now - start) / span)), next: k };
}

/** The train's place on the map at `now`: { lon, lat, bearing, next } or null when its stops are unknown. */
export function trainAt(train, now, seg) {
  const h = hopAt(train, now, seg);
  if (!h.from) {
    const p = seg.stops[h.to];
    if (!p) return null;
    const after = train[3][h.next + 1];
    const q = after && seg.stops[after];
    return { lon: p[0], lat: p[1], bearing: q ? bearingOf(p, q) : 0, next: h.next };
  }
  const pt = pointAlong(seg.path(h.from, h.to), h.f);
  return pt && { ...pt, next: h.next };
}

/**
 * Between two refreshes a train may be told it is a little behind or ahead of where it was drawn.
 * Instead of jumping, the drawn position closes the gap over `ms` (one ease); a gap over `snapM` is a different
 * train or a long outage, so it snaps.
 */
export function easeGap(gap, elapsedMs, ms = 1200, snapM = 400) {
  if (!gap || elapsedMs >= ms || metres([0, 0], [gap[0], gap[1]]) > snapM) return [0, 0];
  const t = elapsedMs / ms;
  const k = (1 - t) * (1 - t) * (1 - t); // ease-out
  return [gap[0] * k, gap[1] * k];
}

/** The letter on a train's bullet: express variants share their line's bullet, shuttles are S. */
export const bulletOf = (route) => (['GS', 'FS', 'H'].includes(route) ? 'S' : route.replace(/X$/, ''));
/** The line a train counts as in the line picker. */
export const lineOf = (route) => bulletOf(route);

/** The status line under the map. feeds: { key: ts } (0 = failed); asOf: epoch s of the data shown. */
export function statusText({ count, lines, failed, asOf, now, offline }) {
  const time = new Date(asOf * 1000).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' });
  if (offline) return `Offline. Trains as of ${time}.`;
  if (!count) return failed ? 'Live train positions could not load. Trying again.' : 'No trains reported right now.';
  const head = `${count} train${count === 1 ? '' : 's'} on ${lines} line${lines === 1 ? '' : 's'}`;
  const age = Math.max(0, now - asOf);
  const when = age > 90 ? `as of ${time}` : 'live';
  return `${head}, ${when}${failed ? `. Some lines missing (${failed} feed${failed === 1 ? '' : 's'} down)` : ''}.`;
}
