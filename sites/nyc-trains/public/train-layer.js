// Every subway train, live, drawn over the network map. How they move is in public/motion.js (pure, tested);
// this file fetches /api/trains, keeps the last answer for when the network drops, and draws the trains on one
// canvas above the map with map.project() each frame, so only pixels move (no map source is rebuilt per frame).
import { readableOn } from './contrast.js';
import { segmentIndex, bulletOf, lineOf, statusText } from './trains.js';
import { planOf, placeTrain, takePlan, stepTrain, pointAt } from './motion.js';

const POLL_MS = 15000;
const SAVED_KEY = 'nyc-trains:live';
const FRESH_S = 90; // a feed that fails keeps its trains this long; after a longer break trains are placed afresh
const FADE_MS = 400; // a train that appears, ends or is somewhere else altogether fades instead of popping
// Lines in the picker, in the order the MTA lists them, and the feeds each needs.
export const LINES = ['1', '2', '3', '4', '5', '6', '7', 'A', 'C', 'E', 'B', 'D', 'F', 'M', 'G', 'J', 'Z', 'L', 'N', 'Q', 'R', 'W', 'S', 'SI'];
const LINE_FEEDS = { A: ['ace'], C: ['ace'], E: ['ace'], B: ['bdfm'], D: ['bdfm'], F: ['bdfm'], M: ['bdfm'], G: ['g'], J: ['jz'], Z: ['jz'], L: ['l'], N: ['nqrw'], Q: ['nqrw'], R: ['nqrw'], W: ['nqrw'], S: ['1234567', 'bdfm', 'ace'], SI: ['si'] };
const SHUTTLE_FEED = { GS: '1234567', FS: 'bdfm', H: 'ace' };
const feedOf = (route) => SHUTTLE_FEED[route] || (LINE_FEEDS[lineOf(route)] || ['1234567'])[0];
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
    seg: null, routes: new Map(), data: null, skew: null, skews: [], offline: false, failed: 0,
    lines: null, three: false, visible: false, timer: 0, raf: 0, lastDraw: 0, moving: false,
    live: new Map(), gone: [], sel: null, pts: [], mapDrew: 0, bullets: new Map(), colors: null,
  };

  const serverNow = () => Date.now() / 1000 + (S.skew || 0);
  // An answer from a cache carries the time it was made, up to 15 s ago, so the clock follows the newest of the last
  // few answers. Following each answer's own time would send every train back and forth.
  function setClock(now) {
    S.skews = [...S.skews, now - Date.now() / 1000].slice(-8);
    const best = Math.max(...S.skews);
    S.skew = S.skews.length < 3 && best < 0 && best > -45 ? 0 : best; // the first answers may both be old ones
  }
  // The train card's clock stops soon after the last answer, so an old answer still lists the stops it was given for.
  const cardNow = () => (S.data ? Math.min(serverNow(), S.data.now + FRESH_S) : 0);
  const shown = (t) => !S.lines || S.lines.includes(lineOf(t[1]));

  function restore() {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVED_KEY) || 'null');
      if (saved && saved.trains) { S.data = saved; S.offline = true; }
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
      const late = !S.data || d.now - S.data.now > FRESH_S;
      setClock(d.now);
      keepFailed(d);
      S.data = d; S.offline = false;
      S.failed = Object.values(d.feeds || {}).filter((ts) => !ts).length;
      if (late) S.live.clear();
      takePlans();
      remember(d);
    } catch {
      S.offline = true;
    }
    status();
    draw('step');
    S.timer = setTimeout(poll, POLL_MS);
  }

  // A feed that misses one answer keeps its trains from the last one, so they do not blink out and back.
  function keepFailed(d) {
    if (!S.data || !d.feeds) return;
    for (const [key, ts] of Object.entries(d.feeds)) {
      const had = S.data.feeds?.[key];
      if (ts || !had || d.now - had > FRESH_S) continue;
      d.feeds[key] = had;
      d.trains.push(...S.data.trains.filter((t) => feedOf(t[1]) === key));
    }
  }

  // Hands each train its new plan. The drawn train stays where it is and drives on from there.
  function takePlans() {
    if (!S.data || !S.seg) return;
    const now = serverNow(), before = S.live, known = before.size > 0;
    S.live = new Map();
    for (const t of S.data.trains) {
      const plan = planOf(t, S.seg, S.data.feeds?.[feedOf(t[1])] || S.data.now);
      if (!plan) continue;
      const was = before.get(t[0]), train = takePlan(was, plan, now, S.seg);
      before.delete(t[0]);
      if (train !== was) {
        if (was) leave(was);
        Object.assign(train, { since: known ? performance.now() : 0, heading: null });
      }
      train.info = t;
      S.live.set(t[0], train);
    }
    for (const was of before.values()) leave(was);
  }
  function leave(train) { if (!opts.reduce.matches && !document.hidden) S.gone.push({ ...train, until: performance.now() + FADE_MS }); }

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
  // Read once per look, not per frame: asking the page for a style makes the browser work out its styles again.
  const colors = () => S.colors ??= { ink: css('--ink'), paper: css('--surface'), accent: css('--accent') };
  const forget = () => { S.colors = null; S.bullets.clear(); };
  new MutationObserver(forget).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', forget);
  document.fonts?.addEventListener?.('loadingdone', forget);

  // A line's bullet, drawn once per size and then stamped. Stamps land between pixels, where drawn letters jitter.
  function bullet(route, r, small) {
    const dpr = cv.width / (stage.clientWidth || 1), key = `${route}/${r}/${dpr}`;
    let b = S.bullets.get(key);
    if (!b) {
      const { ink, paper } = colors(), { bg, fg } = color(route);
      const half = r + 2;
      b = Object.assign(document.createElement('canvas'), { width: Math.ceil(half * 2 * dpr), height: Math.ceil(half * 2 * dpr) });
      const c = b.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, half * dpr, half * dpr);
      c.fillStyle = bg; c.strokeStyle = small ? paper : ink; c.lineWidth = small ? 1.5 : 2;
      c.beginPath(); c.arc(0, 0, r, 0, 6.3); c.fill(); c.stroke();
      if (!small) { c.font = g.font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = fg; c.fillText(bulletOf(route), 0, 0.5); }
      b.half = half;
      S.bullets.set(key, b);
    }
    return b;
  }

  // Turns the heading towards the track's, so the wedge swings round a bend instead of flicking.
  function turn(train, bearing, dt) {
    if (train.heading === null || opts.reduce.matches) { train.heading = bearing; return; }
    const d = ((bearing - train.heading + 540) % 360) - 180;
    train.heading += d * Math.min(1, dt * 6);
  }

  function draw(force = false) {
    if (!S.visible || !S.seg || !S.data) return;
    const t0 = performance.now();
    const zoom = map.getZoom();
    // With the camera still, redraw as often as the fastest train crosses a tenth of a pixel: every frame up close,
    // 15 times a second over the whole city.
    const every = S.moving || force ? 0 : Math.min(66, (59000 / 2 ** zoom) * 2.5 - 4);
    if (t0 - S.lastDraw < every) return;
    const dt = (t0 - S.lastDraw) / 1000;
    S.lastDraw = t0;
    const [w, h] = size();
    g.clearRect(0, 0, w, h);
    const now = serverNow();
    const small = zoom < 11.5;
    const r = small ? 4 : zoom < 13 ? 8 : 10;
    const lift = S.three ? Math.min(28, 6 + map.getPitch() / 3) : 0;
    const { ink, accent } = colors();
    const mapBearing = map.getBearing();
    S.pts = [];
    g.font = `700 ${r + 2}px Barlow, system-ui, sans-serif`;
    let selPt = null;
    const paint = (train, alpha) => {
      const p = pointAt(train.plan, train.s), route = train.info[1];
      turn(train, p.bearing, dt);
      const q = map.project([p.lon, p.lat]);
      if (q.x < -20 || q.y < -40 || q.x > w + 20 || q.y > h + 20) return null;
      const x = q.x, y = q.y - lift;
      g.globalAlpha = alpha;
      if (lift) { g.strokeStyle = ink; g.lineWidth = 2; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(x, y); g.stroke(); g.fillStyle = ink; g.beginPath(); g.arc(q.x, q.y, 2, 0, 6.3); g.fill(); }
      // Heading: a small wedge ahead of the bullet, in the train's direction of travel on screen.
      if (!small) {
        const a = ((train.heading - mapBearing) * Math.PI) / 180;
        const sx = Math.sin(a), sy = -Math.cos(a);
        g.fillStyle = ink; g.beginPath();
        g.moveTo(x + sx * (r + 7), y + sy * (r + 7));
        g.lineTo(x + sx * (r - 1) - sy * 5, y + sy * (r - 1) + sx * 5);
        g.lineTo(x + sx * (r - 1) + sy * 5, y + sy * (r - 1) - sx * 5);
        g.closePath(); g.fill();
      }
      const b = bullet(route, r, small);
      g.drawImage(b, x - b.half, y - b.half, b.half * 2, b.half * 2);
      return { x, y };
    };
    S.gone = S.gone.filter((train) => train.until > t0);
    for (const train of S.gone) if (shown(train.info)) paint(train, (train.until - t0) / FADE_MS);
    for (const [id, train] of S.live) {
      if (!shown(train.info)) continue;
      if (opts.reduce.matches) { if (force === 'step') Object.assign(train, placeTrain(train.plan, now)); } else stepTrain(train, now, dt);
      const at = paint(train, opts.reduce.matches ? 1 : Math.min(1, (t0 - train.since) / FADE_MS));
      if (!at) continue;
      S.pts.push({ ...at, t: train.info });
      if (S.sel === id) selPt = at;
    }
    g.globalAlpha = 1;
    if (selPt) { g.strokeStyle = accent; g.lineWidth = 3; g.beginPath(); g.arc(selPt.x, selPt.y, r + 6, 0, 6.3); g.stroke(); }
    stage.dataset.trains = String(S.pts.length);
  }

  function loop() {
    S.raf = 0;
    if (!S.visible || document.hidden) return;
    // While the camera moves, the trains are drawn right after the map draws (below), so they never trail it by a frame.
    if (!S.moving || performance.now() - S.mapDrew > 50) draw();
    S.raf = requestAnimationFrame(loop);
  }
  function start() {
    if (opts.reduce.matches) { draw(true); return; } // step updates: redraw on each answer and on camera moves
    if (!S.raf) S.raf = requestAnimationFrame(loop);
  }

  map.on('movestart', () => { S.moving = true; });
  map.on('moveend', () => { S.moving = false; });
  map.on('render', () => { if (S.moving || opts.reduce.matches) { S.mapDrew = performance.now(); draw(true); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(S.raf); S.raf = 0; clearTimeout(S.timer); } else if (S.visible) { poll(); start(); } });

  restore();
  const ready = Promise.all([loadJson('/data/segments.json'), loadJson('/data/routes.json')]).then(([seg, routes]) => {
    S.seg = segmentIndex(seg);
    for (const r of routes.routes) if (r.sys === 'subway') S.routes.set(r.id, r);
    takePlans(); status(); draw('step');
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
    now: cardNow,
    info: () => ({ offline: S.offline, asOf: S.data?.now || 0 }),
  };
}
