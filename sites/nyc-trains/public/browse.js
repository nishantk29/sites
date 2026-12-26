// "Stations": every subway, LIRR and PATH station in one list (By station), or one line at a time in running order (By line).
// Each row shows its lines and its next three trains, loaded only for rows on screen. Stations keep their place in the
// order (out from Times Square, or nearest first once you tap Sort by nearest); a saved one only gets a small "Saved" marker.
import { esc, SYS_WORD, SYS_PREFIX, lineTitle, skipNote } from './shared.js';
import { orderStations, orderLines, orderLinesNote, subwayRank } from './order.js';
import { distanceText, distanceM } from './map.js';

const CHUNK = 40;
const MAX_BADGES = 6;   // line badges shown on a row before "+N"
const MAX_VISIBLE = 24; // rows whose arrivals are loaded at once (the board takes 8 per request)
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const camel = (k) => k.replace(/-(.)/g, (_, c) => c.toUpperCase());

/**
 * ctx: { stations(), stops(), full(), here(), note(), instead(), toggle(id), sortNearest(), bullets(s) -> [html], linesText(s), routes: Map,
 *        loadJson(url), timesHtml(id), setTimes(ids), paintRoot(el) }
 * Returns { rebuild(), refresh(), paintTimes() }.
 */
export function initBrowse(ctx) {
  const $ = (id) => document.getElementById(id);
  const el = {
    search: $('browse-search'), list: $('station-list'), more: $('more-stations'), note: $('order-note'), near: $('sort-near'),
    station: $('browse-station'), line: $('browse-line'), count: $('browse-count'),
    views: [...document.querySelectorAll('[data-view]')], lineBody: $('line-body-view'),
  };
  const st = { view: 'station', order: [], shown: CHUNK, built: -1, line: null, reveal: false, lines: null, loadingLines: false, failed: false };
  const seen = new Map(); // station id -> is on screen (rows on the Stations tab only)
  let io = null, ioTimer = null;

  const matches = (s, words) => { const n = norm(s.name); return words.every((w) => n.includes(w)); };

  function rebuild() {
    const words = norm(el.search.value).split(' ').filter(Boolean);
    const all = ctx.stations();
    st.built = all.length;
    st.order = orderStations(words.length ? all.filter((s) => matches(s, words)) : all, ctx.here());
    st.shown = CHUNK;
    paint();
    paintLine();
  }

  // Line badges, capped; a LIRR station's branches collapse to a count.
  function linesHtml(s) {
    const all = ctx.bullets(s);
    if (s.sys === 'lirr' && all.length > 1) return `<span class="more-lines">${all.length} branches</span>`;
    const more = all.length - MAX_BADGES;
    return all.slice(0, MAX_BADGES).join('') + (more > 0 ? `<span class="more-lines">+${more}</span>` : '');
  }

  // Distances and "Nearest to you" are about you, so they stay off when Times Square stands in.
  function rowHtml({ s, d }, noteText = '', nearest = false) {
    const saved = ctx.stops().includes(s.id);
    const full = !saved && ctx.full();
    const name = esc(s.name);
    const dist = d != null && !ctx.instead() ? `, ${distanceText(d)}` : '';
    return `<li class="strow${nearest ? ' is-nearest' : ''}" data-id="${esc(s.id)}" data-testid="station-row">
      <div class="strow-head">
        <p class="strow-name"><span class="pick-name">${name}</span> <span class="pick-sys">${SYS_WORD[s.sys] || ''}${dist}</span>${saved ? ' <span class="pick-state">Saved</span>' : ''}</p>
        <button type="button" class="nk-btn nk-btn--secondary strow-action" data-toggle="${esc(s.id)}" ${full ? 'aria-disabled="true"' : ''} aria-label="${saved ? `Remove ${name} from your stops` : `Add ${name} to your stops`}">${saved ? 'Remove' : 'Add'}</button>
      </div>
      <div class="pick-lines">${linesHtml(s)}</div>
      ${noteText ? `<p class="stn-note">${esc(noteText)}</p>` : ''}
      <div class="strow-times" data-times-box="${esc(s.id)}"></div>
    </li>`;
  }

  // Repainting replaces the buttons, so put keyboard focus back on the one that had it.
  function keep(root, fn) {
    const a = document.activeElement;
    const k = a && root.contains(a) ? ['toggle', 'expand', 'line', 'line-back', 'line-retry'].find((n) => a.dataset?.[camel(n)] != null) : null;
    const v = k ? a.dataset[camel(k)] : null;
    fn();
    if (k) root.querySelector(`[data-${k}="${CSS.escape(v)}"]`)?.focus({ preventScroll: true });
  }

  function paint() {
    el.note.textContent = st.view === 'line' ? orderLinesNote(ctx.here(), ctx.instead()) : ctx.note();
    el.near.setAttribute('aria-pressed', String(!!ctx.here()));
    const shown = st.order.slice(0, st.shown);
    el.count.textContent = st.order.length ? `${st.order.length} ${st.order.length === 1 ? 'station' : 'stations'}` : '';
    keep(el.list, () => {
      el.list.innerHTML = shown.length ? shown.map((r) => rowHtml(r)).join('') : `<li class="none" role="status">${ctx.stations().length ? 'No stations match. Check the spelling or type part of the name.' : 'Loading stations…'}</li>`;
      ctx.paintRoot(el.list);
      paintTimes();
    });
    const left = st.order.length - shown.length;
    el.more.hidden = left <= 0;
    el.more.textContent = `Show ${Math.min(CHUNK, left)} more`;
    watchRows();
  }

  /** Repaint in place after a stop is added or removed: same order, so nothing jumps under your finger. */
  function refresh() {
    if (st.built !== ctx.stations().length) { rebuild(); return; }
    paint();
    paintLine();
  }

  // Arrivals are asked for only for rows on screen (an observer, so scrolling loads the next rows).
  function watchRows() {
    io?.disconnect();
    seen.clear();
    if (!('IntersectionObserver' in window)) { ctx.setTimes([...el.list.querySelectorAll('.strow')].slice(0, MAX_VISIBLE).map((r) => r.dataset.id)); return; }
    io = new IntersectionObserver((entries) => {
      for (const e of entries) seen.set(e.target.dataset.id, e.isIntersecting);
      clearTimeout(ioTimer);
      ioTimer = setTimeout(() => ctx.setTimes([...seen].filter(([, on]) => on).map(([id]) => id).slice(0, MAX_VISIBLE)), 150);
    }, { rootMargin: '200px 0px' });
    for (const row of document.querySelectorAll('#browse .strow')) io.observe(row);
  }

  function paintTimes() {
    for (const box of document.querySelectorAll('#browse [data-times-box]')) {
      const id = box.dataset.timesBox;
      if (!seen.get(id)) { box.innerHTML = ''; continue; }
      keep(box, () => { box.innerHTML = ctx.timesHtml(id); ctx.paintRoot(box); });
    }
  }

  // ---------- By line ----------
  async function loadLines() {
    if (st.lines || st.loadingLines) return;
    st.loadingLines = true;
    try { st.lines = (await ctx.loadJson('/data/lines.json')).lines; st.failed = false; } catch { st.failed = true; }
    st.loadingLines = false;
    paintLine();
  }

  // Lines that share a trunk on the subway map; a line not listed (a new service) gets a row of its own.
  const TRUNKS = [['1', '2', '3'], ['4', '5', '6', '6X'], ['7', '7X'], ['A', 'C', 'E'], ['B', 'D', 'F', 'FX', 'M'], ['G'], ['J', 'Z'], ['L'], ['N', 'Q', 'R', 'W'], ['GS', 'FS', 'H'], ['SI']];
  const EXPRESS = new Set(['FX', '6X', '7X']);
  const trunks = (items) => {
    const rows = [];
    for (const x of items) {
      const t = TRUNKS.findIndex((g) => g.includes(x.key));
      const row = t < 0 ? null : rows.find((r) => r.t === t);
      if (row) row.items.push(x); else rows.push({ t, items: [x] });
    }
    return rows.map((r) => r.items);
  };

  function paintLine() {
    if (st.view !== 'line') return;
    const stations = new Map(ctx.stations().map((s) => [s.id, s]));
    if (st.failed) { el.lineBody.innerHTML = '<p class="none">Couldn’t load the lines.</p><button type="button" class="nk-btn nk-btn--secondary" data-line-retry>Try again</button>'; return; }
    if (!st.lines || !stations.size) { el.lineBody.innerHTML = '<p class="none">Loading lines…</p>'; return; }
    keep(el.lineBody, () => {
      const l = st.line && st.lines.find((x) => x.key === st.line);
      if (!l) {
        // Lines ordered by location (nearest first, or north to south without one); each system keeps its own heading.
        const ranked = orderLines(st.lines.map((x) => ({ ...x, key: x.key, rank: x.sys === 'subway' ? subwayRank(x.key) : null, stations: x.segs.flatMap((g) => g.st.map((e) => stations.get(`${SYS_PREFIX[x.sys]}:${e[0]}`))).filter(Boolean) })), ctx.here());
        const group = (sys, label) => {
          // FX, 6X and 7X are the express runs of F, 6 and 7 and stop only where those do, so they are not cards of their own (their pages still open from a bullet).
          const items = ranked.filter((x) => x.sys === sys && !(sys === 'subway' && EXPRESS.has(x.key)));
          const names = items.map((x) => lineTitle(x, ctx.routes).h1);
          const card = (x) => {
            const t = lineTitle(x, ctx.routes);
            const dist = x.d != null && !ctx.instead() ? `<span class="pick-sys pick-dist">${distanceText(x.d)}</span>` : '';
            const dup = names.filter((n) => n === t.h1).length > 1;
            return `<li${dup ? ' class="pick-wide"' : ''}><button type="button" class="linepick" data-line="${esc(x.key)}" aria-label="${esc(`${t.h1}, ${t.sub}`)}"><span class="linepick-bullet" aria-hidden="true">${t.bullet}</span><span><span class="pick-name">${esc(t.h1)}</span> <span class="pick-sys${dup ? ' pick-keep' : ''}">${esc(t.sub)}</span>${dist ? ` ${dist}` : ''}</span></button></li>`;
          };
          // Subway cards sit in one row per trunk (1 2 3, 4 5 6, A C E ...), as on the MTA's map; the other systems are one list.
          const rows = sys === 'subway' ? trunks(items) : [items];
          return items.length ? `<h3 class="line-group">${label}</h3>${rows.map((r) => `<ul class="linelist${sys === 'subway' ? ' linelist--subway' : ''}">${r.map(card).join('')}</ul>`).join('')}` : '';
        };
        el.lineBody.innerHTML = group('subway', 'Subway') + group('lirr', 'Long Island Rail Road') + group('path', 'PATH');
      } else {
        const t = lineTitle(l, ctx.routes);
        const many = l.segs.length > 1;
        const here = ctx.instead() ? null : ctx.here();
        const rows = l.segs.flatMap((g) => g.st.map((e) => stations.get(`${SYS_PREFIX[l.sys]}:${e[0]}`)).filter(Boolean));
        const dists = here ? rows.map((s) => distanceM(here.lat, here.lon, s.lat, s.lon)) : [];
        const nearId = here ? rows[dists.indexOf(Math.min(...dists))]?.id : null;
        el.lineBody.innerHTML = `<button type="button" class="nk-btn nk-btn--secondary" data-line-back="1">All lines</button>
          <div class="line-head linepick-head"><span aria-hidden="true">${t.bullet}</span><h3>${esc(t.h1)}</h3></div>
          <p class="note-flat">${esc(t.sub)}. Stations in running order.</p>
          ${l.segs.map((g) => `<section class="line-sec">${g.label || many ? `<h4 class="seg-title">${esc(g.label || 'All trains')}</h4>` : ''}<ul class="stlist">${g.st.map((e) => {
            const s = stations.get(`${SYS_PREFIX[l.sys]}:${e[0]}`);
            if (!s) return '';
            const near = s.id === nearId;
            const note = [skipNote(e, stations, l.sys), near ? 'Nearest to you' : ''].filter(Boolean).join('. ');
            return rowHtml({ s, d: here ? distanceM(here.lat, here.lon, s.lat, s.lon) : null }, note, near);
          }).join('')}</ul></section>`).join('')}`;
      }
      ctx.paintRoot(el.lineBody);
      if (st.line && st.reveal) { st.reveal = false; el.lineBody.querySelector('.is-nearest')?.scrollIntoView({ block: 'center' }); }
    });
    watchRows();
  }

  // ---------- events ----------
  const onRows = (root) => root.addEventListener('click', (e) => {
    const t = e.target.closest('[data-toggle]');
    if (t && t.getAttribute('aria-disabled') !== 'true') ctx.toggle(t.dataset.toggle);
  });
  onRows(el.list);
  onRows(el.lineBody);
  el.lineBody.addEventListener('click', (e) => {
    const p = e.target.closest('[data-line]');
    if (p) { st.line = p.dataset.line; st.reveal = true; paintLine(); el.lineBody.querySelector('[data-line-back]')?.focus(); return; }
    if (e.target.closest('[data-line-back]')) { const k = st.line; st.line = null; paintLine(); el.lineBody.querySelector(`[data-line="${CSS.escape(k)}"]`)?.focus(); return; }
    if (e.target.closest('[data-line-retry]')) { st.failed = false; loadLines(); }
  });
  el.search.addEventListener('input', rebuild);
  el.more.addEventListener('click', () => { st.shown += CHUNK; paint(); });
  el.near.addEventListener('click', async () => {
    el.near.disabled = true; el.near.setAttribute('aria-busy', 'true');
    await ctx.sortNearest();
    el.near.disabled = false; el.near.removeAttribute('aria-busy');
    el.near.focus();
  });
  for (const b of el.views) b.addEventListener('click', () => {
    st.view = b.dataset.view;
    for (const o of el.views) o.setAttribute('aria-pressed', String(o === b));
    el.station.hidden = st.view !== 'station';
    $('browse-find-wrap').hidden = st.view !== 'station';
    el.line.hidden = st.view !== 'line';
    if (st.view === 'line') { el.note.textContent = orderLinesNote(ctx.here(), ctx.instead()); paintLine(); loadLines(); } else rebuild();
  });

  paint();
  return { rebuild, refresh, paintTimes };
}
