// The map's pure logic: what goes on it and where it opens. No DOM and no MapLibre here, so Vitest covers it.
// map-view.js turns these into MapLibre sources and layers.

export const STYLES = { light: 'https://tiles.openfreemap.org/styles/positron', dark: 'https://tiles.openfreemap.org/styles/dark' };
export const MIN_SPAN_M = 6000; // the opening view is never tighter than this, so one saved stop still shows its surroundings

// Importance decides how early a station and its name appear: saved or open stations always, big interchanges next, quiet stops last.
export const RANKS = [
  { rank: 4, minzoom: 0 },
  { rank: 3, minzoom: 0 },
  { rank: 2, minzoom: 10.5 },
  { rank: 1, minzoom: 12 },
  { rank: 0, minzoom: 13 },
];
const LIRR_HUBS = new Set(['Penn Station', 'Grand Central', 'Jamaica', 'Atlantic Terminal', 'Hunterspoint Av', 'Woodside', 'Flushing-Main St']);

export function rankOf(s, { saved = false, selected = false } = {}) {
  if (saved || selected) return 4;
  const n = (s.routes || []).length;
  if (s.sys === 'subway') return n >= 5 ? 3 : n >= 3 ? 2 : n === 2 ? 1 : 0;
  if (s.sys === 'path') return 2;
  return LIRR_HUBS.has(s.name) ? 3 : 1;
}

const point = (lon, lat, properties) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [lon, lat] }, properties });

/** All stations as GeoJSON points. color(s) -> hex without '#'. */
export function stationFeatures(stations, { saved, selected, color }) {
  return {
    type: 'FeatureCollection',
    features: stations.map((s) => {
      const isSaved = !!saved(s.id), isSel = s.id === selected;
      return point(s.lon, s.lat, {
        id: s.id, name: s.name, sys: s.sys, color: `#${color(s)}`,
        rank: rankOf(s, { saved: isSaved, selected: isSel }),
        big: (s.routes || []).length >= 4 && s.sys === 'subway' ? 1 : 0,
        saved: isSaved ? 1 : 0, sel: isSel ? 1 : 0,
      });
    }),
  };
}

/** shapes: [{ c: 'EB6800', pts: [[lon, lat], ...] }] as GeoJSON lines coloured by route. */
export function shapeFeatures(shapes) {
  return {
    type: 'FeatureCollection',
    features: (shapes || []).filter((s) => s.pts.length > 1).map((s) => ({ type: 'Feature', geometry: { type: 'LineString', coordinates: s.pts }, properties: { color: `#${s.c}` } })),
  };
}

export function boundsOf(stations) {
  if (!stations.length) return null;
  let w = Infinity, s = Infinity, e = -Infinity, n = -Infinity;
  for (const p of stations) { w = Math.min(w, p.lon); e = Math.max(e, p.lon); s = Math.min(s, p.lat); n = Math.max(n, p.lat); }
  return [[w, s], [e, n]];
}

/** Grow a [[w,s],[e,n]] box around its middle until it spans at least `meters` each way. */
export function atLeast(b, meters = MIN_SPAN_M) {
  let [[w, s], [e, n]] = b;
  const lat = (s + n) / 2;
  const dLat = meters / 111320, dLon = meters / (111320 * Math.cos((lat * Math.PI) / 180));
  if (n - s < dLat) { const m = (n + s) / 2; s = m - dLat / 2; n = m + dLat / 2; }
  if (e - w < dLon) { const m = (e + w) / 2; w = m - dLon / 2; e = m + dLon / 2; }
  return [[w, s], [e, n]];
}

/** Where the map opens: your saved stops (never tighter than ~6 km), else the city. The rest of Long Island is a pan away. */
export function openBounds(stations, savedIds) {
  const mine = stations.filter((s) => savedIds.includes(s.id));
  const base = mine.length ? mine : stations.filter((s) => s.sys !== 'lirr');
  const b = boundsOf(base.length ? base : stations);
  return b && atLeast(b);
}
export const cityBounds = (stations) => openBounds(stations, []);

const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
/** "Find a station": every word must appear in the name, in any order. */
export function matchStations(stations, query, limit = 6) {
  const words = norm(query).split(' ').filter(Boolean);
  if (!words.length) return [];
  return stations.filter((s) => { const n = norm(s.name); return words.every((w) => n.includes(w)); }).slice(0, limit);
}

/** pts: [{ id, x, y }] already in screen pixels. The nearest within maxPx of (x, y), or null. */
export function nearestPx(pts, x, y, maxPx) {
  let best = null, bd = maxPx;
  for (const p of pts) { const d = Math.hypot(p.x - x, p.y - y); if (d <= bd) { bd = d; best = p; } }
  return best;
}

export const isDark = (theme, systemDark) => (theme === 'dark' || theme === 'light' ? theme === 'dark' : !!systemDark);
