// NYC Trains front end. No dependencies, no build step.
import { initTips } from './tip.js';
import { initNearby } from './near.js';
import { initBrowse } from './browse.js';
import { tripBlock, setTripFrom, wireHandoff } from './handoff.js';
import { initStationWall } from './station-wall.js';
import { initDockCards } from './docks.js';
import { orderStops, orderNote, isAway, FALLBACK_ID } from './order.js';
import { lirrModel } from './learn/which-train.js';
import { bulletHtml, esc, readStops, writeStops, loadJson, MAX_STOPS, SYS_WORD, bulletLink, railLink, lineName, paint } from './shared.js';

const FETCH_MS = 20000;
const TIMEOUT_MS = 10000;
const TICK_MS = 5000;
const STALE_S = 60;
// Uptown/To New York first; lines with their own direction names (7N, LS…) sort by their letter.
const DIR_ORDER = ['N', 'ToNY', 'W', 'S', 'ToNJ', 'E', ''];
const dirRank = (d) => { const i = DIR_ORDER.indexOf(d); return i >= 0 ? i : DIR_ORDER.indexOf(d.slice(-1)) + 0.5; };
const SHOW_N = 3;       // arrivals shown before "Show all"
const LIRR_ROWS = 6; // a big LIRR hub has dozens of destinations; show the soonest per direction

const $ = (id) => document.getElementById(id);
const els = {
  cards: $('cards'), empty: $('empty'), callout: $('callout'),
  picker: $('picker'), search: $('search'), results: $('results'), pickerNote: $('picker-note'),
};

const state = {
  stops: readStops(),
  stations: new Map(),
  routes: new Map(),      // "sys:id" -> route
  payload: null,          // last good /api/board response
  receivedAt: 0,          // client clock (s) when payload arrived
  failed: false,
  here: null,              // { lat, lon } once someone taps a locate button; lives in this page only
  instead: '',             // why Times Square stands in for where you are: 'away', 'denied' or 'unavailable'
  expanded: new Set(),    // arrival lists opened with Show all, by "scope:station id"; survives refreshes
  rejected: false,        // the server answered with an error (not a connection problem)
  pathLines: new Map(),   // PATH station id -> [{ color, name }], from lines.json once the picker has loaded it
  stationsFailed: false,  // stations.json / routes.json didn't load; retried
  seq: 0,
  timer: null,
};

// ---------- helpers ----------
const nowS = () => Date.now() / 1000;
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

const saveStops = () => writeStops(state.stops);
const orderedStops = () => orderStops(state.stops, state.stations, state.here);

function fmtDate(yyyymmdd) {
  const m = /^(\d{4})(\d{2})(\d{2})$/.exec(yyyymmdd || '');
  if (!m) return '';
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}
function ageText(s) {
  if (s < 60) return `${Math.max(0, Math.round(s))} sec`;
  return `${Math.floor(s / 60)} min`;
}

// ---------- icons ----------
const ICON = {
  trash: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12M10 11v5M14 11v5"/></svg>',
};

// ---------- route bullets ----------
function routeFor(sys, id) { return state.routes.get(`${sys}:${id}`); }

// On a card and in the picker a bullet opens that line's page.
function lineBullet(sys, id, colorOverride) {
  const r = routeFor(sys, id);
  return bulletLink(sys, id, r, colorOverride, lineName(sys, id, r, colorOverride));
}

// ---------- arrivals ----------
function liveTimes(g, base) {
  // Absolute epoch seconds, recomputed against the client clock.
  const t = nowS();
  return (g.times || []).map((s) => base + s).filter((abs) => abs - t > -30).sort((a, b) => a - b).slice(0, 3).map((abs) => abs - t);
}
const NO_TIMES = 'Couldn’t get times for this stop. Trying again.';
const PATH_DOWN = 'PATH live times aren’t available right now. <a href="https://www.panynj.gov/path/en/schedules-maps.html" rel="noopener">See PATH’s own schedules</a>.';
const UNKNOWN_STOP = 'This stop is no longer in our station list, so it has no times. Remove it, then add the station again.';
const timeLabel = (rem) => (rem < 60 ? 'Now' : `${Math.floor(rem / 60)} min`);

function ariaFor(g, sys, rem) {
  const r = routeFor(sys, g.route);
  const who = sys === 'subway' ? `${r?.short || g.route} train` : sys === 'path' ? 'PATH train' : `${r?.short || ''} train`.trim();
  const dir = g.dirLabel ? `, ${g.dirLabel.toLowerCase()}` : '';
  const mins = rem.map((s) => Math.floor(s / 60));
  const nowFirst = mins[0] < 1;
  const rest = (nowFirst ? mins.slice(1) : mins).map(String);
  const list = rest.length > 1 ? `${rest.slice(0, -1).join(', ')} and ${rest.at(-1)}` : rest[0];
  const unit = rest.length === 1 && rest[0] === '1' ? 'minute' : 'minutes';
  const when = nowFirst ? 'now' + (rest.length ? `, then in ${list} ${unit}` : '') : `in ${list} ${unit}`;
  return `${who} to ${g.headsign}${dir}, ${when}`;
}

function rowHtml(g, sys, rem) {
  // The next train is big; the two after it sit on a smaller line beneath, so the times
  // column stays narrow and station names keep the width on phones.
  const later = rem.slice(1).map((s) => `<span>${timeLabel(s)}</span>`).join('');
  const times = `<span class="first">${timeLabel(rem[0])}</span>${later ? `<span class="later">${later}</span>` : ''}`;
  // LIRR: a slim branch-colour bar keeps the row narrow; the branch name sits under the destination.
  const r = sys === 'lirr' ? routeFor(sys, g.route) : null;
  const branch = r ? (r.short || r.name || '').replace(/ Branch$/, '') : '';
  const mark = r ? railLink(r, lineName('lirr', g.route, r)) : lineBullet(sys, g.route, sys === 'path' ? g.color : undefined);
  const sub = branch && branch !== g.headsign ? `<span class="branch">${esc(branch)} Branch</span>` : '';
  // Only the Long Island Rail Road names the car. Once the first train has left, the number belongs to no row.
  const seen = sys === 'lirr' && rem.length === g.times.length ? lirrModel(g.car) : null;
  const next = seen ? `Next: ${seen.model} ${seen.kind.endsWith('locomotive') ? 'locomotive' : 'car'} ${seen.number}` : '';
  return `<li class="row" data-testid="arrival" aria-label="${esc(ariaFor(g, sys, rem) + (next ? `. ${next}` : ''))}">
    ${mark}
    <span class="dest">${esc(g.headsign).replaceAll('-', '-<wbr>')}${sub}${next ? `<span class="branch">${esc(next)}</span>` : ''}</span>
    <span class="times" aria-hidden="true">${times}</span>
  </li>`;
}

function groupsHtml(st, sys, base, ek) {
  const byDir = new Map();
  for (const g of st.groups || []) {
    const rem = liveTimes(g, base);
    if (!rem.length) continue;
    if (!byDir.has(g.dir)) byDir.set(g.dir, { label: g.dirLabel, rows: [] });
    byDir.get(g.dir).rows.push({ g, rem, dir: g.dir });
  }
  if (!byDir.size) return '<p class="unavailable">No upcoming trains right now.</p>';
  // A big LIRR hub has dozens of destinations: keep the soonest few per direction, then the soonest overall.
  const all = [...byDir.values()].flatMap((d) => (sys === 'lirr' ? d.rows.sort((a, b) => a.rem[0] - b.rem[0]).slice(0, LIRR_ROWS) : d.rows))
    .sort((a, b) => a.rem[0] - b.rem[0]);
  const open = state.expanded.has(ek);
  const shown = open ? all : all.slice(0, SHOW_N);
  const dirs = [...new Set(shown.map((r) => r.dir))].sort((a, b) => dirRank(a) - dirRank(b) || a.localeCompare(b));
  const listId = `arr-${ek.replace(/[^a-z0-9]/gi, '-')}`;
  const body = dirs.map((d) => {
    const head = byDir.get(d).label ? `<h3 class="dir">${esc(byDir.get(d).label)}</h3>` : '';
    return head + `<ul class="rows">${shown.filter((r) => r.dir === d).map((r) => rowHtml(r.g, sys, r.rem)).join('')}</ul>`;
  }).join('');
  const toggle = all.length > SHOW_N
    ? `<button type="button" class="nk-btn nk-btn--secondary expand" data-expand="${esc(ek)}" aria-expanded="${open}" aria-controls="${listId}">${open ? 'Show fewer' : `Show all (${all.length})`}</button>` : '';
  return `<div id="${listId}" class="arrivals">${body}</div>${toggle}`;
}

// ---------- cards ----------
function sourceHtml(st, sys) {
  const live = st.source === 'live';
  const word = live ? 'Live' : sys === 'path' ? 'Scheduled times' : 'Scheduled';
  let sub = '';
  if (!live && sys === 'path') {
    const to = fmtDate(st.timetable?.validTo);
    if (to) sub = `Live times aren’t available, so these come from the PATH timetable (valid to ${to}).`;
    else sub = 'Live times aren’t available, so these come from the PATH timetable.';
  }
  return { word, sub };
}

// A card for a station. o: { src, scope, testid, actions, foot }; foot (the map's Add/Remove button) goes last in every state.
function cardHtml(id, o = {}) {
  const h = cardInner(id, o);
  return o.foot ? h.replace(/<\/section>$/, `${o.foot}</section>`) : h;
}
function cardInner(id, o) {
  const src = o.src || state;
  const scope = o.scope || 'card';
  const station = state.stations.get(id);
  const name = station?.name || id;
  const sys = station?.sys || id.split(':')[0];
  const st = src.payload?.stations?.find((s) => s.id === id);
  const removeBtn = `<button type="button" class="nk-btn nk-btn--danger icon-only remove" data-remove="${esc(id)}" aria-label="${esc('Remove ' + name)}" data-tip>${ICON.trash}</button>`;
  // The station's head is a full area of its first line's colour.
  const line = routeFor(sys, station?.routes?.[0]);
  const head = (extra = '') => `<div class="card-head" data-bg="${esc(line?.color || '0039A6')}" data-fg="${esc(line?.text || 'FFFFFF')}"><h2>${esc(name)}</h2>
      ${o.actions ?? removeBtn}<div class="sign-lines" style="--n:${(station?.routes || []).length || 1}">${sys === 'path' || sys === 'lirr' ? '' : (station?.routes || []).map((r) => bulletHtml(sys, r, routeFor(sys, r))).join('')}</div></div>${extra}`;
  const open = (status, source) => `<section class="card ${o.cls || ''}" data-testid="${o.testid || 'card'}" data-station-id="${esc(id)}" data-status="${status}" data-source="${source}">`;

  if (!st) {
    if (src.payload && !src.failed) return open('unavailable', 'none') + head() + `<p class="unavailable" data-testid="unavailable">${NO_TIMES}</p></section>`;
    return open('loading', 'none') + head() + '<p class="loading">Loading arrivals…</p></section>';
  }
  if (st.status === 'unavailable' && st.reason === 'unknown') {
    return open('unavailable', 'none') + head() + `<p class="unavailable" data-testid="unknown">${esc(UNKNOWN_STOP)}</p></section>`;
  }
  if (st.status === 'unavailable') {
    return open('unavailable', st.source || 'none') + head() + `<p class="unavailable" data-testid="unavailable">${NO_TIMES}</p></section>`;
  }

  const { word, sub } = sourceHtml(st, sys);
  const live = st.source === 'live';
  let meta = `<span class="source" data-testid="source">${word}</span>`;
  let banner = '';
  if (live && st.updated > 0) {
    const age = Math.max(0, nowS() - st.updated);
    meta += `<span data-testid="updated">Updated ${ageText(age)} ago</span>`;
    if (age > (st.fresh?.staleAfterS || STALE_S)) banner = `<p class="banner" data-testid="stale">May not be real time. The last update was ${Math.max(1, Math.floor(age / 60))} min ago.</p>`;
  }
  const note = st.status === 'partial' ? '<p class="note-line">Some lines at this stop have no times right now.</p>' : '';
  const body = groupsHtml(st, sys, src.payload.now, `${scope}:${id}`);
  return open(st.status, st.source) + head(`<p class="meta">${meta}</p>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}`) + banner + note + body + '</section>';
}

// Cards are never split across columns: each whole card goes into the shortest of N flex
// columns, in order (CSS multicol fragmented tall cards and painted a stray border fragment).
const CARD_MIN_PX = 352;
function layoutCards(htmls) {
  const box = els.cards;
  if (!htmls.length) { box.innerHTML = ''; box.dataset.cols = '0'; return; }
  const gap = parseFloat(getComputedStyle(box).columnGap) || 0;
  const n = htmls.length > 1 && box.parentElement.clientWidth >= 2 * CARD_MIN_PX + gap ? 2 : 1;
  box.dataset.cols = String(n);
  box.dataset.single = htmls.length === 1 ? '1' : '';
  box.innerHTML = Array.from({ length: n }, () => '<div class="col"></div>').join('');
  const cols = [...box.children];
  for (const html of htmls) {
    const col = cols.reduce((a, b) => (b.offsetHeight < a.offsetHeight ? b : a));
    col.insertAdjacentHTML('beforeend', html);
  }
}

function render() {
  const active = document.activeElement?.dataset?.remove;
  const was = document.activeElement;
  const expandKey = was?.dataset?.expand && els.cards.contains(was) ? was.dataset.expand : null;
  const link = was?.classList?.contains('bullet-link') && els.cards.contains(was)
    ? { id: was.closest('[data-station-id]')?.dataset.stationId, href: was.getAttribute('href') } : null;
  els.empty.hidden = state.stops.length > 0;
  $('add-btn').hidden = state.stops.length === 0; // the empty state has its own Add stop button: one primary per screen
  els.callout.hidden = !state.failed;
  // Only blame the connection when the request didn't get an answer.
  const why = state.rejected ? 'The arrivals service had a problem.' : 'Check your connection.';
  els.callout.textContent = state.payload
    ? `Couldn’t update arrivals, so these times may be out of date. ${why} Trying again every 20 seconds.`
    : `Couldn’t load arrivals. ${why} Trying again every 20 seconds.`;
  $('clear-row').hidden = state.stops.length === 0;
  layoutCards(orderedStops().map((id, i) => cardHtml(id, i ? {} : { cls: 'is-first' })));
  paint(els.cards);
  if (expandKey) els.cards.querySelector(`[data-expand="${CSS.escape(expandKey)}"]`)?.focus({ preventScroll: true });
  else if (active) els.cards.querySelector(`[data-remove="${CSS.escape(active)}"]`)?.focus({ preventScroll: true });
  else if (link?.id) els.cards.querySelector(`[data-station-id="${CSS.escape(link.id)}"] a[href="${CSS.escape(link.href)}"]`)?.focus({ preventScroll: true });
  if (!detail.id) renderDetail(); // the map's front page lists the same stops
  showWall();
}

// ---------- the tiled wall ----------
const stationWall = initStationWall(document.querySelector('.hero'));
function showWall() {
  const id = orderedStops()[0], s = state.stations.get(id);
  const colorOf = (sys, r) => `#${routeFor(sys, r)?.color || '0039a6'}`.toLowerCase();
  const colors = [...new Set((s?.routes || []).map((r) => colorOf(s.sys, r)))];
  document.body.classList.toggle('on-wall', !!s);
  stationWall.show({ id, name: s?.name || 'New York', colors: colors.length ? colors : ['#0039a6'] }, () => {
    const st = state.payload?.stations?.find((x) => x.id === id);
    let best = null;
    for (const g of st?.groups || []) for (const at of g.times || []) {
      const abs = state.payload.now + at;
      if (abs > nowS() - 10 && (!best || abs < best.at)) best = { at: abs, key: `${id}${g.route}${g.dir}${Math.round(abs / 60)}`, color: colorOf(s.sys, g.route), dir: /(S|W|out)$/i.test(g.dir) ? 1 : -1 };
    }
    return best;
  });
}

// ---------- fetching ----------
// One request for up to 8 stations. Throws "HTTP 500" for an answer that is an error, "bad payload" for one that is not a board.
async function fetchBoard(ids) {
  // A request that never answers (a tab Safari froze in the background) must end in the error message, not a stale card.
  const res = await fetch('/api/board?ids=' + encodeURIComponent(ids.join(',')), { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const data = await res.json();
  if (!data || !Array.isArray(data.stations)) throw new Error('bad payload');
  return data;
}

async function refresh() {
  if (!state.stops.length) { state.payload = null; state.failed = false; render(); return; }
  const seq = ++state.seq;
  try {
    const data = await fetchBoard(orderedStops());
    if (seq !== state.seq) return;
    state.payload = data;
    state.receivedAt = nowS();
    state.failed = false;
    state.rejected = false;
  } catch (e) {
    state.rejected = /^HTTP /.test(e?.message || '') || e?.message === 'bad payload';
    if (seq !== state.seq) return;
    state.failed = true;   // keep the last payload on screen
  }
  render();
}

// Arrivals for stations that are not saved stops: the one open on the map, and the rows opened in the station list.
const detail = { id: null, payload: null, failed: false, seq: 0 };
const rowTimes = { ids: [], payload: null, failed: false, seq: 0 };

async function refreshDetail() {
  if (!detail.id) return;
  const seq = ++detail.seq;
  try { const d = await fetchBoard([detail.id]); if (seq !== detail.seq) return; detail.payload = d; detail.failed = false; } catch { if (seq !== detail.seq) return; detail.failed = true; }
  renderDetail();
}
// The stations in view on the Stations tab, 8 per request (the board's limit).
async function refreshRows() {
  if (!rowTimes.ids.length) { rowTimes.payload = null; browse.paintTimes(); return; }
  const seq = ++rowTimes.seq;
  const ids = rowTimes.ids;
  try {
    const parts = await Promise.all(Array.from({ length: Math.ceil(ids.length / 8) }, (_, i) => fetchBoard(ids.slice(i * 8, i * 8 + 8))));
    if (seq !== rowTimes.seq) return;
    rowTimes.payload = { now: Math.max(...parts.map((p) => p.now)), stations: parts.flatMap((p) => p.stations) };
    rowTimes.failed = false;
  } catch { if (seq !== rowTimes.seq) return; rowTimes.failed = true; }
  browse.paintTimes();
}
// The next three trains for one station row on the Stations tab (Show all opens the rest, as on a card).
function rowTimesHtml(id) {
  const st = rowTimes.payload?.stations?.find((s) => s.id === id);
  if (!st) return rowTimes.failed ? `<p class="unavailable">${NO_TIMES}</p>` : '<p class="loading">Loading arrivals…</p>';
  if (st.status === 'unavailable') return `<p class="unavailable">${st.reason === 'unknown' ? esc(UNKNOWN_STOP) : st.reason === 'path' ? PATH_DOWN : NO_TIMES}</p>`;
  const sys = state.stations.get(id)?.sys || id.split(':')[0];
  return groupsHtml(st, sys, rowTimes.payload.now, `row:${id}`);
}

function schedule() {
  clearInterval(state.timer);
  state.timer = setInterval(() => { if (!document.hidden) refreshAll(); }, FETCH_MS);
}
// Everything on screen that shows arrivals: the saved stops, the station open on the map and the rows open in the list.
function refreshAll() {
  refresh();
  if (detail.id) refreshDetail();
  if (rowTimes.ids.length) refreshRows();
}

// ---------- picker ----------
function openPicker() {
  els.search.value = '';
  near.reset();
  renderResults();
  els.picker.showModal();
  els.search.focus();
  loadPathLines();
}

// The line data loads only when the picker opens, and only to put PATH's line bullets on its stations.
let pathLinesLoad = null;
function loadPathLines() {
  pathLinesLoad ??= loadJson('/data/lines.json').then((d) => {
    for (const l of d.lines.filter((x) => x.sys === 'path')) {
      for (const seg of l.segs) for (const [id] of seg.st) {
        const key = `path:${id}`;
        const have = state.pathLines.get(key) || [];
        if (!have.some((h) => h.color === l.color)) state.pathLines.set(key, [...have, { color: l.color, name: l.name }]);
      }
    }
    if (els.picker.open) renderResults();
  }).catch(() => { pathLinesLoad = null; });
}

// Names held by more than one station in the same system, worked out once per station list.
let twinCache = null;
function sameNamed() {
  if (twinCache && twinCache.size === state.stations.size) return twinCache.names;
  const seen = new Map();
  for (const s of state.stations.values()) seen.set(`${s.sys}:${s.name}`, (seen.get(`${s.sys}:${s.name}`) || 0) + 1);
  const names = new Set([...seen].filter(([, n]) => n > 1).map(([k]) => k));
  twinCache = { size: state.stations.size, names };
  return names;
}

/** "L train", "B, D, N, Q, R and W trains" from a station's routes. */
function linesText(s) {
  const labels = [...new Set((s.routes || []).map((r) => routeFor(s.sys, r)?.short || r))];
  if (!labels.length) return '';
  return labels.length === 1 ? `${labels[0]} train` : `${labels.slice(0, -1).join(', ')} and ${labels[labels.length - 1]} trains`;
}

// A station's line bullets, each a link to that line's page. PATH stations get theirs from lines.json (loaded with the picker).
function lineBulletsFor(s) {
  if (s.sys !== 'path') return (s.routes || []).map((r) => lineBullet(s.sys, r));
  return (state.pathLines.get(s.id) || []).map((l) => bulletLink('path', 'PATH', undefined, l.color, `PATH ${l.name}`));
}

const near = initNearby({
  stations: () => [...state.stations.values()],
  routeColorOf: (route) => { const r = routeFor('subway', route); return { bg: r?.color || '7C858C', fg: r?.text || 'FFFFFF' }; },
  saved: (id) => state.stops.includes(id),
  full: () => state.stops.length >= MAX_STOPS,
  add: (id) => addStop(id),
  bullets: (s) => lineBulletsFor(s),
  linesText: (s) => linesText(s),
  refresh: () => renderResults(),
});

function renderResults() {
  const full = state.stops.length >= MAX_STOPS;
  els.pickerNote.hidden = !full;
  els.pickerNote.textContent = full ? `You can save up to ${MAX_STOPS} stops. Remove one to add another.` : '';
  const q = norm(els.search.value);
  const words = q.split(' ').filter(Boolean);
  let list = [...state.stations.values()];
  if (words.length) list = list.filter((s) => { const n = norm(s.name); return words.every((w) => n.includes(w)); });
  list.sort((a, b) => {
    if (words.length) {
      const sa = norm(a.name).startsWith(q) ? 0 : 1, sb = norm(b.name).startsWith(q) ? 0 : 1;
      if (sa !== sb) return sa - sb;
    }
    return a.name.localeCompare(b.name, 'en', { numeric: true }) || a.id.localeCompare(b.id);
  });
  const matches = list;
  list = list.slice(0, 30);
  els.results.hidden = near.sync(q, matches);
  if (els.results.hidden) return;
  if (!state.stations.size) {
    els.results.innerHTML = state.stationsFailed
      ? '<li class="none">Couldn’t load the station list. Trying again…</li>'
      : '<li class="none">Loading stations…</li>';
    return;
  }
  if (!list.length) { els.results.innerHTML = `<li class="none" role="status">No stations match <strong>"${esc(els.search.value.trim())}"</strong>. Check the spelling or type part of the name.</li>`; return; }
  const twins = sameNamed();
  els.results.innerHTML = list.map((s) => {
    const saved = state.stops.includes(s.id);
    const lines = lineBulletsFor(s).join('');
    // Two stations can share a name (DeKalb Av on the L and on the B D N Q R W): say which lines, in words, so the
    // choice is clear to everyone, including screen readers (the bullets are hidden from them).
    const where = twins.has(`${s.sys}:${s.name}`) ? linesText(s) : '';
    return `<li class="pick-row">
      <button type="button" class="pick" data-add="${esc(s.id)}" ${saved || full ? 'disabled' : ''}>
        <span><span class="pick-name">${esc(s.name)}</span> <span class="pick-sys">${SYS_WORD[s.sys] || ''}${where ? `, <span class="pick-where">${esc(where)}</span>` : ''}</span></span>
        ${saved ? '<span class="pick-state">Saved</span>' : ''}
      </button>
      ${lines ? `<div class="pick-lines">${lines}</div>` : ''}
    </li>`;
  }).join('');
  paint(els.results);
}

// Anything that changes the saved stops or where you are redraws every surface that shows them.
function changed() {
  render();
  refresh();
  browse.refresh();
  mapApi?.refresh();
  renderDetail();
}

function addStop(id) {
  if (state.stops.includes(id) || state.stops.length >= MAX_STOPS) return;
  state.stops.push(id);
  saveStops();
  els.picker.close();
  changed();
}

function removeStop(id) {
  state.stops = state.stops.filter((s) => s !== id);
  saveStops();
  changed();
}

const toggleStop = (id) => (state.stops.includes(id) ? removeStop(id) : addStop(id));

async function clearAll() {
  const go = await askConfirm({ title: 'Remove all your stops?', body: `This takes ${state.stops.length === 1 ? 'your 1 stop' : `all ${state.stops.length} of your stops`} off this phone. You can add them again any time.`, ok: 'Remove all', cancel: 'Keep them' });
  if (!go) return;
  state.stops = [];
  saveStops();
  changed();
}

// One confirm step for destructive actions: a sheet with a red-outlined action and a plain way out.
function askConfirm({ title, body, ok, cancel }) {
  const d = $('confirm');
  $('confirm-title').textContent = title;
  $('confirm-body').textContent = body;
  $('confirm-ok').textContent = ok;
  $('confirm-cancel').textContent = cancel;
  return new Promise((resolve) => {
    const done = (yes) => { d.removeEventListener('close', onClose); d.close(); resolve(yes); };
    const onClose = () => resolve(false);
    d.addEventListener('close', onClose, { once: true });
    $('confirm-ok').onclick = () => done(true);
    $('confirm-cancel').onclick = () => done(false);
    d.showModal();
    $('confirm-cancel').focus();
  });
}

// ---------- where you are ----------
// Asked for only when someone taps a locate button. The coordinates stay in this page: not stored, not in a URL, not sent.
let locating = null;
function locate() {
  if (locating) return locating;
  locating = new Promise((resolve) => {
    const done = (here, instead = '') => { Object.assign(state, { here, instead }); resolve({ here, instead }); };
    const fail = (code) => done(null, code === 1 ? 'denied' : 'unavailable');
    if (!navigator.geolocation) { fail(0); return; }
    navigator.geolocation.getCurrentPosition((pos) => {
      const here = { lat: pos.coords.latitude, lon: pos.coords.longitude };
      if (isAway([...state.stations.values()], here)) done(null, 'away'); else done(here);
    }, (err) => fail(err && err.code), { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
  }).finally(() => { locating = null; });
  return locating;
}
// Where the lists are sorted from: you, or Times Square once you have asked and we can't use where you are.
const sortFrom = () => state.here || (state.instead && state.stations.get(FALLBACK_ID)) || null;
async function sortNearest() {
  const r = await locate();
  browse.rebuild();
  render();
  refresh();
  mapApi?.refresh();
  return r;
}

// ---------- the map's station panel ----------

function renderDetail() {
  const box = $('map-detail');
  if (!box) return;
  $('views').dataset.picked = detail.id || detail.card ? '1' : '';
  if (!detail.id && detail.card) { paintCard(box, detail.card); return; }
  if (!detail.id) {
    // The city is the front page: under it, your saved stops, a short scroll away.
    const mine = state.stops.map((id) => cardHtml(id, { scope: 'map-stop', testid: 'map-stop-card', actions: '' }).replace(' data-station-id=', ' data-map-station=').replace(/ data-testid="/g, ' data-map-copy="')).join('');
    box.innerHTML = '<p class="detail-empty">Tap a station on the map to see its next trains, or a train to ride along.</p>' + (mine ? `<h2 class="mine">Your stops</h2>${mine}` : '')
      + '<p class="detail-link"><a href="/learn/">Learn about the trains and stations</a></p>';
    if (mine) paint(box);
    return;
  }
  const saved = state.stops.includes(detail.id);
  const full = !saved && state.stops.length >= MAX_STOPS;
  const name = state.stations.get(detail.id)?.name || detail.id;
  const close = `<button type="button" class="nk-btn nk-btn--secondary icon-only" data-detail-close aria-label="Close ${esc(name)}" data-tip><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
  const st = state.stations.get(detail.id);
  const trip = st ? tripBlock({ lat: st.lat, lon: st.lon, name: st.name }, esc) : '';
  // Every subway, PATH and Long Island Rail Road stop has a page, but not the railroad's staff-only stop (lirr:86); the Worker turns the stop id into its address (test/unit/learn.test.js).
  const story = /^(sub|path|lirr):(?!86$)/.test(detail.id) ? `<p class="detail-link"><a href="/learn/stations/${esc(detail.id.replace('sub:', ''))}">The history of ${esc(name)}</a></p>` : '';
  const foot = `${story}<div class="detail-foot"><button type="button" class="nk-btn ${saved ? 'nk-btn--danger' : 'nk-btn--primary'}" data-detail-toggle ${full ? 'aria-disabled="true"' : ''}>${saved ? 'Remove stop' : 'Add stop'}</button>${full ? `<p class="note">You can save up to ${MAX_STOPS} stops. Remove one to add another.</p>` : ''}</div>${trip}`;
  const was = document.activeElement;
  const key = was && box.contains(was) ? (was.dataset.expand ? ['expand', was.dataset.expand] : was.hasAttribute('data-detail-toggle') ? ['detail-toggle', ''] : null) : null;
  box.innerHTML = cardHtml(detail.id, { src: detail, scope: 'detail', testid: 'detail-card', actions: close, foot });
  // A failed refresh keeps the old times on screen; say so, as the saved stops do.
  if (detail.failed) box.querySelector('.card')?.querySelector('.meta')?.insertAdjacentHTML('afterend', '<p class="banner" data-testid="detail-failed">Couldn’t update arrivals, so these times may be out of date. Trying again every 20 seconds.</p>');
  paint(box);
  if (key) box.querySelector(key[0] === 'expand' ? `[data-expand="${CSS.escape(key[1])}"]` : '[data-detail-toggle]')?.focus({ preventScroll: true });
}
// A dock's or a train's card, drawn by the map. Its counts refresh while it is open, so focus stays on the same button.
function paintCard(box, html) {
  const was = box.contains(document.activeElement) ? document.activeElement : null;
  const attr = was && ['data-dock-save', 'data-trip-from', 'data-card-close', 'data-app'].find((a) => was.hasAttribute(a));
  box.innerHTML = html;
  if (attr) (box.querySelector(`[${attr}="${CSS.escape(was.getAttribute(attr))}"]`) || box.querySelector(`[${attr}]`))?.focus({ preventScroll: true });
}
function selectStation(id) {
  if (detail.id !== id) { Object.assign(detail, { id, payload: null, failed: false }); renderDetail(); }
  refreshDetail();
}
function deselectStation() { detail.id = null; detail.seq++; renderDetail(); mapApi?.refresh(); }
// An open station is a step of its own in the history, so Back closes it instead of leaving the site.
// The entry under it is marked, which tells Back apart from a tab change.
function pickStation(id) {
  if (history.state?.pick) history.replaceState({ pick: id }, '');
  else { history.replaceState({ unpicked: true }, ''); history.pushState({ pick: id }, ''); }
  selectStation(id);
}
function closeStation() {
  deselectStation();
  if (history.state?.pick) history.back();
}
window.addEventListener('popstate', (e) => {
  if (e.state?.pick) { selectStation(e.state.pick); mapApi?.refresh(); } else if (e.state?.unpicked && detail.id) deselectStation();
});

// ---------- tabs: Your stops, Stations and Map ----------
// The hash names the tab (#stops, #stations, #map) and the last tab is remembered on this phone.
// From 1000px wide, Stations and Map sit side by side (the Map tab shows both); Your stops is always full width.
const dockCards = initDockCards(document.getElementById('dock-cards'), () => tab === 'stops');
const TABS = ['stops', 'stations', 'map'];
const wide = window.matchMedia('(min-width: 1000px)');
const mapWide = window.matchMedia('(min-width: 768px)'); // the Map tab puts the map first from tablet width up
let mapApi = null, mapLoad = null;
let tab = 'stops';
const tabBtns = [...document.querySelectorAll('[role="tab"]')];
const tabFromHash = () => (TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : null);
function rememberedTab() { try { return localStorage.getItem('nyc-tab'); } catch { return null; } }

async function showView(scroll = false, first = false) {
  tab = tabFromHash() || tab;
  try { localStorage.setItem('nyc-tab', tab); } catch { /* private mode: the hash still works */ }
  for (const b of tabBtns) {
    const on = b.dataset.tab === tab;
    b.setAttribute('aria-selected', String(on));
    b.tabIndex = on ? 0 : -1;
  }
  const both = (wide.matches && tab !== 'stops') || (mapWide.matches && tab === 'map');
  $('panel-stops').hidden = tab !== 'stops';
  $('panel-stations').hidden = !(tab === 'stations' || both);
  $('map-view').hidden = !(tab === 'map' || both);
  $('views').dataset.tab = tab;
  // From tablet width the Map tab shows the picked stop, dock or train in the side column; otherwise it sits under the map.
  const side = tab === 'map' && mapWide.matches, box = $('map-detail');
  if (side && box.parentElement !== $('panel-stations')) $('panel-stations').prepend(box);
  else if (!side && box.parentElement === $('panel-stations')) document.querySelector('.mapv-body').append(box);
  document.title = { stops: 'NYC Trains', stations: 'Stations - NYC Trains', map: 'Map - NYC Trains' }[tab];
  if (scroll) window.scrollTo(0, 0);
  if (tab === 'stops') dockCards.refresh();
  if ($('map-view').hidden) { mapApi?.hide(); return; }
  mapLoad ??= import('./map-view.js').then((m) => { mapApi = m.initMapView(mapCtx); }).catch(() => { mapLoad = null; });
  await mapLoad;
  mapApi?.show();
  if (scroll || first) $('map-title').focus({ preventScroll: true }); // a screen reader hears the tab's heading
}
// Setting the hash runs showView through hashchange, so Back and typed links both work.
function go(t) {
  if (location.hash !== '#' + t) location.hash = t;
  else showView(true);
}
const mapCtx = {
  stations: () => [...state.stations.values()],
  routeColor: (s) => { const r = routeFor(s.sys, s.routes?.[0]); return r?.color || (s.sys === 'path' ? '004A97' : '5a6b80'); },
  routeColorOf: (route) => { const r = routeFor('subway', route); return { bg: r?.color || '7C858C', fg: r?.text || 'FFFFFF' }; },
  saved: (id) => state.stops.includes(id),
  selected: () => detail.id,
  here: () => state.here,
  select: (id) => (id ? pickStation(id) : closeStation()),
  card: (html) => { detail.card = html; if (!detail.id) renderDetail(); },
  docksChanged: () => dockCards.refresh(),
  locate: async () => { const r = await locate(); browse.rebuild(); render(); refresh(); return r; },
};

// ---------- the all-stations list ----------
const browse = initBrowse({
  stations: () => [...state.stations.values()],
  stops: () => state.stops,
  full: () => state.stops.length >= MAX_STOPS,
  here: sortFrom,
  note: () => orderNote(state.here, state.instead),
  instead: () => state.instead,
  toggle: (id) => toggleStop(id),
  sortNearest: () => sortNearest(),
  bullets: (s) => lineBulletsFor(s),
  linesText: (s) => linesText(s),
  routes: state.routes,
  loadJson,
  expanded: state.expanded,
  timesHtml: (id) => rowTimesHtml(id),
  setTimes: (ids) => { rowTimes.ids = ids; refreshRows(); },
  paintRoot: (root) => paint(root),
});

// ---------- boot ----------
function wire() {
  $('add-btn').addEventListener('click', openPicker);
  $('clear-all').addEventListener('click', clearAll);
  window.addEventListener('hashchange', () => showView(true));
  wide.addEventListener('change', () => showView());
  mapWide.addEventListener('change', () => showView());
  const tablist = document.querySelector('[role="tablist"]');
  tablist.addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) go(b.dataset.tab); });
  tablist.addEventListener('keydown', (e) => {
    const i = tabBtns.indexOf(document.activeElement);
    if (i < 0) return;
    const j = { ArrowRight: (i + 1) % tabBtns.length, ArrowLeft: (i + tabBtns.length - 1) % tabBtns.length, Home: 0, End: tabBtns.length - 1 }[e.key];
    if (j === undefined) return;
    e.preventDefault();
    tabBtns[j].focus();
    go(tabBtns[j].dataset.tab);
  });
  const toggleExpand = (e) => {
    const b = e.target.closest('[data-expand]');
    if (!b) return false;
    const k = b.dataset.expand;
    if (state.expanded.has(k)) state.expanded.delete(k); else state.expanded.add(k);
    return true;
  };
  els.cards.addEventListener('click', (e) => { if (toggleExpand(e)) render(); });
  $('map-detail').addEventListener('click', (e) => {
    if (toggleExpand(e)) renderDetail();
    else if (e.target.closest('[data-detail-toggle]')) { if (e.target.closest('[aria-disabled="true"]')) return; toggleStop(detail.id); }
    else if (e.target.closest('[data-detail-close]')) closeStation();
    else if (detail.id && e.target.closest('[data-trip-from]')) {
      const st = state.stations.get(detail.id);
      setTripFrom(e.target.closest('[data-trip-from]').dataset.tripFrom === 'set' && st ? { lat: st.lat, lon: st.lon, name: st.name } : null);
      renderDetail();
    }
  });
  $('browse').addEventListener('click', (e) => { if (toggleExpand(e)) browse.paintTimes(); });
  wireHandoff($('map-detail'));
  $('empty-add').addEventListener('click', openPicker);
  $('picker-close').addEventListener('click', () => els.picker.close());
  els.search.addEventListener('input', renderResults);
  els.results.addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]');
    if (b && !b.disabled) addStop(b.dataset.add);
  });
  let lastW = els.cards.parentElement.clientWidth;
  new ResizeObserver(() => { const w = els.cards.parentElement.clientWidth; if (w !== lastW) { lastW = w; render(); } }).observe(els.cards.parentElement);
  els.cards.addEventListener('click', (e) => {
    const b = e.target.closest('[data-remove]');
    if (b) removeStop(b.dataset.remove);
  });
  // Tapping the dim backdrop closes the sheet.
  els.picker.addEventListener('click', (e) => { if (e.target === els.picker) els.picker.close(); });
  // Coming back to the tab (or the page being restored from the back-forward cache) refetches at once and restarts the 20 s timer.
  let lastWake = Date.now(); // the page load itself already fetched
  const wake = (e) => {
    // visibilitychange fires once per return; focus and pageshow often follow it, so those are de-duplicated.
    if (document.hidden || (e.type !== 'visibilitychange' && Date.now() - lastWake < 1000) || (e.type === 'pageshow' && !e.persisted)) return;
    lastWake = Date.now();
    schedule();
    refreshAll();
  };
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('focus', wake);
  window.addEventListener('pageshow', wake);
  setInterval(() => { if (document.hidden) return; if (state.payload) render(); if (detail.id) renderDetail(); }, TICK_MS);
}

async function init() {
  initTips($('tip'));
  wire();
  renderDetail();
  render();
  tab = tabFromHash() || (TABS.includes(rememberedTab()) ? rememberedTab() : 'map');
  history.replaceState(null, '', '#' + tab);
  showView(false, true);
  schedule();
  refresh();
  await loadStations();
}

// The station list feeds the picker and the card names. If it fails, say so and keep retrying
// (5 s, 10 s, 20 s… up to a minute) instead of leaving the picker on "Loading stations…".
async function loadStations(attempt = 0) {
  try {
    const [st, rt] = await Promise.all([loadJson('/data/stations.json'), loadJson('/data/routes.json')]);
    for (const r of rt.routes) state.routes.set(`${r.sys}:${r.id}`, r);
    for (const s of st.stations) state.stations.set(s.id, s);
    state.stationsFailed = false;
  } catch {
    state.stationsFailed = true;
    setTimeout(() => loadStations(attempt + 1), Math.min(60000, 5000 * 2 ** attempt));
  }
  render();
  browse.refresh();
  mapApi?.refresh();
  if (els.picker.open) renderResults();
}

init();
