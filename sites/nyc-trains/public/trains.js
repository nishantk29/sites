// The track the live map's trains run on, and the words around them. Pure: no DOM, no MapLibre, so Vitest covers it.
// How a train moves along the track is in motion.js.
const K = 1e5;

/** segments.json -> a lookup that unpacks each stretch of track the first time it is needed. */
export function segmentIndex(data) {
  const cache = new Map();
  const geo = data.geo || {};
  return {
    stops: data.stops || {},
    run: data.run || {},
    pred: data.pred || {},
    /** The track from stop a to stop b, or a straight line when it is not known. */
    leg(a, b) {
      const key = `${a}>${b}`;
      let l = cache.get(key);
      if (!l) {
        const packed = geo[a < b ? `${a}|${b}` : `${b}|${a}`];
        const pts = packed ? unpack(packed) : [this.stops[a < b ? a : b], this.stops[a < b ? b : a]].filter(Boolean);
        cache.set(key, l = legOf(a < b ? pts : pts.reverse()));
      }
      return l;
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

/** A stretch of track: its length in metres, and point(d): the place d metres along it with the heading in degrees. */
export function legOf(pts) {
  const run = [0];
  for (let i = 1; i < pts.length; i++) run.push(run[i - 1] + metres(pts[i - 1], pts[i]));
  const len = run[run.length - 1];
  return {
    pts, len,
    point(d) {
      if (pts.length < 2) return { lon: pts[0][0], lat: pts[0][1], bearing: 0 };
      let lo = 0, hi = pts.length - 2;
      while (lo < hi) { const m = (lo + hi + 1) >> 1; if (run[m] <= d) lo = m; else hi = m - 1; }
      const [a, b] = [pts[lo], pts[lo + 1]], part = run[lo + 1] - run[lo];
      const t = part ? Math.min(1, Math.max(0, (d - run[lo]) / part)) : 0;
      return { lon: a[0] + (b[0] - a[0]) * t, lat: a[1] + (b[1] - a[1]) * t, bearing: bearingOf(a, b) };
    },
  };
}

const bearingOf = (a, b) => ((Math.atan2((b[0] - a[0]) * 84300, (b[1] - a[1]) * 111320) * 180) / Math.PI + 360) % 360;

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
