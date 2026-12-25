// Drawings: how a phone records one, and how any screen paints one, whole or part of the way through.
// A drawing is a list of strokes, { c, w, p: [x, y, x, y, ...] }, on a 1000 by 1000 sheet (see games/lines.js).
export const INKS = ['#14161F', '#E23D3D', '#2563EB', '#178F52', '#F0A30A', '#8B46D9'];
export const INK_NAMES = ['Black', 'Red', 'Blue', 'Green', 'Yellow', 'Purple'];
export const WIDTHS = [12, 28];
const DOT = 14; // how much "length" a single tap counts for, so a dotted eye takes a moment to appear

// The length of each stroke and of the whole drawing, so playback can run at an even pace however it was drawn.
export function measure(drawing) {
  const lens = [];
  let total = 0;
  for (const st of drawing) {
    let len = 0;
    for (let i = 2; i < st.p.length; i += 2) len += Math.hypot(st.p[i] - st.p[i - 2], st.p[i + 1] - st.p[i - 1]);
    len = Math.max(len, DOT);
    lens.push(len);
    total += len;
  }
  return { lens, total };
}

// Paint the first `upto` units of length (all of it by default) onto a square canvas context `size` pixels wide.
export function paint(ctx, size, drawing, upto = Infinity, m = measure(drawing)) {
  const k = size / 1000;
  ctx.clearRect(0, 0, size, size);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  let left = upto;
  for (let s = 0; s < drawing.length && left > 0; s++) {
    const st = drawing[s], p = st.p;
    ctx.strokeStyle = ctx.fillStyle = INKS[st.c] || INKS[0];
    ctx.lineWidth = Math.max(1.5, WIDTHS[st.w ? 1 : 0] * k);
    if (p.length === 2 || m.lens[s] === DOT) {
      ctx.beginPath(); ctx.arc(p[0] * k, p[1] * k, ctx.lineWidth / 2, 0, Math.PI * 2); ctx.fill();
    }
    let room = left;
    ctx.beginPath();
    ctx.moveTo(p[0] * k, p[1] * k);
    for (let i = 2; i < p.length && room > 0; i += 2) {
      const dx = p[i] - p[i - 2], dy = p[i + 1] - p[i - 1];
      const d = Math.hypot(dx, dy);
      if (d <= room) ctx.lineTo(p[i] * k, p[i + 1] * k);
      else { const f = room / d; ctx.lineTo((p[i - 2] + dx * f) * k, (p[i - 1] + dy * f) * k); }
      room -= d;
    }
    ctx.stroke();
    left -= m.lens[s];
  }
}

// A canvas that stays sharp at its shown size. Returns { el, draw(drawing, fraction) }.
export function sheet(label = 'Drawing') {
  const el = document.createElement('canvas');
  el.className = 'fr-sheet';
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', label);
  let cached = null, m = null;
  const fit = () => {
    const css = el.clientWidth || 300;
    const px = Math.round(css * Math.min(3, window.devicePixelRatio || 1) * (Number(el.dataset.zoom) || 1));
    if (el.width !== px) { el.width = px; el.height = px; }
    return px;
  };
  return {
    el,
    draw(drawing, fraction = 1) {
      if (drawing !== cached) { cached = drawing; m = measure(drawing || []); }
      const px = fit();
      paint(el.getContext('2d'), px, drawing || [], fraction >= 1 ? Infinity : m.total * Math.max(0, fraction), m);
    },
  };
}

// The pad a player draws on. Returns { el, get(), set(drawing), undo(), clear(), setInk(c), setWidth(w), onChange }.
export function pad({ limit = { strokes: 300, points: 3000 }, onChange = () => {} } = {}) {
  const view = sheet('Your drawing');
  const el = view.el;
  el.classList.add('fr-pad');
  el.setAttribute('role', 'application');
  el.setAttribute('aria-label', 'Drawing pad. Draw with a finger.');
  let strokes = [], undone = null, ink = 0, width = 0, live = null, points = 0, frame = 0;
  const redraw = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; view.draw(strokes); }); };
  const at = (e) => {
    const r = el.getBoundingClientRect();
    const c = (v) => Math.max(0, Math.min(1000, Math.round(v)));
    return [c(((e.clientX - r.left) / r.width) * 1000), c(((e.clientY - r.top) / r.height) * 1000)];
  };
  const full = () => strokes.length >= limit.strokes || points >= limit.points - 2;
  el.addEventListener('pointerdown', (e) => {
    if (e.button || full()) return;
    e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch { /* an old browser: the stroke still draws */ }
    live = { c: ink, w: width, p: at(e) };
    strokes = [...strokes, live];
    points += 1; undone = null;
    redraw();
  });
  el.addEventListener('pointermove', (e) => {
    if (!live) return;
    e.preventDefault();
    for (const ev of (e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e])) {
      const [x, y] = at(ev), n = live.p.length;
      if (Math.hypot(x - live.p[n - 2], y - live.p[n - 1]) < 5 || points >= limit.points) continue;
      live.p.push(x, y); points += 1;
    }
    redraw();
  });
  const lift = () => { if (!live) return; live = null; onChange(strokes); };
  el.addEventListener('pointerup', lift);
  el.addEventListener('pointercancel', lift);
  new ResizeObserver(redraw).observe(el);
  const count = () => { points = strokes.reduce((n, s) => n + s.p.length / 2, 0); };
  return {
    el,
    get: () => strokes.map((s) => ({ c: s.c, w: s.w, p: [...s.p] })),
    set(drawing) { strokes = (drawing || []).map((s) => ({ c: s.c, w: s.w, p: [...s.p] })); count(); redraw(); },
    undo() { if (undone) { strokes = undone; undone = null; } else strokes = strokes.slice(0, -1); count(); redraw(); onChange(strokes); },
    clear() { if (!strokes.length) return; undone = strokes; strokes = []; count(); redraw(); onChange(strokes); },
    setInk(c) { ink = c; },
    setWidth(w) { width = w; },
    get empty() { return !strokes.length; },
    get full() { return full(); },
  };
}
