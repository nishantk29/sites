// Arrivals for one station from compact feeds. Pure: `now` is passed in.
export const MAX_AHEAD_S = 90 * 60;
export const GRACE_S = 30; // keep a train that is "arriving now" for a few seconds
export const PER_GROUP = 3;

const DIR_LABEL = { N: 'Uptown', S: 'Downtown', W: 'Westbound', E: 'Eastbound' };

// Lines that don't run uptown/downtown through Manhattan get their own direction names.
// GTFS "N" is the line's northern or Manhattan-side terminal. Keyed by line (7X is the 7 express).
const LINE_DIRS = {
  7: { N: 'To Flushing', S: 'To Manhattan' },
  L: { N: 'To Manhattan', S: 'To Canarsie' },
  G: { N: 'To Queens', S: 'To Brooklyn' },
  GS: { N: 'To Times Sq', S: 'To Grand Central' },
  FS: { N: 'To Franklin Av', S: 'To Prospect Park' },
  H: { N: 'To Broad Channel', S: 'To Rockaway Park' },
};
const lineOf = (route) => (route === '7X' ? '7' : route);

/** Direction key and label for a subway route and GTFS direction letter. */
export function subwayDir(route, d) {
  const own = LINE_DIRS[lineOf(route)];
  return own ? { dir: `${lineOf(route)}${d}`, dirLabel: own[d] || '' } : { dir: d, dirLabel: DIR_LABEL[d] || '' };
}

/**
 * @param {Array<import('./decode.js').CompactFeed>} feeds compact feeds that may serve this station
 * @param {{ sys: 'subway'|'lirr', stopIds: string[] }} station
 * @param {number} now epoch seconds
 * @param {(stopId: string, sys: 'subway'|'lirr') => string} nameOf stop_id in that system -> station name ('' if unknown)
 * @param {(stopId: string) => number|undefined} [lonOf] LIRR stop_id -> longitude, to split trains west and east
 * @returns {Array<{ route: string, dir: string, dirLabel: string, headsign: string, times: number[], car?: string }>}
 */
export function arrivalsFor(feeds, station, now, nameOf, lonOf = () => undefined) {
  const here = station.sys === 'lirr' ? station.lon : undefined;
  const groups = new Map();
  const wanted = station.sys === 'subway'
    ? station.stopIds.flatMap((id) => [`${id}N`, `${id}S`])
    : station.stopIds;
  for (const feed of feeds) {
    if (!feed || !feed.arrivals) continue;
    for (const stopId of wanted) {
      for (const [route, t, last, car] of feed.arrivals[stopId] || []) {
        const secs = t - now;
        if (secs < -GRACE_S || secs > MAX_AHEAD_S) continue;
        let dir = '', dirLabel = '';
        if (station.sys === 'subway') ({ dir, dirLabel } = subwayDir(route, stopId.slice(-1)));
        else {
          // LIRR feeds carry no direction: compare the last stop's longitude with this station's.
          const there = lonOf(last);
          if (Number.isFinite(here) && Number.isFinite(there) && there !== here) { dir = there < here ? 'W' : 'E'; dirLabel = DIR_LABEL[dir]; }
        }
        const headsign = nameOf(station.sys === 'subway' ? last.replace(/[NS]$/, '') : last, station.sys) || last;
        const key = `${route}|${dir}|${headsign}`;
        if (!groups.has(key)) groups.set(key, { route, dir, dirLabel, headsign, times: [] });
        const g = groups.get(key), wait = Math.max(0, secs);
        g.times.push(wait);
        // The car number of the soonest train only; a later train's number must not stand in for it.
        if (station.sys === 'lirr' && wait <= Math.min(...g.times)) { if (car) g.car = car; else delete g.car; }
      }
    }
  }
  const out = [...groups.values()];
  for (const g of out) g.times = [...new Set(g.times)].sort((a, b) => a - b).slice(0, PER_GROUP);
  out.sort((a, b) => a.dir.localeCompare(b.dir) || a.times[0] - b.times[0] || a.route.localeCompare(b.route));
  return out;
}
