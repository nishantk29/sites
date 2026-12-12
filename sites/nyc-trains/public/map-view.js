// The network map: MapLibre GL JS on OpenFreeMap tiles, with every station and line drawn as our own layers on top.
// MapLibre ships from /vendor/maplibre-gl/ (our own assets, so the page's CSP stays 'self') and loads only when this tab opens.
// What goes on the map and where it opens lives in mapgeo.js (tested); this file wires it to MapLibre and the page.
import { loadJson, esc } from './shared.js';
import { loadShapes } from './map.js';
import { STYLES, RANKS, stationFeatures, shapeFeatures, openBounds, cityBounds, matchStations, nearestPx, isDark } from './mapgeo.js';

const VENDOR = '/vendor/maplibre-gl/';
const PAD = { top: 36, left: 36, bottom: 36, right: 100 }; // wider on the right, where the zoom buttons sit
const FONT = ['Noto Sans Bold'];
const GLYPHS = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';
let lib = null;
const loadLib = () => lib ??= Promise.all([
  import(`${VENDOR}maplibre-gl.mjs`),
  new Promise((ok, no) => {
    const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `${VENDOR}maplibre-gl.css` });
    l.onload = ok; l.onerror = () => no(new Error('map css')); document.head.append(l);
  }),
]).then(([m]) => m.default || m).catch((e) => { lib = null; throw e; });

// One white shape per system, tinted per station by icon-color: a circle, a rounded square, a diamond.
function shapeImage(kind) {
  const S = 32, c = Object.assign(document.createElement('canvas'), { width: S, height: S }), g = c.getContext('2d');
  g.fillStyle = '#fff'; g.beginPath();
  if (kind === 'subway') g.arc(S / 2, S / 2, 14, 0, Math.PI * 2);
  else if (kind === 'lirr') g.roundRect(3, 3, S - 6, S - 6, 4);
  else { g.moveTo(S / 2, 0); g.lineTo(S, S / 2); g.lineTo(S / 2, S); g.lineTo(0, S / 2); g.closePath(); }
  g.fill();
  return g.getImageData(0, 0, S, S);
}

/**
 * ctx: { stations(), routeColor(s) -> hex, saved(id), selected(), here(), select(id|null), locate() -> Promise }
 * Returns { show(), refresh() }.
 */
export function initMapView(ctx) {
  const $ = (id) => document.getElementById(id);
  const stage = $('map-stage'), status = $('map-status'), find = $('map-search'), found = $('map-found'), box = $('net-map'), tiles = $('map-tiles');
  const S = { map: null, shapes: null, ready: false, styleDark: null, mode: 'open', tilesFailed: false, blank: false };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const say = (t) => { status.textContent = t; status.hidden = !t; };
  const theme = () => isDark(document.documentElement.dataset.theme, matchMedia('(prefers-color-scheme: dark)').matches);
  const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const warn = (on) => { tiles.hidden = !on; };

  const stationsNow = () => ctx.stations();
  const bounds = () => (S.mode === 'city' ? cityBounds(stationsNow()) : openBounds(stationsNow(), stationsNow().filter((s) => ctx.saved(s.id)).map((s) => s.id)));
  const fitOptions = () => ({ padding: PAD, maxZoom: 15, animate: false });
  const refit = () => { const b = bounds(); if (b && S.map) S.map.fitBounds(b, fitOptions()); };

  function youFeatures() {
    const me = ctx.here();
    return { type: 'FeatureCollection', features: me ? [{ type: 'Feature', geometry: { type: 'Point', coordinates: [me.lon, me.lat] }, properties: {} }] : [] };
  }

  // Our sources and layers, added after every style load (the basemap's own layers come with the style).
  function addOurs() {
    const m = S.map, ink = css('--ink'), bg = css('--bg'), accent = css('--accent');
    for (const k of ['subway', 'lirr', 'path']) if (!m.hasImage(`dot-${k}`)) m.addImage(`dot-${k}`, shapeImage(k), { sdf: true, pixelRatio: 2 });
    m.addSource('tracks', { type: 'geojson', data: shapeFeatures(S.shapes || []) });
    m.addSource('stations', { type: 'geojson', data: stationData() });
    m.addSource('you', { type: 'geojson', data: youFeatures() });
    const w = (a, b, c) => ['interpolate', ['linear'], ['zoom'], 8, a, 12, b, 16, c];
    m.addLayer({ id: 'tracks-casing', type: 'line', source: 'tracks', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': bg, 'line-opacity': 0.9, 'line-width': w(3, 6, 10) } });
    m.addLayer({ id: 'tracks', type: 'line', source: 'tracks', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': w(1.4, 3.2, 6) } });
    m.addLayer({ id: 'ring-saved', type: 'circle', source: 'stations', filter: ['==', ['get', 'saved'], 1], paint: { 'circle-radius': 15, 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': accent, 'circle-stroke-width': 3 } });
    m.addLayer({ id: 'ring-sel', type: 'circle', source: 'stations', filter: ['==', ['get', 'sel'], 1], paint: { 'circle-radius': 18, 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': ink, 'circle-stroke-width': 3 } });
    // Lowest importance first: layers above win both the drawing order and the label placement.
    for (const { rank, minzoom } of [...RANKS].reverse()) {
      const filter = ['==', ['get', 'rank'], rank];
      const size = (k) => ['interpolate', ['linear'], ['zoom'], 8, ['*', 0.4, k], 12, ['*', 0.62, k], 16, ['*', 0.9, k]];
      const k = ['case', ['==', ['get', 'big'], 1], 1.25, 1];
      const icon = ['match', ['get', 'sys'], 'lirr', 'dot-lirr', 'path', 'dot-path', 'dot-subway'];
      m.addLayer({ id: `dot-case-${rank}`, type: 'symbol', source: 'stations', minzoom, filter, layout: { 'icon-image': icon, 'icon-size': size(['*', 1.3, k]), 'icon-allow-overlap': true, 'icon-ignore-placement': true }, paint: { 'icon-color': ink } });
      m.addLayer({ id: `dot-${rank}`, type: 'symbol', source: 'stations', minzoom, filter, layout: { 'icon-image': icon, 'icon-size': size(k), 'icon-allow-overlap': true, 'icon-ignore-placement': true }, paint: { 'icon-color': ['get', 'color'] } });
    }
    for (const { rank, minzoom } of [...RANKS].reverse()) {
      m.addLayer({
        id: `label-${rank}`, type: 'symbol', source: 'stations', minzoom: Math.max(minzoom, rank === 3 ? 9 : 0), filter: ['==', ['get', 'rank'], rank],
        layout: { 'text-field': ['get', 'name'], 'text-font': FONT, 'text-size': 15, 'text-variable-anchor': ['top', 'bottom', 'left', 'right'], 'text-radial-offset': 0.9, 'text-max-width': 8, 'text-padding': 6, 'symbol-sort-key': ['-', 4, ['get', 'rank']] },
        paint: { 'text-color': ink, 'text-halo-color': bg, 'text-halo-width': 3, 'text-halo-blur': 0.5 },
      });
    }
    // Invisible dot blockers above the labels: MapLibre places higher layers first, so every name steps around every dot it would cover.
    for (const { rank, minzoom } of RANKS) {
      const icon = ['match', ['get', 'sys'], 'lirr', 'dot-lirr', 'path', 'dot-path', 'dot-subway'];
      m.addLayer({ id: `block-${rank}`, type: 'symbol', source: 'stations', minzoom, filter: ['==', ['get', 'rank'], rank], layout: { 'icon-image': icon, 'icon-size': ['interpolate', ['linear'], ['zoom'], 8, 0.5, 12, 0.8, 16, 1.1], 'icon-allow-overlap': false, 'icon-ignore-placement': false, 'icon-padding': 2 }, paint: { 'icon-opacity': 0 } });
    }
    m.addLayer({ id: 'you-ring', type: 'circle', source: 'you', paint: { 'circle-radius': 20, 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': accent, 'circle-stroke-width': 3, 'circle-stroke-opacity': 0.5 } });
    m.addLayer({ id: 'you', type: 'circle', source: 'you', paint: { 'circle-radius': 7, 'circle-color': accent, 'circle-stroke-color': ink, 'circle-stroke-width': 2.5 } });
  }

  const stationData = () => stationFeatures(stationsNow(), { saved: ctx.saved, selected: ctx.selected(), color: ctx.routeColor });
  const dotLayers = () => RANKS.map((r) => `dot-${r.rank}`).filter((id) => S.map.getLayer(id));

  function paintData() {
    if (!S.ready) return;
    S.map.getSource('stations')?.setData(stationData());
    S.map.getSource('you')?.setData(youFeatures());
  }

  // A style of our own with no basemap, used when OpenFreeMap cannot be reached: stations and lines still draw.
  const blankStyle = () => ({ version: 8, glyphs: GLYPHS, sources: {}, layers: [{ id: 'background', type: 'background', paint: { 'background-color': css('--bg') } }] });

  function loadStyle(blank) {
    S.ready = false; S.blank = blank; S.styleDark = theme();
    S.map.setStyle(blank ? blankStyle() : STYLES[S.styleDark ? 'dark' : 'light'], { diff: false });
  }

  function create(maplibregl) {
    const m = S.map = new maplibregl.Map({
      container: box, style: STYLES[theme() ? 'dark' : 'light'], bounds: bounds() || undefined, fitBoundsOptions: fitOptions(),
      attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, maxZoom: 17, minZoom: 6, fadeDuration: 0,
      maxBounds: [[-75.6, 39.7], [-71.5, 41.8]], cooperativeGestures: false,
    });
    m.touchZoomRotate.disableRotation();
    m.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left');
    // MapLibre opens the compact credit until the first drag; start it closed so it never covers station names (the credit stays one tap away).
    const closeCredit = () => { const c = box.querySelector('.maplibregl-ctrl-attrib'); if (c) { c.classList.remove('maplibregl-compact-show'); c.removeAttribute('open'); } };
    closeCredit(); m.once('idle', closeCredit);
    S.styleDark = theme();
    box.map = m; // lets tests read the camera and project a station to a pixel
    const cv = m.getCanvas();
    cv.setAttribute('role', 'application'); cv.setAttribute('aria-roledescription', 'map');
    cv.setAttribute('aria-label', 'Map of every subway, LIRR and PATH station. Arrow keys move the map, plus and minus zoom, Enter opens the station nearest the middle.');

    m.on('style.load', () => { addOurs(); S.ready = true; if (S.mode) refit(); /* the first fit can run before the stations load */ box.dataset.ready = '1'; box.dataset.basemap = S.blank ? 'none' : 'tiles'; if (S.blank) warn(true); });
    m.on('error', (e) => {
      const failedStyle = !S.ready && !S.blank;
      const failedTile = S.ready && !S.blank && e.sourceId === 'openmaptiles';
      if (failedStyle) { warn(true); loadStyle(true); } else if (failedTile) { S.tilesFailed = true; warn(true); }
    });
    m.on('idle', () => { if (S.ready && !S.blank && !S.tilesFailed) warn(false); S.tilesFailed = false; box.dataset.zoom = m.getZoom().toFixed(2); });
    m.on('zoomend', () => { box.dataset.zoom = m.getZoom().toFixed(2); });
    m.on('movestart', (e) => { if (e.originalEvent) S.mode = null; });
    m.on('click', (e) => {
      const r = 22; // a finger is wider than a dot
      const hits = m.queryRenderedFeatures([[e.point.x - r, e.point.y - r], [e.point.x + r, e.point.y + r]], { layers: dotLayers() });
      const pts = hits.map((f) => ({ id: f.properties.id, ...m.project(f.geometry.coordinates), rank: f.properties.rank }));
      const best = nearestPx(pts, e.point.x, e.point.y, r + 4);
      if (!best) { ctx.select(null); say(''); return; }
      choose(best.id);
    });
    cv.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') { ctx.select(null); say(''); ev.preventDefault(); }
      else if (ev.key === '0') { fit(); ev.preventDefault(); }
      else if (ev.key === 'Enter' || ev.key === ' ') {
        const c = m.project(m.getCenter());
        const pts = stationsNow().map((s) => ({ id: s.id, ...m.project([s.lon, s.lat]) }));
        const near = nearestPx(pts, c.x, c.y, 90);
        if (!near) say('No station near the middle. Zoom in or move the map.'); else { say(''); choose(near.id); }
        ev.preventDefault();
      }
    });
    new ResizeObserver(() => { m.resize(); if (S.mode) refit(); }).observe(stage);
    new MutationObserver(restyle).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', restyle);
  }

  // The theme toggle and the system setting both swap the basemap and our colours.
  function restyle() { if (S.map && theme() !== S.styleDark) loadStyle(S.blank); else if (S.map && S.blank) loadStyle(true); }

  function choose(id) {
    ctx.select(id);
    if (innerWidth < 900) $('map-detail').scrollIntoView({ block: 'nearest', behavior: reduce.matches ? 'auto' : 'smooth' });
  }
  const fit = () => { S.mode = 'city'; refit(); };
  const zoomBy = (d) => S.map?.easeTo({ zoom: S.map.getZoom() + d, duration: reduce.matches ? 0 : 200 });
  $('zoom-in').addEventListener('click', () => zoomBy(1));
  $('zoom-out').addEventListener('click', () => zoomBy(-1));
  $('zoom-fit').addEventListener('click', fit);

  // ---------- find a station, and near me ----------
  function focusOn(id) {
    const s = stationsNow().find((x) => x.id === id);
    if (!s || !S.map) return;
    S.mode = null;
    S.map.easeTo({ center: [s.lon, s.lat], zoom: Math.max(S.map.getZoom(), 14), duration: reduce.matches ? 0 : 400 });
    choose(id);
  }
  function renderFound() {
    if (!find.value.trim()) { found.hidden = true; found.innerHTML = ''; return; }
    const hits = matchStations(stationsNow(), find.value);
    found.hidden = false;
    found.innerHTML = hits.length
      ? hits.map((s) => `<li><button type="button" class="found-row" data-find="${esc(s.id)}">${esc(s.name)} <span class="pick-sys">${{ subway: 'Subway', lirr: 'LIRR', path: 'PATH' }[s.sys]}${(s.routes || []).length && s.sys === 'subway' ? `, ${s.routes.join(' ')}` : ''}</span></button></li>`).join('')
      : '<li class="none" role="status">No stations match.</li>';
  }
  find.addEventListener('input', renderFound);
  find.addEventListener('keydown', (e) => { if (e.key === 'Enter') found.querySelector('[data-find]')?.click(); });
  found.addEventListener('click', (e) => {
    const b = e.target.closest('[data-find]');
    if (!b) return;
    find.value = ''; renderFound();
    focusOn(b.dataset.find);
  });

  $('map-near').addEventListener('click', async () => {
    const b = $('map-near');
    b.disabled = true; b.setAttribute('aria-busy', 'true'); say('Finding your location…');
    const r = await ctx.locate();
    b.disabled = false; b.removeAttribute('aria-busy');
    if (r.error) { say(r.error); return; }
    say('Your location is on the map.');
    paintData();
    S.mode = null;
    S.map?.easeTo({ center: [r.here.lon, r.here.lat], zoom: Math.max(S.map.getZoom(), 13.5), duration: reduce.matches ? 0 : 400 });
  });

  async function loadTracks() {
    S.shapes = await loadShapes(loadJson);
    if (S.shapes && S.ready) S.map.getSource('tracks')?.setData(shapeFeatures(S.shapes));
  }

  let starting = null;
  return {
    show() {
      if (!S.map && !starting) {
        starting = Promise.all([loadLib(), loadShapes(loadJson)]).then(([maplibregl, shapes]) => { S.shapes = shapes; create(maplibregl); })
          .catch(() => { starting = null; say('The map could not start. Check your connection and reopen the map.'); });
      }
      renderFound();
      starting?.then(() => { S.map?.resize(); if (S.mode) refit(); });
      if (S.shapes === null && S.map) loadTracks();
    },
    refresh() { paintData(); },
  };
}
