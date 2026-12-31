// A globe to choose a country on: drag sideways to turn it, tap a country to pick it. It is an extra. The list of countries beside it does the same
// for a keyboard, a screen reader or a phone that can't draw it. Shapes: Natural Earth (public domain), simplified, in world.json.
import { PLACES } from './countries.js';

const RAD = Math.PI / 180;
let world = null;
async function shapes() {
  if (world) return world;
  const { t, arcs, land } = await fetch(new URL('world.json', import.meta.url)).then((r) => { if (!r.ok) throw new Error('world.json'); return r.json(); });
  const lines = arcs.map((a) => { const n = a.split(' ').map(Number), out = []; let x = 0, y = 0; for (let i = 0; i < n.length; i += 2) { x += n[i]; y += n[i + 1]; out.push([x * t.scale[0] + t.translate[0], y * t.scale[1] + t.translate[1]]); } return out; });
  const ring = (ids) => ids.flatMap((i, n) => { const a = i < 0 ? lines[~i].slice().reverse() : lines[i]; return n ? a.slice(1) : a; });
  const ball = (r) => { const p = new Float32Array(r.length * 3); r.forEach(([lon, lat], i) => { const c = Math.cos(lat * RAD); p[3 * i] = c * Math.sin(lon * RAD); p[3 * i + 1] = Math.sin(lat * RAD); p[3 * i + 2] = c * Math.cos(lon * RAD); }); return p; };
  world = Object.entries(land).map(([id, polys]) => ({ id, rings: polys.map((p) => ring(p[0])).map((r) => ({ flat: r, ball: ball(r) })) }));
  return world;
}
const inside = (r, x, y) => { let on = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) on = !on; return on; };
const gap = (a, b) => ((b - a + 540) % 360) - 180;
export const sideways = (dx, dy) => Math.abs(dx) > 1.5 * Math.abs(dy); // within about 34 degrees of level
const ease = (v) => (v < 0.5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2);

export async function globe(canvas, { chosen, pick, still = false }) {
  const list = await shapes(), g = canvas.getContext('2d');
  // A country too small to tap as a shape is a dot. How close to go depends on the size of its largest piece.
  const span = {};
  for (const { id, rings } of list) span[id] = Math.max(...rings.map(({ flat }) => { const x = flat.map((p) => p[0]), y = flat.map((p) => p[1]), h = Math.max(...y) - Math.min(...y); return Math.max(h, (Math.max(...x) - Math.min(...x)) * Math.cos(y[0] * RAD)); }));
  const dots = Object.keys(PLACES).filter((c) => !(span[c] > 1.6));
  const close = (c) => Math.min(3.4, Math.max(1, 34 / Math.max(span[c] || 0, 4)));
  const at = chosen && PLACES[chosen] ? { lat: PLACES[chosen][0], lon: PLACES[chosen][1], k: close(chosen) } : { lat: 15, lon: 40, k: 1 };
  let size = 0, R = 0, dpr = 1, raf = 0, ink = {};

  function look() { const s = getComputedStyle(canvas), v = (n) => s.getPropertyValue(n).trim(); ink = { sea: v('--sea'), land: v('--land'), here: v('--here'), line: v('--line'), mark: v('--red') }; }
  function measure() { size = canvas.clientWidth; dpr = Math.min(3, devicePixelRatio || 1); canvas.width = canvas.height = Math.round(size * dpr); R = size / 2 - 5; look(); draw(); }
  function project(b, i, m) { const x = b[i], y = b[i + 1], z = b[i + 2], x1 = x * m.cl - z * m.sl, z1 = x * m.sl + z * m.cl; return [x1, y * m.cp - z1 * m.sp, y * m.sp + z1 * m.cp]; }
  const spin = () => ({ cl: Math.cos(at.lon * RAD), sl: Math.sin(at.lon * RAD), cp: Math.cos(at.lat * RAD), sp: Math.sin(at.lat * RAD) });
  const spot = (c, m) => { const [lat, lon] = PLACES[c], k = Math.cos(lat * RAD); return project([k * Math.sin(lon * RAD), Math.sin(lat * RAD), k * Math.cos(lon * RAD)], 0, m); };
  function draw() {
    if (!size) return;
    const m = spin(), S = R * at.k, mid = size / 2;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, size, size);
    g.save(); g.beginPath(); g.arc(mid, mid, R, 0, 7); g.fillStyle = ink.sea; g.fill(); g.clip();
    g.lineJoin = 'round'; g.strokeStyle = ink.line; g.lineWidth = Math.min(2, 0.8 + at.k * 0.35);
    const paint = ({ rings }, fill) => {
      g.beginPath();
      for (const { ball: b } of rings) {
        let front = false; const pts = [];
        for (let i = 0; i < b.length; i += 3) { let [x, y, z] = project(b, i, m); if (z > 0) front = true; else { const h = Math.hypot(x, y) || 1; x /= h; y /= h; } pts.push(x, y); } // what lies behind is laid along the edge
        if (front) { for (let i = 0; i < pts.length; i += 2) g[i ? 'lineTo' : 'moveTo'](mid + pts[i] * S, mid - pts[i + 1] * S); g.closePath(); }
      }
      g.fillStyle = fill; g.fill(); g.stroke();
    };
    for (const l of list) if (l.id !== chosen) paint(l, ink.land);
    const mine = list.find((l) => l.id === chosen); if (mine) paint(mine, ink.here);
    const dot = (c, r, fill) => { const [x, y, z] = spot(c, m); if (z > 0.05) { g.beginPath(); g.arc(mid + x * S, mid - y * S, r, 0, 7); g.fillStyle = fill; g.fill(); g.stroke(); } };
    for (const c of dots) if (c !== chosen) dot(c, 2 + at.k * 0.6, ink.land);
    if (chosen && !(span[chosen] > 1.6)) dot(chosen, 8, ink.here);
    g.restore();
    g.beginPath(); g.arc(mid, mid, R, 0, 7); g.lineWidth = 6; g.strokeStyle = ink.line; g.stroke();
  }
  function go(to, ms = 900) {
    cancelAnimationFrame(raf); const from = { ...at }, dl = gap(from.lon, to.lon), far = Math.hypot(dl, to.lat - from.lat), t0 = performance.now();
    if (still) { Object.assign(at, to); draw(); return; }
    const dip = Math.min(1, far / 60) * (Math.min(from.k, to.k) - 1) * 0.8; // step back for a long way
    (function step(now) { const v = ease(Math.min(1, Math.max(0, now - t0) / ms)); at.lat = from.lat + (to.lat - from.lat) * v; at.lon = from.lon + dl * v; at.k = from.k + (to.k - from.k) * v - dip * Math.sin(Math.PI * v); draw(); if (v < 1 && canvas.isConnected) raf = requestAnimationFrame(step); })(t0);
  }
  function under(px, py) {
    const m = spin(), S = R * at.k, mid = size / 2, x = (px - mid) / S, y = (mid - py) / S, h = x * x + y * y;
    if (Math.hypot(px - mid, py - mid) > R || h > 1) return null;
    let best = null, near = 15; // a finger is wide: the nearest dot first
    for (const c of dots) { const [a, b, z] = spot(c, m), d = Math.hypot((a - x) * S, (b - y) * S); if (z > 0 && d < near) { near = d; best = c; } }
    if (best) return best;
    const z = Math.sqrt(1 - h), y1 = y * m.cp + z * m.sp, z1 = z * m.cp - y * m.sp, lat = Math.asin(y1) / RAD, lon = Math.atan2(x * m.cl + z1 * m.sl, z1 * m.cl - x * m.sl) / RAD;
    const hit = list.find((l) => PLACES[l.id] && l.rings.some((r) => inside(r.flat, lon, lat))); if (hit) return hit.id;
    near = 26; for (const { id, rings } of list) if (PLACES[id]) for (const { ball: b } of rings) for (let i = 0; i < b.length; i += 3) { const [a, c, d] = project(b, i, m); if (d > 0) { const w = Math.hypot((a - x) * S, (c - y) * S); if (w < near) { near = w; best = id; } } }
    return best;
  }
  // A finger never has to be shared with the page: nothing here can hold a touch, so the browser scrolls whatever the finger does.
  // The globe only looks on (passive), and turns by the sideways part when the finger goes clearly sideways. A mouse drags it freely.
  let down = null, dragged = false;
  const start = (x, y, t, free) => { cancelAnimationFrame(raf); dragged = false; down = { free, turn: free || undefined, x, y, x0: x, y0: y, v: 0, t }; };
  const move = (x, y, t) => {
    if (!down) return; const far = Math.hypot(x - down.x0, y - down.y0); if (!dragged && far < 8) return;
    if (!dragged) { dragged = true; down.turn ??= sideways(x - down.x0, y - down.y0); down.x = x; down.y = y; } if (!down.turn) return;
    const k = 57.3 / (R * at.k), dx = x - down.x, dy = down.free ? y - down.y : 0;
    if (at.k > 1.3) at.k += (1.3 - at.k) * 0.08; // turning it steps back, so that nobody is lost at sea
    at.lon -= dx * k; at.lat = Math.max(-80, Math.min(80, at.lat + dy * k)); down.v = (-dx * k) / Math.max(8, t - down.t); down.x = x; down.y = y; down.t = t; draw();
  };
  const end = (t) => {
    if (!down) return; const was = down; down = null; if (!dragged || !was.turn || still || t - was.t > 80) return;
    let s = Math.max(-0.4, Math.min(0.4, was.v)), last = performance.now();
    raf = requestAnimationFrame(function roll(now) { at.lon += s * (now - last); s *= 0.94 ** ((now - last) / 16); last = now; draw(); if (Math.abs(s) > 0.004 && canvas.isConnected) raf = requestAnimationFrame(roll); });
  };
  const looks = { passive: true }, one = (e) => e.touches.length === 1;
  canvas.addEventListener('touchstart', (e) => { if (one(e)) start(e.touches[0].clientX, e.touches[0].clientY, e.timeStamp, false); else down = null; }, looks);
  canvas.addEventListener('touchmove', (e) => { if (one(e)) move(e.touches[0].clientX, e.touches[0].clientY, e.timeStamp); }, looks);
  canvas.addEventListener('touchend', (e) => end(e.timeStamp), looks);
  canvas.addEventListener('touchcancel', () => { down = null; }, looks);
  canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; start(e.clientX, e.clientY, e.timeStamp, true); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') move(e.clientX, e.clientY, e.timeStamp); });
  canvas.addEventListener('pointerup', (e) => { if (e.pointerType !== 'touch') end(e.timeStamp); });
  canvas.addEventListener('pointercancel', (e) => { if (e.pointerType !== 'touch') down = null; });
  // The browser says what was a tap: not a swipe, and not a touch that only stopped the page.
  canvas.addEventListener('click', (e) => { if (dragged) return; const b = canvas.getBoundingClientRect(), c = under(e.clientX - b.left, e.clientY - b.top); if (c) pick(c); });
  const watch = new ResizeObserver(measure); watch.observe(canvas); measure();
  return { show(c) { chosen = c; const [lat, lon] = PLACES[c]; go({ lat, lon, k: close(c) }); }, look() { look(); draw(); }, under, stop() { cancelAnimationFrame(raf); watch.disconnect(); } };
}
