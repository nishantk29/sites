// Bike share docks on the network map: how many bikes, e-bikes and free docks each has, from /api/bikes.
// The dock list (names, places) is fetched once an hour and kept on the phone; the counts every 60 s while the
// layer is on and the map is in front. Stale or offline counts say what time they are from.
import { readableOn } from './contrast.js';

const DOCKS_KEY = 'nyc-trains:bike-docks';
const POLL_MS = 60000;

/** Pure: the docks with their counts as GeoJSON points. s is the flat [bikes, ebikes, free, open, ...] array. */
export function dockFeatures(docks, s) {
  return {
    type: 'FeatureCollection',
    features: docks.map((d, i) => {
      const b = s ? s[i * 4] : 0, e = s ? s[i * 4 + 1] : 0, free = s ? s[i * 4 + 2] : 0, open = s ? s[i * 4 + 3] : 1;
      return { type: 'Feature', geometry: { type: 'Point', coordinates: [d[2], d[3]] }, properties: { id: d[0], name: d[1], b, e, free, open, n: b + e, known: s ? 1 : 0 } };
    }),
  };
}

/** Pure: the nearest docks to a point, with metres, nearest first; withBikes keeps only docks that have a bike. */
export function nearestDocks(docks, s, here, n = 3, withBikes = false) {
  const cos = Math.cos((here.lat * Math.PI) / 180);
  return docks.map((d, i) => ({ d, i, m: Math.hypot((d[2] - here.lon) * 111320 * cos, (d[3] - here.lat) * 111320) }))
    .filter(({ i }) => !withBikes || (s && s[i * 4 + 3] && s[i * 4] + s[i * 4 + 1] > 0))
    .sort((a, b) => a.m - b.m).slice(0, n);
}

/** Pure: "4 bikes, 2 e-bikes, 11 free docks" (or why it can't be used). */
export function dockLine(b, e, free, open) {
  if (!open) return 'Not in service right now';
  const p = (k, one, many) => `${k} ${k === 1 ? one : many}`;
  return `${p(b, 'bike', 'bikes')}, ${p(e, 'e-bike', 'e-bikes')}, ${p(free, 'free dock', 'free docks')}`;
}

export function initBikeLayer({ map, onChange }) {
  const S = { docks: null, v: 0, status: null, sel: null, on: false, timer: 0, failed: false, at: 0 };
  try { const c = JSON.parse(localStorage.getItem(DOCKS_KEY) || 'null'); if (c) { S.docks = c.docks; S.v = c.v; } } catch { /* none kept */ }

  async function loadDocks() {
    const r = await fetch(`/api/bikes/docks${S.want ? `?v=${S.want}` : ''}`, { signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error(String(r.status));
    const d = await r.json();
    S.docks = d.docks; S.v = d.v;
    try { localStorage.setItem(DOCKS_KEY, JSON.stringify(d)); } catch { /* full */ }
  }
  async function poll() {
    clearTimeout(S.timer);
    if (!S.on || document.hidden) return;
    try {
      if (!S.docks) await loadDocks();
      const r = await fetch('/api/bikes', { signal: AbortSignal.timeout(10000) });
      if (!r.ok) throw new Error(String(r.status));
      const d = await r.json();
      if (d.v !== S.v) { S.want = d.v; await loadDocks(); }
      if (d.v === S.v) { S.status = d.s; S.at = d.ts || d.now; }
      S.failed = false;
    } catch { S.failed = true; }
    paint();
    S.timer = setTimeout(poll, POLL_MS);
  }

  const selFilter = () => ['==', ['get', 'id'], S.sel || ''];
  function addLayers() {
    if (!map.getSource('bikes')) map.addSource('bikes', { type: 'geojson', data: dockFeatures(S.docks || [], S.status) });
    if (map.getLayer('bike-docks')) return;
    const before = map.getLayer('ring-saved') ? 'ring-saved' : undefined;
    const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
    map.addLayer({
      id: 'bike-docks', type: 'circle', source: 'bikes', minzoom: 12,
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 12, 3, 15, 9, 17, 12],
        'circle-color': ['case', ['==', ['get', 'open'], 0], css('--fill'), ['>', ['get', 'n'], 0], css('--st-working'), css('--surface')],
        'circle-stroke-color': css('--ink'), 'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 12, 1, 15, 2],
      },
    }, before);
    map.addLayer({
      id: 'bike-count', type: 'symbol', source: 'bikes', minzoom: 15,
      layout: { 'text-field': ['to-string', ['get', 'n']], 'text-font': ['Noto Sans Bold'], 'text-size': 11, 'text-allow-overlap': true },
      paint: { 'text-color': ['case', ['>', ['get', 'n'], 0], `#${readableOn(css('--st-working').slice(1), 'FFFFFF')}`, css('--ink')] },
    }, before);
    // The picked dock, ringed like a picked station.
    map.addLayer({ id: 'bike-sel', type: 'circle', source: 'bikes', filter: selFilter(), paint: { 'circle-radius': 18, 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': css('--ink'), 'circle-stroke-width': 4 } }, before);
  }
  function removeLayers() { for (const id of ['bike-sel', 'bike-count', 'bike-docks']) if (map.getLayer(id)) map.removeLayer(id); }
  function paint() {
    // Not gated on isStyleLoaded(): that stays false while any tiles are loading, which would hide the docks until the
    // next poll. Only a style that has not loaded at all throws, and then the docks are added once the map settles.
    if (S.on) {
      try { addLayers(); map.getSource('bikes')?.setData(dockFeatures(S.docks || [], S.status)); } catch { map.once('idle', paint); }
    }
    onChange?.();
  }

  return {
    set(on) { S.on = on; if (on) { paint(); poll(); } else { clearTimeout(S.timer); removeLayers(); onChange?.(); } },
    on: () => S.on,
    select(id) { S.sel = id; if (map.getLayer('bike-sel')) map.setFilter('bike-sel', selFilter()); },
    restyle() { if (S.on) { addLayers(); paint(); } },
    wake() { if (S.on) poll(); },
    layer: 'bike-docks',
    dock(id) {
      const i = S.docks ? S.docks.findIndex((d) => d[0] === id) : -1;
      if (i < 0) return null;
      const d = S.docks[i], s = S.status;
      return { id: d[0], name: d[1], lon: d[2], lat: d[3], cap: d[4], b: s ? s[i * 4] : null, e: s ? s[i * 4 + 1] : null, free: s ? s[i * 4 + 2] : null, open: s ? s[i * 4 + 3] : 1 };
    },
    nearest(here, n, withBikes) { return S.docks ? nearestDocks(S.docks, S.status, here, n, withBikes).map(({ d, m }) => ({ id: d[0], m })) : []; },
    search(words) { return (S.docks || []).filter((d) => { const n = d[1].toLowerCase(); return words.every((w) => n.includes(w)); }).slice(0, 4).map((d) => ({ id: d[0], name: d[1] })); },
    info: () => ({ at: S.at, failed: S.failed, known: !!S.status }),
  };
}
