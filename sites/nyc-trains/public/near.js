// Nearby stations on a map, on the Add stop sheet. Location is asked for only when the button is pressed, is used only
// here to sort and draw stations that are already on this device, and is never stored or sent anywhere.
import { esc, loadJson, SYS_WORD, paint } from './shared.js';
import { FALLBACK_ID, insteadNote, isAway } from './order.js';
import { nearbyStations, distanceText, mapSvg, loadShapes } from './map.js';

export const MSG = {
  locating: 'Finding your location…',
  none: 'No stations within about 3 miles of you. Search by name instead.',
  loading: 'The station list is still loading. Try again in a moment.',
};

/**
 * ctx: { stations(): station[], saved(id): bool, full(): bool, add(id), bullets(s): html, linesText(s): string }
 * Returns { sync(query, results), reset() }; sync returns true while the map owns the sheet (the plain results are hidden).
 */
export function initNearby(ctx) {
  const $ = (id) => document.getElementById(id);
  const el = { locate: $('locate'), status: $('nearby-status'), out: $('nearby-out'), map: $('map'), list: $('nearby-list'), showMap: $('show-map'), label: $('locate').querySelector('span') };
  const st = { mode: null, items: [], user: null, query: '' };

  const say = (text) => { el.status.textContent = text; el.status.hidden = !text; };

  async function draw() {
    const items = st.items.map((x, i) => ({ ...x, n: i + 1 }));
    const shapes = await loadShapes(loadJson);
    el.map.innerHTML = mapSvg(items, st.user, shapes);
    el.map.setAttribute('aria-label', `Map of ${items.length} ${items.length === 1 ? 'station' : 'stations'}${st.user ? ' near you' : ''}. The list below has the same stations, numbered.`);
    el.map.querySelectorAll('[data-stroke]').forEach((p) => p.style.setProperty('stroke', '#' + p.dataset.stroke));
    paintList(items);
  }

  function paintList(items) {
    const twins = new Set(items.map((i) => i.s.name).filter((n, k, a) => a.indexOf(n) !== k));
    const full = ctx.full();
    el.list.innerHTML = items.map(({ s, d, n }) => {
      const saved = ctx.saved(s.id);
      const where = twins.has(s.name) ? `, ${esc(ctx.linesText(s))}` : '';
      const dist = d != null ? ` <span class="near-d">${distanceText(d)}</span>` : '';
      // The closest station is the first row when the list is sorted by distance (d is null for a search).
      const nearest = n === 1 && d != null ? '<span class="pick-nearest">Nearest</span>' : '';
      return `<li class="pick-row near-row" data-id="${esc(s.id)}">
        <button type="button" class="pick near" data-add="${esc(s.id)}" ${saved || full ? 'disabled' : ''}>
          <span class="near-n" aria-hidden="true">${n}</span>
          <span class="near-text">${nearest}<span class="pick-name">${esc(s.name)}</span> <span class="pick-sys">${SYS_WORD[s.sys] || ''}${where}${dist}</span></span>
          ${saved ? '<span class="pick-state">Saved</span>' : ''}
        </button>
        <div class="pick-lines">${ctx.bullets(s).join('')}</div>
      </li>`;
    }).join('');
    paint(el.list);
  }

  function show(mode, items, user, query = '') {
    Object.assign(st, { mode, items, user, query });
    el.out.hidden = false;
    draw();
  }

  // We can't use where you are: show the stations around Times Square, and say so. No distances, as they'd not be yours.
  function instead(why) {
    const sq = ctx.stations().find((s) => s.id === FALLBACK_ID);
    say(insteadNote(why, 'these are the stations around Times Square'));
    if (!sq) return;
    el.label.textContent = 'Use my location';
    show('near', nearbyStations(ctx.stations(), sq.lat, sq.lon).map(({ s }) => ({ s, d: null })), null);
    ctx.refresh();
  }

  function locate() {
    if (!ctx.stations().length) { say(MSG.loading); return; }
    if (!navigator.geolocation) { instead('unavailable'); return; }
    el.locate.disabled = true; el.locate.setAttribute('aria-busy', 'true');
    say(MSG.locating);
    navigator.geolocation.getCurrentPosition((pos) => {
      el.locate.disabled = false; el.locate.removeAttribute('aria-busy');
      // The coordinates are used right here and dropped: not stored, not in a URL, not sent.
      const user = { lat: pos.coords.latitude, lon: pos.coords.longitude };
      if (isAway(ctx.stations(), user)) { instead('away'); return; }
      const items = nearbyStations(ctx.stations(), user.lat, user.lon);
      if (!items.length) { Object.assign(st, { mode: null, items: [] }); el.out.hidden = true; say(MSG.none); ctx.refresh(); return; }
      say('');
      el.label.textContent = 'Update my location';
      show('near', items, user);
      ctx.refresh();
    }, (err) => {
      el.locate.disabled = false; el.locate.removeAttribute('aria-busy');
      instead(err && err.code === 1 ? 'denied' : 'unavailable');
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
  }

  el.locate.addEventListener('click', locate);
  el.showMap.addEventListener('click', () => {
    const items = st.lastResults.map((s) => ({ s, d: null }));
    show('search', items, null, st.queryNow);
    ctx.refresh();
  });
  el.list.addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]');
    if (b && !b.disabled) ctx.add(b.dataset.add);
  });
  // Tapping a station on the map picks it in the list, where one more tap adds it: a stray touch never saves a stop.
  el.map.addEventListener('click', (e) => {
    const id = e.target.closest('.mk')?.dataset.id;
    if (!id) return;
    el.map.querySelectorAll('.mk.sel').forEach((m) => m.classList.remove('sel'));
    el.map.querySelector(`.mk[data-id="${CSS.escape(id)}"]`)?.classList.add('sel');
    const row = el.list.querySelector(`[data-id="${CSS.escape(id)}"]`);
    row?.scrollIntoView({ block: 'nearest' });
    row?.querySelector('button')?.focus();
  });
  // Hovering or focusing a row lights its marker, so a sighted keyboard or mouse user can find it on the map.
  const light = (e, on) => { const id = e.target.closest?.('[data-id]')?.dataset.id; if (id) el.map.querySelector(`.mk[data-id="${CSS.escape(id)}"]`)?.classList.toggle('sel', on); };
  el.list.addEventListener('focusin', (e) => light(e, true));
  el.list.addEventListener('focusout', (e) => light(e, false));
  el.list.addEventListener('mouseover', (e) => light(e, true));
  el.list.addEventListener('mouseout', (e) => light(e, false));

  return {
    sync(query, results) {
      st.queryNow = query; st.lastResults = results;
      const canMap = !!query && results.length >= 2 && results.length <= 8 && !(st.mode === 'search' && st.query === query);
      el.showMap.hidden = !canMap;
      const showOut = (st.mode === 'near' && !query) || (st.mode === 'search' && st.query === query && !!query);
      el.out.hidden = !showOut;
      if (showOut) paintList(st.items.map((x, i) => ({ ...x, n: i + 1 })));
      return showOut;
    },
    reset() { Object.assign(st, { mode: null, items: [], user: null }); el.out.hidden = true; say(''); el.label.textContent = 'Use my location'; },
  };
}
