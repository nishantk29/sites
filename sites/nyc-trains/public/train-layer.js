// Every subway train, live, drawn over the network map. Positions come from public/trains.js (pure, tested);
// this file fetches /api/trains, keeps the last answer for when the network drops, and draws the trains on one
// canvas above the map with map.project() each frame, so only pixels move (no map source is rebuilt per frame).
import { readableOn } from './contrast.js';
import { segmentIndex, trainAt, easeGap, bulletOf, lineOf, statusText } from './trains.js';

const POLL_MS = 15000;
const SAVED_KEY = 'nyc-trains:live';
const FREEZE_AFTER_S = 90; // with no fresh data, trains run on their last timings this long, then hold still
// Lines in the picker, in the order the MTA lists them, and the feeds each needs.
export const LINES = ['1', '2', '3', '4', '5', '6', '7', 'A', 'C', 'E', 'B', 'D', 'F', 'M', 'G', 'J', 'Z', 'L', 'N', 'Q', 'R', 'W', 'S', 'SI'];
const LINE_FEEDS = { A: ['ace'], C: ['ace'], E: ['ace'], B: ['bdfm'], D: ['bdfm'], F: ['bdfm'], M: ['bdfm'], G: ['g'], J: ['jz'], Z: ['jz'], L: ['l'], N: ['nqrw'], Q: ['nqrw'], R: ['nqrw'], W: ['nqrw'], S: ['1234567', 'bdfm', 'ace'], SI: ['si'] };
export const feedsFor = (lines) => [...new Set(lines.flatMap((l) => LINE_FEEDS[l] || ['1234567']))].sort();

/**
 * opts: { map, stage, loadJson, stationName(stopId), onStatus(text, state), onPick(train|null), reduce: MediaQueryList }
 * Returns { show(), hide(), setLines(list), set3d(on), hit(point) -> train|null, selected(), select(id|null) }.
 */
export function initTrainLayer(opts) {
  const { map, stage, loadJson } = opts;
  const cv = Object.assign(document.createElement('canvas'), { className: 'trains-canvas' });
  cv.setAttribute('aria-hidden', 'true');
  cv.dataset.testid = 'trains-canvas';
  stage.append(cv);
  const g = cv.getContext('2d');
  const S = {
    seg: null, routes: new Map(), data: null, recvAt: 0, skew: 0, offline: false, failed: 0,
    lines: null, three: false, visible: false, timer: 0, raf: 0, lastDraw: 0, moving: false,
    drawn: new Map(), gaps: new Map(), sel: null, pts: [],
  };

  const serverNow = () => Date.now() / 1000 + S.skew;
  // With fresh data trains run on; with old data they hold where they were a little after the last answer.
  const simNow = () => (S.data ? Math.min(serverNow(), S.data.now + FREEZE_AFTER_S) : 0);
  const shown = (t) => !S.lines || S.lines.includes(lineOf(t[1]));

  function restore() {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVED_KEY) || 'null');
      if (saved && saved.trains) { S.data = saved; S.offline = true; S.skew = 0; }
    } catch { /* nothing saved */ }
  }
  function remember(d) { try { localStorage.setItem(SAVED_KEY, JSON.stringify(d)); } catch { /* full or private */ } }

  async function poll() {
    clearTimeout(S.timer);
    if (!S.visible || document.hidden) return;
    if (S.lines && !S.lines.length) { status(); draw(true); return; }
    const feeds = S.lines ? feedsFor(S.lines) : null;
    try {
      const r = await fetch(`/api/trains${feeds ? `?feeds=${feeds.join(',')}` : ''}`, { signal: AbortSignal.timeout(10000) });
      if (!r.ok) throw new Error(String(r.status));
      const d = await r.json();
      takeGaps();
      S.data = d; S.recvAt = performance.now(); S.skew = d.now - Date.now() / 1000; S.offline = false;
      S.failed = Object.values(d.feeds || {}).filter((ts) => !ts).length;
      remember(d);
    } catch {
      S.offline = true;
    }
    status();
    draw(true);
    S.timer = setTimeout(poll, POLL_MS);
  }

  // Before new positions replace the old, note how far each drawn train will move, so it eases instead of jumping.
  function takeGaps() {
    if (!S.data || !S.seg) return;
    const now = simNow();
    S.gaps.clear();
    for (const t of S.data.trains) {
      const d = S.drawn.get(t[0]);
      if (d) S.gaps.set(t[0], { lon: d.lon, lat: d.lat, now });
    }
    S.drawn.clear();
  }

  function status() {
    if (!S.data) { opts.onStatus(S.offline ? 'Live trains need a connection. They will show when you are back online.' : 'Loading live trains…', 'loading'); return; }
    const list = S.data.trains.filter(shown);
    const lines = new Set(list.map((t) => lineOf(t[1]))).size;
    const text = statusText({ count: list.length, lines, failed: S.failed, asOf: S.data.now, now: serverNow(), offline: S.offline });
    opts.onStatus(text, S.offline ? 'offline' : S.failed ? 'partial' : 'live');
  }

  function color(route) {
    const r = S.routes.get(route);
    const bg = r ? r.color : '7C858C';
    return { bg: `#${bg}`, fg: `#${readableOn(bg, r ? r.text : 'FFFFFF')}` };
  }

  function size() {
    const dpr = Math.min(devicePixelRatio || 1, S.three ? 1.5 : 2);
    const w = stage.clientWidth, h = stage.clientHeight;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return [w, h];
  }

  const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  function draw(force = false) {
    if (!S.visible || !S.seg || !S.data) return;
    const t0 = performance.now();
    const zoom = map.getZoom();
    // The camera is still and trains move a pixel every few seconds at city zoom: redraw less often there.
    const every = S.moving || force ? 0 : zoom >= 14 ? 0 : zoom >= 12 ? 66 : 250;
    if (t0 - S.lastDraw < every) return;
    S.lastDraw = t0;
    const [w, h] = size();
    g.clearRect(0, 0, w, h);
    const now = simNow();
    const since = t0 - S.recvAt;
    const small = zoom < 11.5;
    const r = small ? 4 : zoom < 13 ? 8 : 10;
    const lift = S.three ? Math.min(28, 6 + map.getPitch() / 3) : 0;
    const ink = css('--ink'), paper = css('--surface'), accent = css('--accent');
    const mapBearing = map.getBearing();
    S.pts = [];
    g.font = `700 ${r + 2}px Barlow, system-ui, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    let selPt = null;
    for (const t of S.data.trains) {
      if (!shown(t)) continue;
      let p = trainAt(t, now, S.seg);
      if (!p) continue;
      const gap = S.gaps.get(t[0]);
      if (gap && since < 1300) {
        const [dx, dy] = easeGap([gap.lon - p.lon, gap.lat - p.lat], since);
        p = { ...p, lon: p.lon + dx, lat: p.lat + dy };
      }
      S.drawn.set(t[0], p);
      const q = map.project([p.lon, p.lat]);
      if (q.x < -20 || q.y < -40 || q.x > w + 20 || q.y > h + 20) continue;
      const x = q.x, y = q.y - lift;
      S.pts.push({ x, y, t });
      const { bg, fg } = color(t[1]);
      if (lift) { g.strokeStyle = ink; g.lineWidth = 2; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(x, y); g.stroke(); g.fillStyle = ink; g.beginPath(); g.arc(q.x, q.y, 2, 0, 6.3); g.fill(); }
      // Heading: a small wedge ahead of the bullet, in the train's direction of travel on screen.
      if (!small) {
        const a = ((p.bearing - mapBearing) * Math.PI) / 180;
        const sx = Math.sin(a), sy = -Math.cos(a);
        g.fillStyle = ink; g.beginPath();
        g.moveTo(x + sx * (r + 7), y + sy * (r + 7));
        g.lineTo(x + sx * (r - 1) - sy * 5, y + sy * (r - 1) + sx * 5);
        g.lineTo(x + sx * (r - 1) + sy * 5, y + sy * (r - 1) - sx * 5);
        g.closePath(); g.fill();
      }
      g.fillStyle = bg; g.strokeStyle = small ? paper : ink; g.lineWidth = small ? 1.5 : 2;
      g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); g.stroke();
      if (!small) { g.fillStyle = fg; g.fillText(bulletOf(t[1]), x, y + 0.5); }
      if (S.sel === t[0]) selPt = { x, y };
    }
    if (selPt) { g.strokeStyle = accent; g.lineWidth = 3; g.beginPath(); g.arc(selPt.x, selPt.y, r + 6, 0, 6.3); g.stroke(); }
    if (S.gaps.size && since > 1300) S.gaps.clear();
    stage.dataset.trains = String(S.pts.length);
  }

  function loop() {
    S.raf = 0;
    if (!S.visible || document.hidden) return;
    draw();
    S.raf = requestAnimationFrame(loop);
  }
  function start() {
    if (opts.reduce.matches) { draw(true); return; } // step updates: redraw on each answer and on camera moves
    if (!S.raf) S.raf = requestAnimationFrame(loop);
  }

  map.on('movestart', () => { S.moving = true; });
  map.on('moveend', () => { S.moving = false; });
  map.on('render', () => { if (opts.reduce.matches) draw(true); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(S.raf); S.raf = 0; clearTimeout(S.timer); } else if (S.visible) { poll(); start(); } });

  restore();
  const ready = Promise.all([loadJson('/data/segments.json'), loadJson('/data/routes.json')]).then(([seg, routes]) => {
    S.seg = segmentIndex(seg);
    for (const r of routes.routes) if (r.sys === 'subway') S.routes.set(r.id, r);
    status(); draw(true);
  }).catch(() => opts.onStatus('Live trains could not start. Reopen the map to try again.', 'offline'));

  return {
    show() { S.visible = true; ready.then(() => { poll(); start(); }); status(); },
    hide() { S.visible = false; clearTimeout(S.timer); cancelAnimationFrame(S.raf); S.raf = 0; },
    setLines(list) { S.lines = list && list.length < LINES.length ? list : null; status(); draw(true); poll(); },
    set3d(on) { S.three = on; draw(true); },
    hit(pt, maxPx = 24) {
      let best = null, bd = maxPx;
      for (const p of S.pts) { const d = Math.hypot(p.x - pt.x, p.y - pt.y); if (d <= bd) { bd = d; best = p.t; } }
      return best;
    },
    select(id) { S.sel = id; draw(true); },
    points: () => S.pts.map(({ x, y, t }) => ({ x, y, id: t[0], route: t[1] })),
    train(id) { return S.data?.trains.find((t) => t[0] === id) || null; },
    now: simNow,
    info: () => ({ offline: S.offline, asOf: S.data?.now || 0 }),
  };
}
