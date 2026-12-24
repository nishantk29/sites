// Saved bike share docks: kept on this phone next to the saved stops, and shown on Your stops with live counts.
import { esc } from './shared.js';
import { dockLine } from './bike-layer.js';
import { dockWall } from './dock-wall.js';

export const DOCKS_KEY = 'nyc-trains:docks';
export const MAX_DOCKS = 4;
export function readDocks() { try { const a = JSON.parse(localStorage.getItem(DOCKS_KEY) || '[]'); return Array.isArray(a) ? a.filter((x) => typeof x === 'string').slice(0, MAX_DOCKS) : []; } catch { return []; } }
export function writeDocks(a) { try { localStorage.setItem(DOCKS_KEY, JSON.stringify(a.slice(0, MAX_DOCKS))); } catch { /* private mode */ } }

/** Pure: the cards for saved docks. list: [{ id, name, b, e, free, open }] (b null while loading); at: epoch s. */
export function dockCardsHtml(list, at, failed) {
  if (!list.length) return '';
  const when = at ? new Date(at * 1000).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' }) : '';
  return `<h2 class="docks-title">Bike docks</h2>${list.map((d) => `<article class="card dock-card" data-testid="dock-card"><div class="dock-card-head"><h3>${esc(d.name)}</h3><button type="button" class="nk-btn nk-btn--secondary icon-only" data-dock-remove="${esc(d.id)}" aria-label="Remove ${esc(d.name)}" data-tip><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>`
    + (d.b === null || !d.open ? '' : `<div class="dock-wall" data-dock-wall="${esc(d.id)}" aria-hidden="true"></div>`)
    + `<p class="dock-line">${d.b === null ? (failed ? 'Bike counts could not load.' : 'Loading bike counts…') : esc(dockLine(d.b, d.e, d.free, d.open))}</p></article>`).join('')}`
    + (at && (failed || Date.now() / 1000 - at > 180) ? `<p class="note">Bike counts as of ${esc(when)}.</p>` : '');
}

/** Keeps the Your stops dock cards fresh while that tab is in front. */
export function initDockCards(box, visible) {
  const S = { docks: null, s: null, at: 0, failed: false, timer: 0 };
  async function load() {
    clearTimeout(S.timer);
    const mine = readDocks();
    if (!mine.length) { box.innerHTML = ''; box.hidden = true; return; }
    box.hidden = false;
    if (!visible() || document.hidden) { paint(); return; }
    try {
      if (!S.docks) {
        try { S.docks = JSON.parse(localStorage.getItem('nyc-trains:bike-docks') || 'null'); } catch { S.docks = null; }
        if (!S.docks) S.docks = await (await fetch('/api/bikes/docks', { signal: AbortSignal.timeout(10000) })).json();
      }
      const r = await fetch('/api/bikes', { signal: AbortSignal.timeout(10000) });
      if (!r.ok) throw new Error(String(r.status));
      const d = await r.json();
      if (d.v !== S.docks.v) S.docks = await (await fetch(`/api/bikes/docks?v=${d.v}`)).json();
      if (d.v === S.docks.v) { S.s = d.s; S.at = d.ts || d.now; }
      S.failed = false;
    } catch { S.failed = true; }
    paint();
    S.timer = setTimeout(load, 60000);
  }
  function paint() {
    const mine = readDocks();
    const list = mine.map((id) => {
      const i = S.docks ? S.docks.docks.findIndex((x) => x[0] === id) : -1;
      const d = i >= 0 ? S.docks.docks[i] : null;
      return { id, name: d ? d[1] : `Dock ${id}`, b: S.s && i >= 0 ? S.s[i * 4] : null, e: S.s ? S.s[i * 4 + 1] : 0, free: S.s ? S.s[i * 4 + 2] : 0, open: S.s ? S.s[i * 4 + 3] : 1 };
    });
    box.innerHTML = dockCardsHtml(list, S.at, S.failed);
    for (const d of list) dockWall(box.querySelector(`[data-dock-wall="${CSS.escape(d.id)}"]`), d);
  }
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-dock-remove]');
    if (!b) return;
    writeDocks(readDocks().filter((x) => x !== b.dataset.dockRemove));
    paint(); if (!readDocks().length) box.hidden = true;
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
  return { refresh: load };
}
