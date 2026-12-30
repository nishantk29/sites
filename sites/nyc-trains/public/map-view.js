// The network map: MapLibre GL JS on OpenFreeMap tiles, with every station and line drawn as our own layers on top.
// MapLibre ships from /vendor/maplibre-gl/ (our own assets, so the page's CSP stays 'self') and loads only when this tab opens.
// What goes on the map and where it opens lives in mapgeo.js (tested); this file wires it to MapLibre and the page.
import { loadJson, esc } from './shared.js';
import { loadShapes } from './map.js';
import { initTrainLayer, LINES } from './train-layer.js';
import { initBikeLayer, dockLine } from './bike-layer.js';
import { tripBlock, setTripFrom } from './handoff.js';
import { readDocks, writeDocks, MAX_DOCKS } from './docks.js';
import { bulletOf } from './trains.js';
import { readableOn } from './contrast.js';
import { consistOf, carSvg } from './cars.js';
import { STYLES, RANKS, stationFeatures, shapeFeatures, openBounds, cityBounds, matchStations, nearestPx, isDark } from './mapgeo.js';
import { applyScene } from './scene.js';
import { FALLBACK_ID, insteadNote } from './order.js';

const VENDOR = '/vendor/maplibre-gl/';
const PAD = { top: 36, left: 36, bottom: 36, right: 100 }; // wider on the right, where the zoom buttons sit
const FONT = ['Noto Sans Bold'];
const GLYPHS = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';
const THREE_KEY = 'nyc-trains:map3d', SLOW_KEY = 'nyc-trains:map3d-slow', LINES_KEY = 'nyc-trains:lines', BIKES_KEY = 'nyc-trains:bikes-on';
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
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
  const S = { map: null, shapes: null, ready: false, styleDark: null, mode: 'open', tilesFailed: false, blank: false, trains: null, three: ((v) => (v === null ? store.get(SLOW_KEY) !== '1' : v !== '0'))(store.get(THREE_KEY)), train: null, bikes: null, dock: null };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const say = (t) => { status.textContent = t; status.hidden = !t; };
  const theme = () => isDark(document.documentElement.dataset.theme, matchMedia('(prefers-color-scheme: dark)').matches);
  const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const warn = (on) => { tiles.hidden = !on; };

  const stationsNow = () => ctx.stations();
  const bounds = () => (S.mode === 'city' ? cityBounds(stationsNow()) : openBounds(stationsNow(), stationsNow().filter((s) => ctx.saved(s.id)).map((s) => s.id)));
  // In the Map tab on a laptop, Lines, Bikes and the key sit on the map's bottom edge, so keep stations clear of them.
  const overlaid = matchMedia('(min-width: 1000px)');
  const pad = () => (overlaid.matches && $('views').dataset.tab === 'map' ? { ...PAD, bottom: 84 } : PAD);
  const fitOptions = () => ({ padding: pad(), maxZoom: 15, animate: false });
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
    if (S.three) addBuildings();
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
    S.bikes?.restyle();
    m.addLayer({ id: 'you-ring', type: 'circle', source: 'you', paint: { 'circle-radius': 20, 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': accent, 'circle-stroke-width': 3, 'circle-stroke-opacity': 0.5 } });
    m.addLayer({ id: 'you', type: 'circle', source: 'you', paint: { 'circle-radius': 7, 'circle-color': accent, 'circle-stroke-color': ink, 'circle-stroke-width': 2.5 } });
  }

  // 3D: buildings rise from the basemap's own vector tiles, from zoom 14 only, so a phone never extrudes the whole city.
  function addBuildings() {
    const m = S.map;
    if (S.blank || m.getLayer('buildings-3d')) return;
    const src = Object.entries(m.getStyle().sources || {}).find(([, v]) => v.type === 'vector')?.[0];
    if (!src) return;
    applyScene(m, { dark: theme(), source: src, before: m.getLayer('tracks-casing') ? 'tracks-casing' : undefined });
  }

  // A phone that cannot draw the 3D city at a steady pace gets the flat map instead, unless the person chose 3D themselves.
  // Judged once, over about three seconds a little after the map has settled; the verdict is remembered for next time.
  function watchSpeed() {
    if (S.watched || store.get(THREE_KEY) !== null || !S.three) return;
    S.watched = true;
    setTimeout(() => {
      const t0 = performance.now(); let n = 0;
      const tick = (now) => {
        if (!S.three || store.get(THREE_KEY) !== null || document.hidden || !box.offsetParent) return; // chosen, left or hidden: no verdict
        n++;
        if (now - t0 < 3000) { requestAnimationFrame(tick); return; }
        if ((now - t0) / n > 36) { store.set(SLOW_KEY, '1'); box.dataset.flat = 'slow'; set3d(false, false, false); }
      };
      requestAnimationFrame(tick);
    }, 3000);
  }

  function set3d(on, animate = true, remember = true) {
    S.three = on;
    if (remember) store.set(THREE_KEY, on ? '1' : '0');
    const b = $('map-3d');
    b.setAttribute('aria-pressed', String(on));
    box.dataset.view = on ? '3d' : '2d';
    const m = S.map;
    if (!m) return;
    m.setPixelRatio(Math.min(devicePixelRatio || 1, on ? 1.5 : 2));
    S.trains?.set3d(on);
    const d = animate && !reduce.matches ? 600 : 0;
    if (on) {
      m.dragRotate.enable(); m.touchPitch.enable(); m.touchZoomRotate.enableRotation();
      if (S.ready) addBuildings();
      S.mode = null;
      m.easeTo({ pitch: 55, bearing: -17, zoom: Math.max(m.getZoom(), 14.2), duration: d });
    } else {
      m.dragRotate.disable(); m.touchPitch.disable(); m.touchZoomRotate.disableRotation();
      if (m.getLayer('buildings-3d')) { m.removeLayer('buildings-3d'); loadStyle(false); } // the scene recoloured the basemap: draw it fresh
      m.easeTo({ pitch: 0, bearing: 0, duration: d });
    }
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

  // A basemap host that hangs never raises an error, so stop waiting after 10 seconds and draw our own lines and stations.
  const STYLE_WAIT_MS = 10_000;
  function watchStyle() {
    clearTimeout(S.styleTimer);
    S.styleTimer = setTimeout(() => { if (!S.ready && !S.blank) { warn(true); loadStyle(true); } }, STYLE_WAIT_MS);
  }
  function loadStyle(blank) {
    S.ready = false; S.blank = blank; S.styleDark = theme();
    S.map.setStyle(blank ? blankStyle() : STYLES[S.styleDark ? 'dark' : 'light'], { diff: false });
    watchStyle();
  }

  function create(maplibregl) {
    const m = S.map = new maplibregl.Map({
      container: box, style: STYLES[theme() ? 'dark' : 'light'], bounds: bounds() || undefined, fitBoundsOptions: fitOptions(),
      attributionControl: false, dragRotate: false, pitchWithRotate: true, touchPitch: false, maxZoom: 17, minZoom: 6, fadeDuration: 0, maxPitch: 72,
      pixelRatio: Math.min(devicePixelRatio || 1, S.three ? 1.5 : 2),
      maxBounds: [[-75.6, 39.7], [-71.5, 41.8]], cooperativeGestures: false,
    });
    m.touchZoomRotate.disableRotation();
    box.trains = S.trains = initTrainLayer({
      map: m, stage, loadJson, reduce,
      onStatus: (text, state) => { live.textContent = text; live.dataset.state = state; },
    });
    box.bikes = S.bikes = initBikeLayer({ map: m, onChange: () => { if (S.dock) renderDock(); } });
    if (store.get(BIKES_KEY) === '1') setBikes(true);
    m.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left');
    // The credit shows in full first, then folds to its button after five seconds, or on the first drag (MapLibre) or tap.
    // OpenStreetMap's attribution guidelines ask for it to be seen without a tap before it may fold.
    const closeCredit = () => { const c = box.querySelector('.maplibregl-ctrl-attrib'); if (c) { c.classList.remove('maplibregl-compact-show'); c.removeAttribute('open'); } };
    const shown = new MutationObserver(() => { if (box.querySelector('.maplibregl-ctrl-attrib.maplibregl-compact-show')) { shown.disconnect(); setTimeout(closeCredit, 5000); } });
    shown.observe(box, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
    m.once('click', closeCredit);
    S.styleDark = theme();
    box.map = m; // lets tests read the camera and project a station to a pixel
    const cv = m.getCanvas();
    cv.setAttribute('role', 'application'); cv.setAttribute('aria-roledescription', 'map');
    cv.setAttribute('aria-label', 'Map of every subway, LIRR and PATH station. Arrow keys move the map, plus and minus zoom, Enter opens the station nearest the middle.');

    watchStyle();
    addEventListener('online', () => { if (S.blank) loadStyle(false); });
    m.on('style.load', () => { addOurs(); S.ready = true; if (S.mode) refit(); /* the first fit can run before the stations load */ box.dataset.ready = '1'; box.dataset.basemap = S.blank ? 'none' : 'tiles'; if (S.blank) warn(true); });
    m.on('error', (e) => {
      const failedStyle = !S.ready && !S.blank;
      const failedTile = S.ready && !S.blank && e.sourceId === 'openmaptiles';
      if (failedStyle) { warn(true); loadStyle(true); } else if (failedTile) { S.tilesFailed = true; warn(true); }
    });
    m.once('idle', () => { if (S.three) watchSpeed(); });
    m.on('idle', () => { if (S.ready && !S.blank && !S.tilesFailed) warn(false); S.tilesFailed = false; box.dataset.zoom = m.getZoom().toFixed(2); });
    m.on('zoomend', () => { box.dataset.zoom = m.getZoom().toFixed(2); });
    m.on('movestart', (e) => { if (e.originalEvent) { S.mode = null; if (S.ride) { stopRide(); renderTrain(); } } });
    m.on('click', (e) => {
      const t = S.trains?.hit(e.point);
      if (t) { pickTrain(t[0]); reveal(); return; }
      // Looked up in the dock data, not in what is painted, so a dock can be tapped while the map is still drawing.
      if (S.bikes?.on() && m.getZoom() >= 12) {
        const d = S.bikes.nearest({ lat: e.lngLat.lat, lon: e.lngLat.lng }, 1).map(({ id }) => S.bikes.dock(id))[0];
        if (d && nearestPx([{ id: d.id, ...m.project([d.lon, d.lat]) }], e.point.x, e.point.y, 18)) { pickDock(d.id); reveal(); return; }
      }
      const r = 22; // a finger is wider than a dot
      const hits = m.queryRenderedFeatures([[e.point.x - r, e.point.y - r], [e.point.x + r, e.point.y + r]], { layers: dotLayers() });
      const pts = hits.map((f) => ({ id: f.properties.id, ...m.project(f.geometry.coordinates), rank: f.properties.rank }));
      const best = nearestPx(pts, e.point.x, e.point.y, r + 4);
      if (!best) { closeCard(); ctx.select(null); say(''); return; }
      choose(best.id);
    });
    cv.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') { closeCard(); ctx.select(null); say(''); ev.preventDefault(); }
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

  // ---------- a train's card: line, where it is going, its next stops ----------
  const live = $('map-live');
  const stopNames = () => S.stopNames ??= new Map(stationsNow().filter((s) => s.sys === 'subway').flatMap((s) => (s.stopIds || []).map((id) => [id, s.name])));
  const mins = (t, now) => { const m = Math.round((t - now) / 60); return m <= 0 ? 'Now' : `${m} min`; };
  function pickTrain(id) {
    if (S.ride && S.ride !== id) stopRide();
    if (id) setDock(null);
    S.train = id; S.trains.select(id);
    if (id) { ctx.select(null); say(''); }
    renderTrain();
  }
  function renderTrain() {
    const t = S.train && S.trains?.train(S.train);
    if (!t) { S.trains?.select(null); S.train = null; if (!S.dock) ctx.card(null); return; }
    const [, route, , stops, times, dest] = t;
    const now = S.trains.now(), names = stopNames();
    const color = ctx.routeColorOf(route);
    const fg = readableOn(color.bg, color.fg);
    const ahead = stops.map((s, i) => [s, times[i]]).filter(([, tt]) => tt >= now - 30).slice(0, S.ride === S.train ? 12 : 4);
    const info = S.trains.info();
    ctx.card(`<section class="card map-card" data-testid="train-card"><div class="train-head"><span class="bullet tb" style="background:#${esc(color.bg)};color:#${esc(fg)}">${esc(bulletOf(route))}</span>`
      + `<div class="train-dest"><h2>To ${esc(names.get(dest) || dest)}</h2><span>${esc(lineWord(route))}</span></div>`
      + '<button type="button" class="nk-btn nk-btn--secondary icon-only" data-card-close aria-label="Close train details"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>'
      + (ahead.length ? `<ol class="train-next">${ahead.map(([s, tt]) => `<li><span>${esc(names.get(s) || s)}</span><span>${mins(tt, now)}</span></li>`).join('')}</ol>` : '<p class="train-note">At the end of its run.</p>')
      + `<button type="button" class="ride" data-ride aria-pressed="${S.ride === S.train}">${S.ride === S.train ? 'Stop riding' : 'Ride along'}</button>`
      + carBlock(route)
      + `<p class="train-note">${info.offline ? 'Offline: times as of the last update.' : 'Place estimated from the next arrival times.'}</p></section>`);
  }
  // The car this line usually runs. The feed does not name the car, so a line with more than one lists them all.
  function carBlock(route) {
    const c = consistOf(route);
    if (!c) return '';
    const names = c.models.length > 1 ? `${c.models.slice(0, -1).join(', ')} or ${c.models.at(-1)}` : c.model;
    return `<figure class="train-car" data-testid="train-car">${carSvg(c.model)}<figcaption>${c.models.length > 1
      ? `This line runs ${esc(names)} cars. The live feed does not say which this one is. Drawn: ${esc(c.model)}.`
      : `Usually ${esc(names)} cars, ${c.cars} to a train.`}</figcaption></figure>`
      + `<p class="detail-link"><a href="/learn/trains#${c.model.toLowerCase().replace(/a$/, '')}">About the ${esc(c.model)}</a></p>`;
  }
  const lineWord = (route) => (route.endsWith('X') ? `${bulletOf(route)} express` : bulletOf(route) === 'S' ? 'Shuttle' : `${route} train`);
  // Ride along: the camera stays on one train and turns to face the way it goes (in 3D). Dragging the map lets go.
  function stopRide() { S.ride = null; cancelAnimationFrame(S.rideRaf); }
  function ride(on) {
    const m = S.map;
    if (!on || !m || !S.train) { stopRide(); renderTrain(); return; }
    S.ride = S.train; S.mode = null;
    if (innerWidth < 768) stage.scrollIntoView({ block: 'start', behavior: reduce.matches ? 'auto' : 'smooth' }); // map on top, the next stops just under it
    m.easeTo({ zoom: Math.max(m.getZoom(), 15.2), pitch: S.three ? 62 : 0, duration: reduce.matches ? 0 : 700 });
    let anchor = null;
    const step = () => {
      if (!S.ride) return;
      const p = S.trains.points().find((q) => q.id === S.ride);
      if (!p) { stopRide(); renderTrain(); return; }
      const c = m.unproject([p.x, p.y]), at = m.getCenter();
      const opts = { center: [at.lng + (c.lng - at.lng) * 0.25, at.lat + (c.lat - at.lat) * 0.25] };
      if (S.three && !reduce.matches) {
        anchor ??= c;
        const dx = (c.lng - anchor.lng) * Math.cos(c.lat * Math.PI / 180), dy = c.lat - anchor.lat;
        if (Math.hypot(dx, dy) > 5e-5) { // about 5 m of travel: a steady heading
          const want = Math.atan2(dx, dy) * 180 / Math.PI, b = m.getBearing();
          opts.bearing = b + ((want - b + 540) % 360 - 180) * 0.35; anchor = c;
        }
      }
      m.jumpTo(opts);
      S.rideRaf = requestAnimationFrame(step);
    };
    S.rideRaf = requestAnimationFrame(step);
    renderTrain();
  }
  function closeCard() { stopRide(); if (S.train) pickTrain(null); if (S.dock) pickDock(null); }
  $('map-detail').addEventListener('click', (e) => {
    if (e.target.closest('[data-ride]')) { ride(S.ride !== S.train); return; }
    if (e.target.closest('[data-card-close]')) { closeCard(); return; }
    const from = e.target.closest('[data-trip-from]');
    if (from && S.dock) { const d = S.bikes.dock(S.dock); setTripFrom(from.dataset.tripFrom === 'set' && d ? { lat: d.lat, lon: d.lon, name: d.name } : null); renderDock(); return; }
    const save = e.target.closest('[data-dock-save]');
    if (save && S.dock) {
      const mine = readDocks();
      if (mine.includes(S.dock)) writeDocks(mine.filter((x) => x !== S.dock));
      else if (mine.length < MAX_DOCKS) writeDocks([...mine, S.dock]);
      renderDock(); ctx.docksChanged?.();
    }
  });

  // ---------- bike share ----------
  function setBikes(on) {
    store.set(BIKES_KEY, on ? '1' : '0');
    const b = $('map-bikes');
    b.setAttribute('aria-pressed', String(on));
    S.bikes?.set(on);
    if (!on && S.dock) pickDock(null);
  }
  $('map-bikes').addEventListener('click', () => setBikes(!(S.bikes?.on())));
  function setDock(id) { S.dock = id; S.bikes?.select(id); }
  function pickDock(id) {
    if (id) { S.train = null; S.trains?.select(null); ctx.select(null); say(''); }
    setDock(id);
    renderDock();
  }
  function renderDock() {
    const d = S.dock && S.bikes?.dock(S.dock);
    if (!d) { setDock(null); if (!S.train) ctx.card(null); return; }
    const info = S.bikes.info();
    const saved = readDocks().includes(d.id);
    const full = !saved && readDocks().length >= MAX_DOCKS;
    const when = info.at ? new Date(info.at * 1000).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' }) : '';
    const old = info.at && Date.now() / 1000 - info.at > 180;
    ctx.card(`<section class="card map-card" data-testid="dock-detail"><div class="train-head"><span class="bullet tb dock-mark" aria-hidden="true">${d.b === null ? '' : d.b + d.e}</span>`
      + `<div class="train-dest"><h2>${esc(d.name)}</h2><span>Bike share dock ${esc(d.id)}</span></div>`
      + '<button type="button" class="nk-btn nk-btn--secondary icon-only" data-card-close aria-label="Close dock details"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>'
      + `<p class="dock-line" data-testid="dock-line">${d.b === null ? (info.failed ? 'Bike counts could not load.' : 'Loading bike counts…') : esc(dockLine(d.b, d.e, d.free, d.open))}</p>`
      + (d.b !== null && (old || info.failed) ? `<p class="train-note">As of ${esc(when)}${info.failed ? ', the latest update failed' : ''}.</p>` : '')
      + `<div class="detail-foot"><button type="button" class="nk-btn ${saved ? 'nk-btn--danger' : 'nk-btn--secondary'}" data-dock-save ${full ? 'aria-disabled="true"' : ''}>${saved ? 'Remove dock' : 'Save dock'}</button></div>`
      + `${tripBlock({ lat: d.lat, lon: d.lon, name: d.name }, esc)}</section>`);
  }
  setInterval(() => { if (S.train && !document.hidden) renderTrain(); }, 15000);

  // ---------- 3D and the line picker ----------
  $('map-3d').addEventListener('click', () => set3d(!S.three));
  const pick = $('line-pick'), linesBtn = $('map-lines');
  let lines = (store.get(LINES_KEY) || '').split(',').filter((l) => LINES.includes(l));
  if (!lines.length) lines = [...LINES];
  function renderLines() {
    pick.innerHTML = `<div class="line-pick-all"><button type="button" class="nk-btn nk-btn--secondary" data-lines="all">All lines</button><button type="button" class="nk-btn nk-btn--secondary" data-lines="none">None</button></div>`
      + `<div class="line-pick-grid">${LINES.map((l) => { const c = ctx.routeColorOf(l === 'S' ? 'GS' : l); return `<button type="button" class="line-chip" data-pick-line="${l}" aria-pressed="${lines.includes(l)}" aria-label="${l === 'S' ? 'Shuttles' : l === 'SI' ? 'Staten Island Railway' : `${l} train`}"><span class="bullet tb" style="background:#${c.bg};color:#${readableOn(c.bg, c.fg)}">${l}</span></button>`; }).join('')}</div>`;
    linesBtn.querySelector('span').textContent = lines.length === LINES.length ? 'Lines' : lines.length ? `${lines.length} line${lines.length === 1 ? '' : 's'}` : 'No lines';
  }
  function setLines(next) {
    lines = next;
    store.set(LINES_KEY, lines.join(','));
    renderLines();
    S.trains?.setLines(lines);
  }
  // One Layers button holds Lines, Bikes, 3D and the key; it closes on a tap elsewhere or Escape.
  const layersBtn = $('map-layers'), layersPanel = $('layers-panel');
  const showLayers = (on) => { layersPanel.hidden = !on; layersBtn.setAttribute('aria-expanded', String(on)); };
  layersBtn.addEventListener('click', () => showLayers(layersPanel.hidden));
  layersPanel.addEventListener('click', (e) => { if (e.target.closest('button')) showLayers(false); }); // one choice per opening keeps the map clear
  document.addEventListener('pointerdown', (e) => { if (!layersPanel.hidden && !e.target.closest('.maplayers')) showLayers(false); });
  stage.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !layersPanel.hidden) { showLayers(false); layersBtn.focus(); } });
  linesBtn.addEventListener('click', () => { showLayers(false); const open = pick.hidden; pick.hidden = !open; linesBtn.setAttribute('aria-expanded', String(open)); });
  pick.addEventListener('click', (e) => {
    const all = e.target.closest('[data-lines]');
    if (all) { setLines(all.dataset.lines === 'all' ? [...LINES] : []); return; }
    const b = e.target.closest('[data-pick-line]');
    if (!b) return;
    const l = b.dataset.pickLine;
    setLines(lines.includes(l) ? lines.filter((x) => x !== l) : LINES.filter((x) => x === l || lines.includes(x)));
  });
  renderLines();

  function choose(id, scroll = true) {
    if (id && S.train) pickTrain(null);
    if (id && S.dock) pickDock(null);
    ctx.select(id);
    if (scroll) reveal();
  }
  // On a phone the details sit under the map, so bring them into view; from 768px they are beside it.
  // Beside the station list on a laptop they share the map's column, which fills the window once the tile wall is scrolled past.
  function reveal() {
    const behavior = reduce.matches ? 'auto' : 'smooth';
    if (innerWidth < 768) $('map-detail').scrollIntoView({ block: 'nearest', behavior });
    else if ($('views').dataset.tab === 'stations' && $('views').getBoundingClientRect().top > 0) $('views').scrollIntoView({ block: 'start', behavior });
  }
  const fit = () => { S.mode = 'city'; refit(); };
  const zoomBy = (d) => S.map?.easeTo({ zoom: S.map.getZoom() + d, duration: reduce.matches ? 0 : 200 });
  $('zoom-in').addEventListener('click', () => zoomBy(1));
  $('zoom-out').addEventListener('click', () => zoomBy(-1));
  $('zoom-fit').addEventListener('click', fit);

  // ---------- find a station, and near me ----------
  function focusOn(id, scroll) {
    const s = stationsNow().find((x) => x.id === id);
    if (!s) return;
    S.mode = null;
    // Picked before the map has started: open the station now and move the camera once the map is ready.
    if (S.map) S.map.easeTo({ center: [s.lon, s.lat], zoom: Math.max(S.map.getZoom(), 14), duration: reduce.matches ? 0 : 400 });
    else S.pending = [s.lon, s.lat];
    choose(id, scroll);
  }
  function renderFound() {
    if (!find.value.trim()) { found.hidden = true; found.innerHTML = ''; return; }
    const hits = matchStations(stationsNow(), find.value);
    const words = find.value.toLowerCase().split(/\s+/).filter(Boolean);
    const docks = S.bikes?.on() ? S.bikes.search(words) : [];
    found.hidden = false;
    found.innerHTML = hits.length || docks.length
      ? hits.map((s) => `<li><button type="button" class="found-row" data-find="${esc(s.id)}">${esc(s.name)} <span class="pick-sys">${{ subway: 'Subway', lirr: 'LIRR', path: 'PATH' }[s.sys]}${(s.routes || []).length && s.sys === 'subway' ? `, ${s.routes.join(' ')}` : ''}</span></button></li>`).join('')
        + docks.map((d) => `<li><button type="button" class="found-row" data-find-dock="${esc(d.id)}">${esc(d.name)} <span class="pick-sys">Bike dock</span></button></li>`).join('')
      : '<li class="none" role="status">No stations match.</li>';
  }
  find.addEventListener('input', renderFound);
  find.addEventListener('keydown', (e) => { if (e.key === 'Enter') found.querySelector('[data-find]')?.click(); });
  found.addEventListener('click', (e) => {
    const dk = e.target.closest('[data-find-dock]');
    if (dk) { find.value = ''; renderFound(); focusDock(dk.dataset.findDock); return; }
    const b = e.target.closest('[data-find]');
    if (!b) return;
    find.value = ''; renderFound();
    focusOn(b.dataset.find);
  });

  function focusDock(id) {
    const d = S.bikes?.dock(id);
    if (!d || !S.map) return;
    S.mode = null;
    S.map.easeTo({ center: [d.lon, d.lat], zoom: Math.max(S.map.getZoom(), 15.5), duration: reduce.matches ? 0 : 400 });
    pickDock(id);
    reveal();
  }
  $('map-near').addEventListener('click', async () => {
    const b = $('map-near');
    b.disabled = true; b.setAttribute('aria-busy', 'true'); say('Finding your location…');
    const r = await ctx.locate();
    b.disabled = false; b.removeAttribute('aria-busy');
    if (r.instead) {
      paintData(); // the "you" dot from an earlier try, if any, goes
      focusOn(FALLBACK_ID, false); // stay on the map, where the line below says why this is Times Square
      say(insteadNote(r.instead, 'this is Times Square'));
      return;
    }
    const dock = S.bikes?.on() ? S.bikes.nearest(r.here, 1, true)[0] : null;
    if (dock) pickDock(dock.id); // before say(): opening a dock clears the status line
    say(dock ? `Your location is on the map. Nearest bikes: ${S.bikes.dock(dock.id).name}, ${Math.round(dock.m / 10) * 10} m.` : 'Your location is on the map.');
    paintData();
    S.mode = null;
    S.map?.easeTo({ center: [r.here.lon, r.here.lat], zoom: Math.max(S.map.getZoom(), 13.5), duration: reduce.matches ? 0 : 400 });
  });

  async function loadTracks() {
    S.shapes = await loadShapes(loadJson);
    if (S.shapes && S.ready) S.map.getSource('tracks')?.setData(shapeFeatures(S.shapes));
  }

  let starting = null;
  let dirs = null; // the Directions form, loaded once the map is up
  return {
    show() {
      if (!S.map && !starting) {
        starting = Promise.all([loadLib(), loadShapes(loadJson)]).then(([maplibregl, shapes]) => { S.shapes = shapes; create(maplibregl); if (S.pending) { S.map.jumpTo({ center: S.pending, zoom: 14 }); S.pending = null; } })
          .then(() => { S.trains.setLines(lines); set3d(S.three, false, false); })
          .catch(() => { starting = null; say('The map could not start. Check your connection and reopen the map.'); });
      }
      starting?.then(() => S.trains?.show());
      starting?.then(() => { dirs ??= import('./directions-ui.js').then((m) => m.initDirections({ map: () => S.map, stations: ctx.stations, routeColorOf: ctx.routeColorOf, locate: ctx.locate, card: ctx.card })).catch(() => { dirs = null; }); });
      renderFound();
      starting?.then(() => { S.map?.resize(); if (S.mode) refit(); });
      if (S.shapes === null && S.map) loadTracks();
    },
    refresh() { paintData(); },
    hide() { S.trains?.hide(); },
  };
}
