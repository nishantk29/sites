// Grab, throw and snap: an opt-in drag for a card (Pointer Events). Tap-to-select and the keyboard are untouched:
// a press only becomes a drag after THRESHOLD px of travel, and the click that follows a drag is swallowed.
// The maths is pure and tested (test/drag.test.mjs). Only transform and opacity-free translate are animated.
export const THRESHOLD = 10;
const DECEL = 0.998; // exponential-decay deceleration, as in scrolling
const RESPONSE = 0.32; // spring response in seconds (not a duration); damping ratio is 1, so no overshoot
const HISTORY_MS = 80;

// Where a throw at v px/s would come to rest, relative to the release point.
export const project = (v, d = DECEL) => (v / 1000) * d / (1 - d);

// Progressive resistance past an edge: o px of overshoot in a dim px box.
export const rubberband = (o, dim, c = 0.55) => (o * dim * c) / (dim + c * Math.abs(o));

// A position pulled softly back inside [min, max]: never a hard stop.
export const soften = (pos, min, max, dim) => (pos < min ? min - rubberband(min - pos, dim) : pos > max ? max + rubberband(pos - max, dim) : pos);

// Index of the rect {left, top, right, bottom} that a point is in, else the nearest one within reach px; -1 for none.
export function nearestTarget(pt, rects, reach = 48) {
  let best = -1;
  let bestD = Infinity;
  rects.forEach((r, i) => {
    const d = Math.hypot(Math.max(r.left - pt.x, 0, pt.x - r.right), Math.max(r.top - pt.y, 0, pt.y - r.bottom));
    if (d < bestD) { bestD = d; best = i; }
  });
  return bestD <= reach ? best : -1;
}

// Critically damped spring toward 0 from displacement x0 with velocity v0 (px/s) after t seconds. Starts from the live
// value and velocity, so a grab or a re-target never jumps.
export function spring(x0, v0, t, response = RESPONSE) {
  const w = (2 * Math.PI) / response;
  const k = v0 + w * x0;
  return { x: (x0 + k * t) * Math.exp(-w * t), v: (k - w * (x0 + k * t)) * Math.exp(-w * t) };
}

// Velocity in px/s from a list of {x, y, t} samples (ms), using only the last HISTORY_MS before `now`.
export function velocity(samples, now) {
  const s = samples.filter((p) => now - p.t <= HISTORY_MS);
  if (s.length < 2) return { x: 0, y: 0 };
  const a = s[0];
  const b = s[s.length - 1];
  const dt = (b.t - a.t) / 1000;
  return dt > 0 ? { x: (b.x - a.x) / dt, y: (b.y - a.y) / dt } : { x: 0, y: 0 };
}

// makeDraggable(card, { targets, onDrop, bounds })
//   targets(): Element[]  valid drop zones right now (empty or missing: the card always goes home)
//   onDrop(zone): called once the card has landed; do exactly what a click would do for this card
//   bounds(): rect the card may roam (default: the viewport); beyond it the drag resists
// Returns a function that removes the listeners.
export function makeDraggable(card, { targets = () => [], onDrop, bounds } = {}) {
  const win = card.ownerDocument.defaultView;
  const doc = card.ownerDocument;
  const reduce = () => win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let x = 0, y = 0, vx = 0, vy = 0; // the live on-screen offset from the resting place, and its velocity
  let raf = 0, drag = null, pending = null;
  const draw = () => { card.style.transform = x || y ? `translate3d(${x}px,${y}px,0)` : ''; };
  const rest = () => { cancelAnimationFrame(raf); raf = 0; pending = null; x = y = 0; card.style.transform = card.style.transition = card.style.touchAction = ''; card.classList.remove('ct-card--held', 'ct-card--dragging'); };
  const eat = () => { // the click that ends a drag must not also select the card
    const stop = (e) => { e.stopPropagation(); e.preventDefault(); };
    win.addEventListener('click', stop, true);
    setTimeout(() => win.removeEventListener('click', stop, true), 0);
  };

  // fly to (tx, ty), then run done. Per-axis springs from the live value and the release velocity.
  function fly(tx, ty, done) {
    if (reduce()) { done(); return; }
    const t0 = performance.now(), ox = x - tx, oy = y - ty, ovx = vx, ovy = vy;
    const step = (now) => {
      const t = (now - t0) / 1000;
      const a = spring(ox, ovx, t), b = spring(oy, ovy, t);
      x = tx + a.x; y = ty + b.x; vx = a.v; vy = b.v; draw();
      if (!card.isConnected) return;
      if (t > 0.9 || (Math.abs(a.x) < 0.3 && Math.abs(b.x) < 0.3 && Math.abs(a.v) < 8 && Math.abs(b.v) < 8)) { x = tx; y = ty; draw(); done(); } else raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  function down(e) {
    if ((e.pointerType === 'mouse' && e.button !== 0) || !e.isPrimary || card.disabled) return;
    const midFlight = raf !== 0; // grabbing mid-flight takes over from where the card is right now
    cancelAnimationFrame(raf);
    raf = 0;
    pending = null;
    const r = card.getBoundingClientRect();
    drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, bx: x, by: y, home: { left: r.left - x, top: r.top - y, w: r.width, h: r.height }, on: midFlight, samples: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }] };
    card.setPointerCapture(e.pointerId);
    if (midFlight) begin();
  }
  function begin() {
    drag.on = true;
    card.style.transition = 'none';
    card.style.touchAction = 'none';
    card.classList.add('ct-card--held', 'ct-card--dragging');
  }
  function move(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.on) {
      if (Math.hypot(dx, dy) < THRESHOLD) return;
      begin(); // the threshold travel is absorbed: the card follows from here, keeping the grab offset
      Object.assign(drag, { sx: e.clientX, sy: e.clientY, bx: x, by: y });
      return;
    }
    drag.samples.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
    drag.samples = drag.samples.filter((p) => e.timeStamp - p.t <= HISTORY_MS);
    const b = bounds ? bounds() : { left: 0, top: 0, right: win.innerWidth, bottom: win.innerHeight };
    const h = drag.home;
    // 1:1 with the pointer, keeping the grab offset; resisting only once the card leaves the bounds
    x = soften(h.left + drag.bx + dx, b.left, b.right - h.w, b.right - b.left) - h.left;
    y = soften(h.top + drag.by + dy, b.top, b.bottom - h.h, b.bottom - b.top) - h.top;
    draw();
  }
  function up(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    if (card.hasPointerCapture(e.pointerId)) card.releasePointerCapture(e.pointerId);
    if (!d.on) return; // a tap: leave it to the click
    eat();
    card.classList.remove('ct-card--dragging');
    const v = e.type === 'pointercancel' ? { x: 0, y: 0 } : velocity(d.samples, e.timeStamp);
    vx = v.x; vy = v.y;
    const r = card.getBoundingClientRect();
    const zones = e.type === 'pointercancel' ? [] : targets();
    const end = { x: r.left + r.width / 2 + project(v.x), y: r.top + r.height / 2 + project(v.y) };
    const i = nearestTarget(end, zones.map((z) => z.getBoundingClientRect()));
    const home = () => fly(0, 0, rest);
    if (i < 0) { home(); return; }
    const z = zones[i].getBoundingClientRect();
    pending = zones[i];
    fly(x + (z.left + z.width / 2) - (r.left + r.width / 2), y + (z.top + z.height / 2) - (r.top + r.height / 2), () => {
      const zone = pending; rest();
      if (zone && onDrop) onDrop(zone);
    });
  }
  card.addEventListener('pointerdown', down);
  card.addEventListener('pointermove', move);
  card.addEventListener('pointerup', up);
  card.addEventListener('pointercancel', up);
  card.classList.add('ct-card--grab');
  return () => { rest(); card.classList.remove('ct-card--grab'); card.removeEventListener('pointerdown', down); card.removeEventListener('pointermove', move); card.removeEventListener('pointerup', up); card.removeEventListener('pointercancel', up); };
}
