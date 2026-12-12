// The network map: every station on one pannable, zoomable canvas drawn from stations.json and shapes.json.
// No tiles and no library. The geometry lives in netmap.js (tested); this file draws it and listens for fingers, wheel and keys.
import { loadJson, esc } from './shared.js';
import { loadShapes, unpack } from './map.js';
import { project, unproject, toScreen, toWorld, boundsOf, fitView, zoomAt, panBy, hitTest, priority, minPriority, dotRadius, dotStroke, thinDots, THIN_BELOW, openBox, mix, placeLabels, LIMITS } from './netmap.js';

const FIT_PAD = 36, FIT_PAD_R = 100; // px kept clear around the box, wider on the right where the zoom buttons sit, so nothing at the edge is cut or covered
const FONT = '700 15px Geist, system-ui, sans-serif';
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/**
 * ctx: { stations(), routeColor(s) -> hex, saved(id), selected(), here(), select(id|null), locate() -> Promise }
 * Returns { show(), refresh() }.
 */
export function initMapView(ctx) {
  const $ = (id) => document.getElementById(id);
  const canvas = $('net-map'), stage = $('map-stage'), status = $('map-status'), find = $('map-search'), found = $('map-found');
  const g = canvas.getContext('2d');
  const S = { w: 0, h: 0, dpr: 1, view: null, pts: [], bounds: null, shapes: null, geo: null, built: -1, raf: 0, mode: 'open' };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  const say = (t) => { status.textContent = t; status.hidden = !t; };

  function build() {
    const all = ctx.stations();
    if (S.built === all.length) return;
    S.built = all.length;
    S.pts = all.map((s) => ({ id: s.id, s, ...project(s.lat, s.lon) }));
    if (!S.pts.length) return;
    const b = boundsOf(S.pts);
    S.bounds = { x0: b.x0 - 10000, x1: b.x1 + 10000, y0: b.y0 - 10000, y1: b.y1 + 10000 };
    S.fitBox = boundsOf(S.pts.filter((p) => p.s.sys !== 'lirr')); // the city; the rest of Long Island is a pan away
  }

  // Your saved stops if you have any, else the whole city.
  const opening = () => openBox(S.pts.filter((p) => ctx.saved(p.id)), S.fitBox);

  const refit = () => { S.view = fitView(S.mode === 'city' ? S.fitBox : opening(), S.w, S.h, FIT_PAD, LIMITS, FIT_PAD_R); };

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return false;
    const dpr = window.devicePixelRatio || 1;
    if (w !== S.w || h !== S.h || dpr !== S.dpr) {
      Object.assign(S, { w, h, dpr });
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      // Until you move the map it keeps fitting the box it last fitted (your stops, or the whole city after the fit button), so a
      // resize or a turn of the phone never leaves it cropped. A map you have moved keeps its zoom.
      if (S.mode) refit();
    }
    if (!S.view && S.fitBox) refit();
    return true;
  }

  const invalidate = () => { if (!S.raf) S.raf = requestAnimationFrame(() => { S.raf = 0; draw(); }); };

  function colours() {
    const cs = getComputedStyle(document.documentElement);
    const c = (n) => cs.getPropertyValue(n).trim();
    const bg = c('--bg'), ink = c('--ink');
    return { bg, ink, surface: c('--surface'), accent: c('--accent'), land: mix(bg, ink, 0.07), coast: mix(bg, ink, 0.3) };
  }

  function drawShape(p, r, fill, ink, lw) {
    g.beginPath();
    if (p.s.sys === 'subway') g.arc(p.sx, p.sy, r, 0, Math.PI * 2);
    else if (p.s.sys === 'lirr') g.roundRect(p.sx - r * 0.9, p.sy - r * 0.9, r * 1.8, r * 1.8, 2);
    else { const d = r * 1.3; g.moveTo(p.sx, p.sy - d); g.lineTo(p.sx + d, p.sy); g.lineTo(p.sx, p.sy + d); g.lineTo(p.sx - d, p.sy); g.closePath(); }
    g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.strokeStyle = ink; g.stroke();
  }

  function draw() {
    if (!resize() || !S.view) return;
    const { w, h, view: v } = S;
    const col = colours();
    g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    g.lineCap = 'round'; g.lineJoin = 'round';

    // Land: a quiet outline so you can tell where the rivers and boroughs are
    if (S.geo) {
      // Two groups, each filled on its own: the coarse county outlines overlap the sharper borough ones, and filling them
      // together would punch holes where they overlap.
      g.lineWidth = 1; g.fillStyle = col.land; g.strokeStyle = col.coast;
      for (const group of S.geo) {
        g.beginPath();
        for (const r of group) {
          for (let i = 0; i < r.xs.length; i++) {
            const sx = w / 2 + (r.xs[i] - v.cx) * v.scale, sy = h / 2 - (r.ys[i] - v.cy) * v.scale;
            if (i) g.lineTo(sx, sy); else g.moveTo(sx, sy);
          }
          g.closePath();
        }
        g.fill(); g.stroke();
      }
    }

    // Tracks
    if (S.shapes) {
      const tl = toWorld(v, w, h, -20, -20), br = toWorld(v, w, h, w + 20, h + 20);
      const lw = v.scale < 0.02 ? 2 : v.scale < 0.08 ? 3 : 4.5;
      const casing = v.scale >= 0.03;
      for (const pass of casing ? [0, 1] : [1]) {
        for (const sh of S.shapes) {
          if (sh.b.x1 < tl.x || sh.b.x0 > br.x || sh.b.y1 < br.y || sh.b.y0 > tl.y) continue;
          g.beginPath();
          for (let i = 0; i < sh.xs.length; i++) {
            const sx = w / 2 + (sh.xs[i] - v.cx) * v.scale, sy = h / 2 - (sh.ys[i] - v.cy) * v.scale;
            if (i) g.lineTo(sx, sy); else g.moveTo(sx, sy);
          }
          g.lineWidth = pass ? lw : lw + 3; g.strokeStyle = pass ? `#${sh.c}` : col.ink; g.stroke();
        }
      }
    }

    // Stations: only those on screen, plain ones first so saved and selected sit on top
    const sel = ctx.selected();
    const vis = [];
    for (const p of S.pts) {
      const { sx, sy } = toScreen(v, w, h, p.x, p.y);
      if (sx < -30 || sx > w + 30 || sy < -30 || sy > h + 30) continue;
      vis.push({ ...p, sx, sy, saved: ctx.saved(p.id), sel: p.id === sel });
    }
    const r0 = dotRadius(v.scale), lw = dotStroke(v.scale);
    vis.sort((a, b) => (a.sel - b.sel) || (a.saved - b.saved) || (a.s.routes || []).length - (b.s.routes || []).length);
    // Zoomed out, stations a few metres apart would be one blob: draw the busiest of each cluster and leave the rest out
    const drawn = v.scale < THIN_BELOW ? thinDots(vis.map((p) => ({ ...p, keep: p.sel || p.saved, prio: priority(p.s) })), r0 * 2 + 1.5) : vis;
    drawn.sort((a, b) => (a.sel - b.sel) || (a.saved - b.saved) || (a.s.routes || []).length - (b.s.routes || []).length);
    for (const p of drawn) {
      const r = r0 * ((p.s.routes || []).length >= 4 && p.s.sys === 'subway' ? 1.25 : 1);
      p.r = r;
      if (p.sel || p.saved) {
        g.lineWidth = 3;
        g.strokeStyle = col.surface; g.beginPath(); g.arc(p.sx, p.sy, r + 4, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = p.sel ? col.ink : col.accent; g.beginPath(); g.arc(p.sx, p.sy, r + 7, 0, Math.PI * 2); g.stroke();
      }
      drawShape(p, r, `#${ctx.routeColor(p.s)}`, col.ink, lw);
    }

    // You
    const me = ctx.here();
    if (me) {
      const q = project(me.lat, me.lon), { sx, sy } = toScreen(v, w, h, q.x, q.y);
      g.globalAlpha = 0.5; g.lineWidth = 3; g.strokeStyle = col.accent; g.beginPath(); g.arc(sx, sy, 20, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
      g.fillStyle = col.accent; g.strokeStyle = col.ink; g.lineWidth = 2.5; g.beginPath(); g.arc(sx, sy, 7, 0, Math.PI * 2); g.fill(); g.stroke();
    }

    // Labels: only as many as fit without touching
    g.font = FONT; g.textBaseline = 'middle';
    const min = minPriority(v.scale);
    const cands = drawn.map((p) => ({ id: p.id, sx: p.sx, sy: p.sy, r: p.r + (p.saved || p.sel ? 7 : 0), text: p.s.name, prio: priority(p.s, { saved: p.saved, selected: p.sel }) })).filter((c) => c.prio >= min);
    // A name under the zoom buttons would be half hidden, so it is left off
    const cr = $('map-stage').querySelector('.mapctl').getBoundingClientRect(), sr = stage.getBoundingClientRect();
    const ctl = { x: cr.left - sr.left - 6, y: cr.top - sr.top - 6, w: cr.width + 12, h: cr.height + 12 };
    const underCtl = (l) => l.x < ctl.x + ctl.w && ctl.x < l.x + l.w && l.y < ctl.y + ctl.h && ctl.y < l.y + l.h;
    for (const l of placeLabels(cands, (t) => g.measureText(t).width, { w, h }, { height: 18, gap: 4 }).filter((l) => !underCtl(l))) {
      g.lineWidth = 4; g.strokeStyle = col.bg; g.strokeText(l.text, l.x, l.y + l.h / 2);
      g.fillStyle = col.ink; g.fillText(l.text, l.x, l.y + l.h / 2);
    }
    // Scale of the current view for tests and screen readers
    canvas.dataset.scale = v.scale.toFixed(5);
    canvas.dataset.dot = r0.toFixed(2);
    if (S.geo) canvas.dataset.geo = '1';
  }

  // ---------- moving the map ----------
  const set = (v) => { S.view = v; S.mode = null; invalidate(); };
  const rect = () => canvas.getBoundingClientRect();
  const zoomBy = (f, sx = S.w / 2, sy = S.h / 2) => set(zoomAt(S.view, f, sx, sy, S.w, S.h));
  const panPx = (dx, dy) => set(panBy(S.view, dx, dy, S.bounds));
  const fit = () => { S.mode = 'city'; refit(); invalidate(); };

  const ptrs = new Map();
  let tap = null, pinch = 0;
  const dist = () => { const [a, b] = [...ptrs.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const mid = () => { const [a, b] = [...ptrs.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };

  canvas.addEventListener('pointerdown', (e) => {
    const r = rect();
    canvas.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX - r.left, y: e.clientY - r.top });
    tap = ptrs.size === 1 ? { x: e.clientX - r.left, y: e.clientY - r.top, moved: false, touch: e.pointerType !== 'mouse' } : null;
    pinch = ptrs.size === 2 ? dist() : 0;
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = ptrs.get(e.pointerId);
    if (!p) return;
    const r = rect(), x = e.clientX - r.left, y = e.clientY - r.top, dx = x - p.x, dy = y - p.y;
    if (ptrs.size === 1) {
      if (tap && !tap.moved && Math.hypot(x - tap.x, y - tap.y) > 6) tap.moved = true;
      Object.assign(p, { x, y });
      if (tap?.moved) panPx(dx, dy);
    } else if (ptrs.size === 2) {
      const before = mid();
      Object.assign(p, { x, y });
      const now = mid(), d = dist();
      let v = panBy(S.view, now.x - before.x, now.y - before.y, S.bounds);
      if (pinch > 0 && d > 0) v = zoomAt(v, d / pinch, now.x, now.y, S.w, S.h);
      pinch = d;
      set(v);
    }
  });
  const end = (e) => {
    const p = ptrs.get(e.pointerId);
    ptrs.delete(e.pointerId);
    pinch = ptrs.size === 2 ? dist() : 0;
    if (p && tap && !tap.moved && e.type === 'pointerup') pick(tap.x, tap.y, tap.touch ? 26 : 16);
    if (!ptrs.size) tap = null;
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const r = rect();
    zoomBy(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });

  function pick(sx, sy, radius) {
    const i = hitTest(S.pts, S.view, S.w, S.h, sx, sy, radius);
    if (i < 0) { ctx.select(null); say(''); return; }
    choose(S.pts[i].id);
  }
  function choose(id) {
    ctx.select(id);
    invalidate();
    if (innerWidth < 900) $('map-detail').scrollIntoView({ block: 'nearest', behavior: reduce.matches ? 'auto' : 'smooth' });
  }

  canvas.addEventListener('keydown', (e) => {
    const step = 80, k = e.key;
    if (k === 'ArrowLeft') panPx(step, 0);
    else if (k === 'ArrowRight') panPx(-step, 0);
    else if (k === 'ArrowUp') panPx(0, step);
    else if (k === 'ArrowDown') panPx(0, -step);
    else if (k === '+' || k === '=') zoomBy(1.4);
    else if (k === '-' || k === '_') zoomBy(1 / 1.4);
    else if (k === '0') fit();
    else if (k === 'Escape') { ctx.select(null); say(''); }
    else if (k === 'Enter' || k === ' ') {
      const i = hitTest(S.pts, S.view, S.w, S.h, S.w / 2, S.h / 2, 90);
      if (i < 0) say('No station near the middle. Zoom in or move the map.'); else { say(''); choose(S.pts[i].id); }
    } else return;
    e.preventDefault();
  });

  $('zoom-in').addEventListener('click', () => zoomBy(1.6));
  $('zoom-out').addEventListener('click', () => zoomBy(1 / 1.6));
  $('zoom-fit').addEventListener('click', fit);

  // ---------- find a station, and near me ----------
  function focusOn(id) {
    const p = S.pts.find((x) => x.id === id);
    if (!p) return;
    set({ cx: p.x, cy: p.y, scale: Math.max(S.view.scale, 0.12) });
    choose(id);
  }
  function renderFound() {
    const words = norm(find.value).split(' ').filter(Boolean);
    if (!words.length) { found.hidden = true; found.innerHTML = ''; return; }
    const hits = ctx.stations().filter((s) => { const n = norm(s.name); return words.every((w) => n.includes(w)); }).slice(0, 6);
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
    const q = project(r.here.lat, r.here.lon);
    say('Your location is on the map.');
    set({ cx: q.x, cy: q.y, scale: Math.max(S.view.scale, 0.1) });
  });

  // ---------- keeping the picture right ----------
  new ResizeObserver(() => invalidate()).observe(stage);
  new MutationObserver(invalidate).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', invalidate);

  async function loadGeo() {
    const raw = await loadJson('/data/geo.json').catch(() => null);
    if (!raw) return;
    S.geo = [raw.region, raw.nyc].map((group) => group.map((a) => {
      const q = unpack(a).map(([lon, lat]) => project(lat, lon));
      return { xs: Float64Array.from(q, (p) => p.x), ys: Float64Array.from(q, (p) => p.y) };
    }));
    invalidate();
  }

  async function loadTracks() {
    const raw = await loadShapes(loadJson);
    if (!raw) return;
    S.shapes = raw.map((s) => {
      const q = s.pts.map(([lon, lat]) => project(lat, lon));
      return { c: s.c, xs: Float64Array.from(q, (p) => p.x), ys: Float64Array.from(q, (p) => p.y), b: boundsOf(q) };
    });
    invalidate();
  }

  return {
    show() { build(); if (!S.shapes) { loadTracks(); loadGeo(); } renderFound(); requestAnimationFrame(() => { build(); invalidate(); }); canvas.dataset.ready = '1'; },
    refresh() { build(); invalidate(); },
    unproject,
  };
}
