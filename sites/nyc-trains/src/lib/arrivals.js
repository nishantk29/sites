// Arrivals for one station from compact feeds. Pure: `now` is passed in.
export const MAX_AHEAD_S = 90 * 60;
export const GRACE_S = 30; // keep a train that is "arriving now" for a few seconds
export const PER_GROUP = 3;

const DIR_LABEL = { N: 'Uptown', S: 'Downtown' };

/**
 * @param {Array<import('./decode.js').CompactFeed>} feeds compact feeds that may serve this station
 * @param {{ sys: 'subway'|'lirr', stopIds: string[] }} station
 * @param {number} now epoch seconds
 * @param {(stopId: string, sys: 'subway'|'lirr') => string} nameOf stop_id in that system -> station name ('' if unknown)
 * @returns {Array<{ route: string, dir: string, dirLabel: string, headsign: string, times: number[] }>}
 */
export function arrivalsFor(feeds, station, now, nameOf) {
  const groups = new Map();
  const wanted = station.sys === 'subway'
    ? station.stopIds.flatMap((id) => [`${id}N`, `${id}S`])
    : station.stopIds;
  for (const feed of feeds) {
    if (!feed || !feed.arrivals) continue;
    for (const stopId of wanted) {
      for (const [route, t, last] of feed.arrivals[stopId] || []) {
        const secs = t - now;
        if (secs < -GRACE_S || secs > MAX_AHEAD_S) continue;
        const dir = station.sys === 'subway' ? stopId.slice(-1) : '';
        const headsign = nameOf(station.sys === 'subway' ? last.replace(/[NS]$/, '') : last, station.sys) || last;
        const key = `${route}|${dir}|${headsign}`;
        if (!groups.has(key)) groups.set(key, { route, dir, dirLabel: DIR_LABEL[dir] || '', headsign, times: [] });
        groups.get(key).times.push(Math.max(0, secs));
      }
    }
  }
  const out = [...groups.values()];
  for (const g of out) g.times = [...new Set(g.times)].sort((a, b) => a - b).slice(0, PER_GROUP);
  out.sort((a, b) => a.dir.localeCompare(b.dir) || a.times[0] - b.times[0] || a.route.localeCompare(b.route));
  return out;
}
