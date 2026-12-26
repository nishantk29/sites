// The Directions form on the Map tab and what it shows. Logic is in directions.js; this wires it to the page and the map.
import { esc, loadJson, bulletHtml, paint } from './shared.js';
import { FALLBACK_ID, insteadNote } from './order.js';
import { geocodeUrl, parsePlaces, pairsFor, rank, walkOnly } from './directions.js';

// GeoSearch gives some labels in capitals ("350 5 AVENUE"); show them the way a person would write them.
const nice = (label) => {
  const head = label.split(',')[0]; // the street address; the borough and country add only noise
  if (head !== head.toUpperCase()) return head;
  return head.toLowerCase().replace(/\b([a-z])/g, (c) => c.toUpperCase()).replace(/\b(\d+)(St|Nd|Rd|Th)\b/g, (_, n, x) => n + x.toLowerCase());
};
const KIND = { S: 'stairs', E: 'elevator', L: 'escalator', R: 'ramp', O: 'door', station: 'station' };
const SRC = 'dir';

/** ctx: { map(): MapLibre map, stations(), routeColorOf(route), locate(), card(html) } */
export function initDirections(ctx) {
  const $ = (id) => document.getElementById(id);
  const form = $('dir-form'), toggle = $('dir-toggle'), status = $('dir-status');
  const st = { trips: [], from: null, to: null, shown: 0, entrances: null };
  const say = (t) => { status.textContent = t; status.hidden = !t; };

  toggle.addEventListener('click', () => {
    const open = form.hidden;
    form.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (open) $('dir-to').focus(); else { say(''); clear(); }
  });

  async function place(text) {
    const r = await fetch(geocodeUrl(text), { signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error('lookup');
    return parsePlaces(await r.json());
  }

  async function boardsFor(ids) {
    const r = await fetch('/api/board?ids=' + encodeURIComponent(ids.join(',')), { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error('board');
    const j = await r.json();
    return Object.fromEntries((j.stations || []).map((s) => [s.id, s.groups || []]));
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const toText = $('dir-to').value.trim(), fromText = $('dir-from').value.trim();
    if (!toText) { say('Type where you are going.'); $('dir-to').focus(); return; }
    const go = $('dir-go');
    go.disabled = true; go.setAttribute('aria-busy', 'true'); say('Finding the best way…'); clear();
    try {
      const [toPlaces, fromPlaces] = await Promise.all([place(toText), fromText ? place(fromText) : Promise.resolve(null)]);
      if (!toPlaces.length) { say(`We couldn’t find “${toText}” in New York. Add the borough or a street number and try again.`); return; }
      if (fromText && !fromPlaces.length) { say(`We couldn’t find “${fromText}” in New York. Add the borough or a street number and try again.`); return; }
      let from;
      if (fromText) from = { ...fromPlaces[0], label: nice(fromPlaces[0].label) };
      else {
        const r = await ctx.locate();
        const sq = r.instead && ctx.stations().find((s) => s.id === FALLBACK_ID);
        if (r.instead && !sq) { say('Type where you are starting from.'); return; }
        from = sq ? { label: 'Times Square', lat: sq.lat, lon: sq.lon, note: insteadNote(r.instead, 'this starts at Times Square') } : { label: 'your location', lat: r.here.lat, lon: r.here.lon };
      }
      const to = { ...toPlaces[0], label: nice(toPlaces[0].label) };
      st.from = from; st.to = to;
      st.entrances ||= (await loadJson('/data/entrances.json')).entrances;
      const stations = ctx.stations();
      const pairs = pairsFor(from, to, stations, st.entrances);
      const ids = [...new Set(pairs.flatMap((p) => [p.a.s.id, ...(p.via ? [p.via.id] : [])]))];
      const boards = ids.length ? await boardsFor(ids) : {};
      st.trips = rank(pairs, boards, stations);
      st.shown = 0;
      say('');
      show();
      $('map-stage').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    } catch {
      say('We couldn’t get directions just now. Check your connection and try again.');
    } finally {
      go.disabled = false; go.removeAttribute('aria-busy');
    }
  });

  const bullet = (route) => { const c = ctx.routeColorOf(route); return bulletHtml('subway', route, { color: c.bg, text: c.fg, short: route }); };
  const way = (e) => `${KIND[e.kind] || 'door'}${e.kind === 'station' ? '' : ' entrance'}`;

  function show() {
    const { trips, from, to } = st;
    const walk = walkOnly(from, to);
    const startLine = from.note ? `<p class="dir-walk">${esc(from.note)}</p>` : '';
    const walkLine = walk ? `<p class="dir-walk">Or walk the whole way: about ${walk.minutes} min.</p>` : '';
    if (!trips.length) {
      ctx.card(`<section class="dir-out"><h2>To ${esc(to.label)}</h2>${startLine}<p class="dir-none">No direct train between those two places right now. Try a nearer address, or check again in a minute.</p>${walkLine}</section>`);
      draw(null);
      return;
    }
    const items = trips.map((t, i) => {
      const first = t.legs[0], routes = t.legs.map((l) => bullet(l.route)).join('<span class="dir-then" aria-hidden="true">›</span>');
      const steps = [`${t.leaveIn > 0 ? `Leave in ${t.leaveIn} min. ` : 'Leave now. '}Walk ${t.walkA} min to the ${way(t.entA)} at ${esc(t.a.name)}.`];
      t.legs.forEach((l, k) => {
        steps.push(`${k ? 'Change here and take' : 'Take'} the ${bullet(l.route)} toward ${esc(l.headsign)}, ${l.est ? 'expected in about' : 'due in'} ${l.boardIn} min.`);
        steps.push(`Ride to ${esc(l.to.name)}, about ${l.ride} min.`);
      });
      steps.push(`Leave by the ${way(t.entB)} and walk ${t.walkB} min to ${esc(to.label)}.`);
      return `<li class="dir-trip" ${i === st.shown ? 'data-open="1"' : ''}>
      <button type="button" class="dir-pick" data-dir-trip="${i}" aria-expanded="${i === st.shown}">${routes}<span class="dir-head"><strong>${t.total} min</strong>${t.legs.length > 1 ? ', one change' : ''}</span><span class="dir-sub">train ${first.est ? 'in about' : 'in'} ${first.boardIn} min</span></button>
      <ol class="dir-steps">${steps.map((x) => `<li>${x}</li>`).join('')}</ol></li>`;
    }).join('');
    ctx.card(`<section class="dir-out"><h2>To ${esc(to.label)}</h2>${startLine}<ul class="dir-trips">${items}</ul>${walkLine}<p class="dir-fine">Times use the live trains. Ride and walking times are estimates.</p></section>`);
    draw(trips[st.shown]);
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-dir-trip]');
    if (!b) return;
    st.shown = Number(b.dataset.dirTrip);
    show();
    document.querySelector(`[data-dir-trip="${st.shown}"]`)?.focus();
  });

  function features(t) {
    const pt = (p, role) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [p.lon, p.lat] }, properties: { role } });
    const ln = (a, b, kind, color) => ({ type: 'Feature', geometry: { type: 'LineString', coordinates: [[a.lon, a.lat], [b.lon, b.lat]] }, properties: { kind, color } });
    const { from, to } = st;
    const rides = t.legs.map((l, k) => ln(k ? t.legs[k - 1].to : t.entA, k === t.legs.length - 1 ? t.entB : l.to, 'ride', '#' + ctx.routeColorOf(l.route).bg));
    return {
      type: 'FeatureCollection', features: [
        ln(from, t.entA, 'walk'), ...rides, ln(t.entB, to, 'walk'),
        pt(from, 'from'), pt(t.entA, 'in'), pt(t.entB, 'out'), pt(to, 'to'), ...t.legs.slice(0, -1).map((l) => pt(l.to, 'change')),
      ],
    };
  }

  function draw(t) {
    const m = ctx.map();
    if (!m) return;
    const data = t ? features(t) : { type: 'FeatureCollection', features: [] };
    const put = () => {
      if (m.getSource(SRC)) { m.getSource(SRC).setData(data); return; }
      m.addSource(SRC, { type: 'geojson', data });
      m.addLayer({ id: 'dir-walk', type: 'line', source: SRC, filter: ['==', ['get', 'kind'], 'walk'], paint: { 'line-color': '#101010', 'line-width': 4, 'line-dasharray': [1, 1.6] } });
      m.addLayer({ id: 'dir-ride-case', type: 'line', source: SRC, filter: ['==', ['get', 'kind'], 'ride'], layout: { 'line-cap': 'round' }, paint: { 'line-color': '#101010', 'line-width': 12 } });
      m.addLayer({ id: 'dir-ride', type: 'line', source: SRC, filter: ['==', ['get', 'kind'], 'ride'], layout: { 'line-cap': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': 7 } });
      m.addLayer({ id: 'dir-pts', type: 'circle', source: SRC, filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': ['match', ['get', 'role'], 'to', 11, 'from', 9, 7], 'circle-color': ['match', ['get', 'role'], 'to', '#c8102e', '#ffffff'], 'circle-stroke-color': '#101010', 'circle-stroke-width': 3 } });
    };
    if (m.isStyleLoaded()) put(); else m.once('idle', put);
    if (t) {
      const xs = [st.from, t.entA, ...t.legs.map((l) => l.to), t.entB, st.to];
      const b = xs.reduce((r, p) => [[Math.min(r[0][0], p.lon), Math.min(r[0][1], p.lat)], [Math.max(r[1][0], p.lon), Math.max(r[1][1], p.lat)]], [[xs[0].lon, xs[0].lat], [xs[0].lon, xs[0].lat]]);
      m.fitBounds(b, { padding: { top: 60, bottom: 60, left: 40, right: 40 }, maxZoom: 16, duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 500 });
    }
  }
  const clear = () => { try { draw(null); } catch { /* map not ready */ } };

  // A style reload (3D on or off) drops our layers; draw the trip again.
  ctx.map()?.on?.('style.load', () => { if (st.trips[st.shown]) draw(st.trips[st.shown]); });
  return { draw: () => st.trips[st.shown] && draw(st.trips[st.shown]) };
}
