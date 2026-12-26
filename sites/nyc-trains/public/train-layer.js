// Every subway train, live, drawn over the network map. How they move is in public/motion.js (pure, tested);
// this file fetches /api/trains, keeps the last answer for when the network drops, and draws the trains on one
// canvas above the map with map.project() each frame, so only pixels move (no map source is rebuilt per frame).
import { readableOn } from './contrast.js';
import { segmentIndex, bulletOf, lineOf, statusText } from './trains.js';
import { planOf, placeTrain, takePlan, stepTrain, pointAt, due } from './motion.js';
import { consistOf, carSpans, MODELS } from './cars.js';

const POLL_MS = 15000;
const SAVED_KEY = 'nyc-trains:live';
const FRESH_S = 90; // a feed that fails keeps its trains this long; after a longer break trains are placed afresh
const IDLE_MS = 250; // how often every train is looked at while the map is out of view
const FADE_MS = 400; // a train that appears, ends or is somewhere else altogether fades instead of popping
const CARS_ZOOM = 14; // from here a train is drawn car by car; further out it is just its bullet
const STEEL = '#C9CDD2', STEEL_EDGE = '#22262B', BLACK_END = '#111317'; // a car looks the same in light and dark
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
    live: new Map(), drawN: 0, gone: [], sel: null, pts: [], mapDrew: 0, bullets: new Map(), colors: null,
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
    const dpr = S.dpr = Math.min(devicePixelRatio || 1, S.three ? 1.5 : 2);
    // The stage's size is kept by a ResizeObserver: reading clientWidth every frame, right after the map has changed the page, makes the browser lay it out again.
    const w = S.cw ?? (S.cw = stage.clientWidth), h = S.ch ?? (S.ch = stage.clientHeight);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return [w, h];
  }

  new ResizeObserver(() => { S.cw = stage.clientWidth; S.ch = stage.clientHeight; }).observe(stage);
  const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  // Read once per look, not per frame: asking the page for a style makes the browser work out its styles again.
  const colors = () => S.colors ??= { ink: css('--ink'), paper: css('--surface'), accent: css('--accent') };
  const forget = () => { S.colors = null; S.bullets.clear(); };
  new MutationObserver(forget).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', forget);
  document.fonts?.addEventListener?.('loadingdone', forget);

  // A line's bullet, drawn once per size and then stamped. Stamps land between pixels, where drawn letters jitter.
  function bullet(route, r, small) {
    const dpr = S.dpr || 1, key = `${route}/${r}/${dpr}`;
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

  // Screen pixels to a metre of track at the middle of the map.
  const pxPerM = (zoom) => (512 * 2 ** zoom) / (40075016 * Math.cos((map.getCenter().lat * Math.PI) / 180));

  // Trains each way share one line on the map, so a drawn train keeps to its right, as they do on the tracks.
  function aside(q, bearing, px) {
    const a = ((bearing - map.getBearing()) * Math.PI) / 180;
    return { x: q.x + Math.cos(a) * px, y: q.y + Math.sin(a) * px };
  }

  // The train car by car, to scale along the track and wider than life so it can be seen. Returns false for a route with
  // no known car.
  function cars(train, route, width, lift) {
    const consist = consistOf(route);
    if (!consist) return false;
    const spans = carSpans(train.plan, train.s, consist).map((ends) => ends.map((p) => {
      const q = aside(map.project([p.lon, p.lat]), p.bearing, width / 2 + 1);
      return { x: q.x, y: q.y };
    }));
    const high = lift ? Math.min(6, lift / 3) : 0;
    const between = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    // One stroke for all the cars of a train at a time, not one for each car: far less work for a phone.
    const stroke = (w, style, dy = 0, reach = 0) => {
      g.strokeStyle = style; g.lineWidth = w; g.beginPath();
      for (const [a, b] of spans) {
        const out = reach / (Math.hypot(b.x - a.x, b.y - a.y) || 1);
        const from = out ? between(a, b, -out) : a, to = out ? between(a, b, 1 + out) : b;
        g.moveTo(from.x, from.y - dy); g.lineTo(to.x, to.y - dy);
      }
      g.stroke();
    };
    g.lineCap = 'butt';
    if (high) stroke(width + 2, STEEL_EDGE); // the side of the car, seen when the map is tilted
    stroke(width + 2, STEEL_EDGE, high, 1);
    stroke(width, STEEL, high);
    stroke(width / 3, color(route).bg, high); // the line's colour along the roof, so the line can be read
    const [front, back] = spans[0];
    const len = Math.hypot(back.x - front.x, back.y - front.y) || 1;
    const nose = between(front, back, Math.min(0.5, Math.max(3, width * 0.4) / len));
    g.strokeStyle = MODELS[consist.model].dark ? BLACK_END : STEEL_EDGE; g.lineWidth = width;
    g.beginPath(); g.moveTo(front.x, front.y - high); g.lineTo(nose.x, nose.y - high); g.stroke();
    return true;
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
    S.drawN++;
    const everyone = S.all; S.all = false; // right after the camera stops, look at every train once so none shows up late
    const [w, h] = size();
    g.clearRect(0, 0, w, h);
    const now = serverNow();
    const small = zoom < 11.5;
    const close = zoom >= CARS_ZOOM;
    const r = small ? 4 : zoom < 13 || close ? 8 : 10;
    const carW = close ? Math.min(16, 9 + (zoom - CARS_ZOOM) * 3) : 0;
    const margin = close ? 150 * pxPerM(zoom) : 0; // half the longest train
    const lift = S.three ? Math.min(28, 6 + map.getPitch() / 3) : 0;
    const { ink, accent } = colors();
    const mapBearing = map.getBearing();
    S.pts = [];
    g.font = `700 ${r + 2}px Overpass, system-ui, sans-serif`;
    let selPt = null;
    const paint = (train, alpha, step = dt) => {
      const p = pointAt(train.plan, train.s), route = train.info[1];
      turn(train, p.bearing, step);
      let q = map.project([p.lon, p.lat]);
      train.off = Math.max(-20 - margin - q.x, -40 - margin - q.y, q.x - w - 20 - margin, q.y - h - 20 - margin);
      if (train.off > 0) return null;
      g.globalAlpha = alpha;
      const asCars = close && cars(train, route, carW, lift);
      if (asCars) q = aside(q, p.bearing, carW / 2 + 1);
      const x = q.x, y = q.y - (asCars ? Math.min(6, lift / 3) : lift);
      if (x < -20 || y < -40 || x > w + 20 || y > h + 20) return null; // only the cars are on screen
      if (lift && !asCars) { g.strokeStyle = ink; g.lineWidth = 2; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(x, y); g.stroke(); g.fillStyle = ink; g.beginPath(); g.arc(q.x, q.y, 2, 0, 6.3); g.fill(); }
      // Heading: a small wedge ahead of the bullet, in the train's direction of travel on screen.
      if (!small && !asCars) {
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
      let step = dt;
      if (opts.reduce.matches) { if (force === 'step') Object.assign(train, placeTrain(train.plan, now)); }
      else {
        // A train far off screen is only worked out now and then (motion.js due()); the time it missed is added to the next step.
        train.n ??= [...String(id)].reduce((a, ch) => a + ch.charCodeAt(0), 0);
        if (!everyone && !due(train.off, train.n, S.drawN, S.moving)) { train.missed = (train.missed || 0) + dt; continue; }
        step = dt + (train.missed || 0); train.missed = 0;
        stepTrain(train, now, step);
      }
      const at = paint(train, opts.reduce.matches ? 1 : Math.min(1, (t0 - train.since) / FADE_MS), step);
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
    // Scrolled out of view: nothing to see, so only look at every train four times a second. That keeps each one within a
    // quarter second of where it should be, so none is seen to jump when the map comes back, at a fraction of the cost.
    if (S.onscreen === false) { if (S.idle) return; S.idle = setTimeout(() => { S.idle = 0; if (S.visible && !document.hidden && S.onscreen === false) { S.all = true; draw(true); loop(); } }, IDLE_MS); return; }
    // While the camera moves, the trains are drawn right after the map draws (below), so they never trail it by a frame.
    if (!S.moving || performance.now() - S.mapDrew > 50) draw();
    S.raf = requestAnimationFrame(loop);
  }
  function start() {
    if (opts.reduce.matches) { draw(true); return; } // step updates: redraw on each answer and on camera moves
    if (!S.raf) S.raf = requestAnimationFrame(loop);
  }

  // Scrolled off the page, the map is not drawn at all; it starts again the moment any of it shows.
  new IntersectionObserver(([e]) => { S.onscreen = e.isIntersecting; if (S.onscreen && S.visible && !document.hidden) { clearTimeout(S.idle); S.idle = 0; S.all = true; start(); } }).observe(stage);
  map.on('movestart', () => { S.moving = true; });
  map.on('moveend', () => { S.moving = false; S.all = true; });
  map.on('render', () => { if (S.moving || opts.reduce.matches) { S.mapDrew = performance.now(); draw(true); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(S.raf); S.raf = 0; clearTimeout(S.timer); clearTimeout(S.idle); S.idle = 0; } else if (S.visible) { poll(); start(); } });

  restore();
  const ready = Promise.all([loadJson('/data/segments.json'), loadJson('/data/routes.json')]).then(([seg, routes]) => {
    S.seg = segmentIndex(seg);
    for (const r of routes.routes) if (r.sys === 'subway') S.routes.set(r.id, r);
    takePlans(); status(); draw('step');
  }).catch(() => opts.onStatus('Live trains could not start. Reopen the map to try again.', 'offline'));

  return {
    show() { S.visible = true; ready.then(() => { poll(); start(); }); status(); },
    hide() { S.visible = false; clearTimeout(S.timer); clearTimeout(S.idle); S.idle = 0; cancelAnimationFrame(S.raf); S.raf = 0; },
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
