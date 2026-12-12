// "All stations": every subway, LIRR and PATH station in one list (By station), or one line at a time in running order (By line).
// Saved stops are pinned first. The order is nearest first once you tap Sort by nearest, north to south until then.
import { esc, SYS_WORD, SYS_PREFIX, lineTitle, skipNote } from './shared.js';
import { orderStations } from './order.js';
import { distanceText } from './map.js';

const CHUNK = 40;
const MAX_OPEN = 8; // the board endpoint answers for up to 8 stations at once
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const camel = (k) => k.replace(/-(.)/g, (_, c) => c.toUpperCase());
const safeId = (id) => id.replace(/[^a-z0-9]/gi, '-');

/**
 * ctx: { stations(), stops(), full(), here(), note(), toggle(id), sortNearest(), bullets(s) -> [html], linesText(s), routes: Map,
 *        loadJson(url), expanded: Set, timesHtml(id), setTimes(ids), paintRoot(el) }
 * Returns { rebuild(), refresh(), paintTimes() }.
 */
export function initBrowse(ctx) {
  const $ = (id) => document.getElementById(id);
  const el = {
    search: $('browse-search'), list: $('station-list'), more: $('more-stations'), note: $('order-note'), near: $('sort-near'),
    station: $('browse-station'), line: $('browse-line'), count: $('browse-count'),
    views: [...document.querySelectorAll('[data-view]')], lineBody: $('line-body-view'),
  };
  const st = { view: 'station', order: [], shown: CHUNK, built: -1, open: [], lines: null, line: null, loadingLines: false, failed: false };

  const matches = (s, words) => { const n = norm(s.name); return words.every((w) => n.includes(w)); };

  function rebuild() {
    const words = norm(el.search.value).split(' ').filter(Boolean);
    const all = ctx.stations();
    st.built = all.length;
    st.order = orderStations(words.length ? all.filter((s) => matches(s, words)) : all, ctx.here(), ctx.stops());
    st.shown = CHUNK;
    paint();
    paintLine();
  }

  function rowHtml({ s, d }, noteText = '') {
    const saved = ctx.stops().includes(s.id);
    const full = !saved && ctx.full();
    const open = st.open.includes(s.id);
    const name = esc(s.name);
    const dist = d != null ? `, ${distanceText(d)}` : '';
    return `<li class="strow" data-id="${esc(s.id)}" data-testid="station-row">
      <div class="strow-main">
        <div><span class="pick-name">${name}</span> <span class="pick-sys">${SYS_WORD[s.sys] || ''}${dist}</span>${saved ? ' <span class="pick-state">Saved</span>' : ''}</div>
        <div class="pick-lines">${ctx.bullets(s).join('')}</div>
        ${noteText ? `<p class="stn-note">${esc(noteText)}</p>` : ''}
      </div>
      <div class="strow-actions">
        <button type="button" class="nk-btn nk-btn--secondary" data-times="${esc(s.id)}" aria-expanded="${open}" aria-controls="times-${esc(safeId(s.id))}" aria-label="Next trains at ${name}">Next trains</button>
        <button type="button" class="nk-btn ${saved ? 'nk-btn--danger' : 'nk-btn--secondary'}" data-toggle="${esc(s.id)}" ${full ? 'aria-disabled="true"' : ''} aria-label="${saved ? `Remove ${name} from your stops` : `Add ${name} to your stops`}">${saved ? 'Remove' : 'Add'}</button>
      </div>
      <div class="strow-times" id="times-${esc(safeId(s.id))}" data-times-box="${esc(s.id)}" ${open ? '' : 'hidden'}></div>
    </li>`;
  }

  // Repainting replaces the buttons, so put keyboard focus back on the one that had it.
  function keep(root, fn) {
    const a = document.activeElement;
    const k = a && root.contains(a) ? ['toggle', 'times', 'expand', 'line', 'line-back'].find((n) => a.dataset?.[camel(n)] != null) : null;
    const v = k ? a.dataset[camel(k)] : null;
    fn();
    if (k) root.querySelector(`[data-${k}="${CSS.escape(v)}"]`)?.focus({ preventScroll: true });
  }

  function paint() {
    el.note.textContent = ctx.note();
    el.near.querySelector('span').textContent = ctx.here() ? 'Update my location' : 'Sort by nearest';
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
  }

  /** Repaint in place after a stop is added or removed: same order, so nothing jumps under your finger. */
  function refresh() {
    if (st.built !== ctx.stations().length) { rebuild(); return; }
    paint();
    paintLine();
  }

  function paintTimes() {
    for (const box of document.querySelectorAll('#browse [data-times-box]')) {
      const id = box.dataset.timesBox;
      if (!st.open.includes(id)) { box.hidden = true; continue; }
      box.hidden = false;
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

  function paintLine() {
    if (st.view !== 'line') return;
    const stations = new Map(ctx.stations().map((s) => [s.id, s]));
    if (st.failed) { el.lineBody.innerHTML = '<p class="none">Couldn’t load the lines.</p><button type="button" class="nk-btn nk-btn--secondary" data-line-retry>Try again</button>'; return; }
    if (!st.lines || !stations.size) { el.lineBody.innerHTML = '<p class="none">Loading lines…</p>'; return; }
    keep(el.lineBody, () => {
      const l = st.line && st.lines.find((x) => x.key === st.line);
      if (!l) {
        const group = (sys, label) => {
          const items = st.lines.filter((x) => x.sys === sys);
          return items.length ? `<h3 class="line-group">${label}</h3><ul class="linelist">${items.map((x) => {
            const t = lineTitle(x, ctx.routes);
            return `<li><button type="button" class="linepick" data-line="${esc(x.key)}"><span class="linepick-bullet" aria-hidden="true">${t.bullet}</span><span><span class="pick-name">${esc(t.h1)}</span> <span class="pick-sys">${esc(t.sub)}</span></span></button></li>`;
          }).join('')}</ul>` : '';
        };
        el.lineBody.innerHTML = group('subway', 'Subway') + group('lirr', 'Long Island Rail Road') + group('path', 'PATH');
      } else {
        const t = lineTitle(l, ctx.routes);
        const many = l.segs.length > 1;
        el.lineBody.innerHTML = `<button type="button" class="nk-btn nk-btn--secondary" data-line-back="1">All lines</button>
          <div class="line-head linepick-head"><span aria-hidden="true">${t.bullet}</span><h3>${esc(t.h1)}</h3></div>
          <p class="note-flat">${esc(t.sub)}. Stations in running order.</p>
          ${l.segs.map((g) => `<section class="line-sec">${g.label || many ? `<h4 class="seg-title">${esc(g.label || 'All trains')}</h4>` : ''}<ul class="stlist">${g.st.map((e) => {
            const s = stations.get(`${SYS_PREFIX[l.sys]}:${e[0]}`);
            return s ? rowHtml({ s, d: null }, skipNote(e, stations, l.sys)) : '';
          }).join('')}</ul></section>`).join('')}`;
      }
      ctx.paintRoot(el.lineBody);
      paintTimes();
    });
  }

  // ---------- events ----------
  const onRows = (root) => root.addEventListener('click', (e) => {
    const t = e.target.closest('[data-toggle]');
    if (t) { if (t.getAttribute('aria-disabled') !== 'true') ctx.toggle(t.dataset.toggle); return; }
    const tm = e.target.closest('[data-times]');
    if (tm) {
      const id = tm.dataset.times;
      st.open = st.open.includes(id) ? st.open.filter((x) => x !== id) : [...st.open, id].slice(-MAX_OPEN);
      ctx.setTimes(st.open);
      for (const b of document.querySelectorAll(`#browse [data-times="${CSS.escape(id)}"]`)) b.setAttribute('aria-expanded', String(st.open.includes(id)));
      paintTimes();
    }
  });
  onRows(el.list);
  onRows(el.lineBody);
  el.lineBody.addEventListener('click', (e) => {
    const p = e.target.closest('[data-line]');
    if (p) { st.line = p.dataset.line; paintLine(); el.lineBody.querySelector('[data-line-back]')?.focus(); return; }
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
    el.line.hidden = st.view !== 'line';
    if (st.view === 'line') { paintLine(); loadLines(); } else rebuild();
  });

  paint();
  return { rebuild, refresh, paintTimes };
}
