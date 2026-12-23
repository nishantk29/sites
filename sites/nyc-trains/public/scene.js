// The 3D city: sky, haze, light and buildings that suit the hour in New York. Colours only; no data is fetched here.
const PAL = {
  day: { sky: ['#4a96e0', '#a9d3f2', '#e3f0fa'], land: '#e3e9ec', water: '#7fb6dc', park: '#bcd9b2', bld: ['#8aa3bd', '#b7c4d1', '#eef0f2'], light: ['#ffffff', 0.4, [1.5, 210, 55]], bridge: ['#c9d2da', '#5b6b7b'] },
  dusk: { sky: ['#16224a', '#f0935f', '#ffcf9a'], land: '#2f3350', water: '#101b3a', park: '#2a4140', bld: ['#2f3452', '#7d5f78', '#e08f6b'], light: ['#ffb07a', 0.5, [1.5, 250, 50]], bridge: ['#b58a7a', '#2a2438'] },
  night: { sky: ['#070c20', '#1f2a58', '#3b467c'], land: '#1b2033', water: '#0a1226', park: '#1b302e', bld: ['#232a4a', '#4a4667', '#b98a62'], light: ['#9fb4ff', 0.3, [1.5, 210, 55]], bridge: ['#7e86b0', '#0f1328'] },
};

/** Which look to use: the dark theme is night; otherwise dusk near sunrise and sunset in New York, else day. */
export function period(dark, now = new Date()) {
  if (dark) return 'night';
  const h = Number(new Intl.DateTimeFormat('en-US', { hour: 'numeric', hour12: false, timeZone: 'America/New_York' }).format(now)) % 24;
  return (h >= 5 && h < 7) || (h >= 17 && h < 20) ? 'dusk' : 'day';
}

const BASE_LAND = /park|wood|grass|landcover|landuse/;

/** Recolour the basemap, then raise the buildings (from zoom 11, 1.7 times their height) with sky and light. Needs the style loaded. */
export function applyScene(m, { dark, source, before }) {
  const p = PAL[period(dark)];
  for (const l of m.getStyle().layers) {
    const { id, type } = l;
    if (id.startsWith('tracks') || id.startsWith('ring') || id.startsWith('you') || id.startsWith('dot') || id.startsWith('label') || id.startsWith('block') || id.startsWith('bikes')) continue;
    if (type === 'background') m.setPaintProperty(id, 'background-color', p.land);
    else if (type === 'fill' && /water/.test(id)) m.setPaintProperty(id, 'fill-color', p.water);
    else if (type === 'fill' && BASE_LAND.test(id)) m.setPaintProperty(id, 'fill-color', p.park);
    else if (type === 'fill' && id !== 'building') m.setPaintProperty(id, 'fill-color', p.land);
  }
  const H = ['coalesce', ['get', 'render_height'], 10];
  if (m.getLayer('buildings-3d')) m.removeLayer('buildings-3d');
  m.addLayer({
    id: 'buildings-3d', type: 'fill-extrusion', source, 'source-layer': 'building', minzoom: 11, filter: ['!=', ['get', 'hide_3d'], true],
    paint: {
      'fill-extrusion-color': ['interpolate', ['linear'], H, 5, p.bld[2], 45, p.bld[1], 180, p.bld[0]],
      'fill-extrusion-height': ['*', H, 1.7],
      'fill-extrusion-base': ['*', ['coalesce', ['get', 'render_min_height'], 0], 1.7],
      'fill-extrusion-vertical-gradient': true, 'fill-extrusion-opacity': 1,
    },
  }, before);
  // Bridges: the openfreemap tiles mark them, so draw them as bold steel bands with a dark edge above the water.
  for (const id of ['bridges-edge', 'bridges-deck']) if (m.getLayer(id)) m.removeLayer(id);
  const br = ['all', ['==', ['get', 'brunnel'], 'bridge'], ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'rail', 'transit']]]];
  const w = (a, b) => ['interpolate', ['exponential', 1.5], ['zoom'], 11, a, 15, b];
  m.addLayer({ id: 'bridges-edge', type: 'line', source, 'source-layer': 'transportation', minzoom: 10, filter: br, layout: { 'line-cap': 'butt' }, paint: { 'line-color': p.bridge[1], 'line-width': w(2.6, 10) } }, before);
  m.addLayer({ id: 'bridges-deck', type: 'line', source, 'source-layer': 'transportation', minzoom: 10, filter: br, layout: { 'line-cap': 'butt' }, paint: { 'line-color': p.bridge[0], 'line-width': w(1.4, 6) } }, before);
  m.setSky({ 'sky-color': p.sky[0], 'horizon-color': p.sky[1], 'fog-color': p.sky[2], 'sky-horizon-blend': 0.7, 'horizon-fog-blend': 0.8, 'fog-ground-blend': 0.6 });
  m.setLight({ anchor: 'viewport', color: p.light[0], intensity: p.light[1], position: p.light[2] });
}

/** Put the basemap back the way the style drew it (the caller reloads the style). */
export const sceneColors = (dark) => PAL[period(dark)];
