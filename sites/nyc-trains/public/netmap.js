// Pure geometry for the network map: projection, view maths, hit-testing and label placement. No DOM, so it is unit tested.
// World units are metres east (x) and north (y) of a point in midtown; a view is { cx, cy, scale } with scale in pixels per metre.
const M_PER_DEG = 111320;
export const ORIGIN = { lat: 40.73, lon: -73.99 };
export const LIMITS = { min: 0.0006, max: 1.2 }; // whole Long Island down to a single block

export function project(lat, lon, o = ORIGIN) {
  return { x: (lon - o.lon) * Math.cos((o.lat * Math.PI) / 180) * M_PER_DEG, y: (lat - o.lat) * M_PER_DEG };
}
export function unproject(x, y, o = ORIGIN) {
  return { lat: o.lat + y / M_PER_DEG, lon: o.lon + x / (Math.cos((o.lat * Math.PI) / 180) * M_PER_DEG) };
}

export const toScreen = (v, w, h, x, y) => ({ sx: w / 2 + (x - v.cx) * v.scale, sy: h / 2 - (y - v.cy) * v.scale });
export const toWorld = (v, w, h, sx, sy) => ({ x: v.cx + (sx - w / 2) / v.scale, y: v.cy - (sy - h / 2) / v.scale });

export function boundsOf(pts) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of pts) { if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.y < y0) y0 = p.y; if (p.y > y1) y1 = p.y; }
  return { x0, x1, y0, y1 };
}

export const clampScale = (s, lim = LIMITS) => Math.min(lim.max, Math.max(lim.min, s));

/** A view that shows the whole box with a margin. */
export function fitView(b, w, h, pad = 24, lim = LIMITS) {
  const scale = clampScale(Math.min((w - 2 * pad) / Math.max(b.x1 - b.x0, 1), (h - 2 * pad) / Math.max(b.y1 - b.y0, 1)), lim);
  return { cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2, scale };
}

/** Zoom by a factor, keeping the world point under the screen point (sx, sy) where it is. */
export function zoomAt(v, factor, sx, sy, w, h, lim = LIMITS) {
  const scale = clampScale(v.scale * factor, lim);
  const p = toWorld(v, w, h, sx, sy);
  return { scale, cx: p.x - (sx - w / 2) / scale, cy: p.y + (sy - h / 2) / scale };
}

/** Drag the map by (dx, dy) screen pixels, and keep its middle inside the box (padded), so it cannot be lost. */
export function panBy(v, dx, dy, bounds = null) {
  const out = { ...v, cx: v.cx - dx / v.scale, cy: v.cy + dy / v.scale };
  if (bounds) {
    out.cx = Math.min(bounds.x1, Math.max(bounds.x0, out.cx));
    out.cy = Math.min(bounds.y1, Math.max(bounds.y0, out.cy));
  }
  return out;
}

/** The point whose screen position is closest to (sx, sy) and within r pixels, or -1. pts: [{ x, y }]. */
export function hitTest(pts, v, w, h, sx, sy, r = 24) {
  let best = -1, bd = r * r;
  for (let i = 0; i < pts.length; i++) {
    const { sx: px, sy: py } = toScreen(v, w, h, pts[i].x, pts[i].y);
    const d = (px - sx) ** 2 + (py - sy) ** 2;
    if (d <= bd) { bd = d; best = i; }
  }
  return best;
}

/** How important a station is, for labels: saved and selected first, then interchanges, then the rest. */
export function priority(s, { saved = false, selected = false } = {}) {
  if (selected) return 3000;
  if (saved) return 2000;
  if (s.sys !== 'subway') return 6;
  return Math.max(1, (s.routes || []).length);
}

/** Below this importance a station gets no label at this zoom (scale in px per metre). */
export function minPriority(scale) {
  if (scale < 0.012) return 2000; // zoomed right out: only your saved stops and the selected one are named
  if (scale < 0.03) return 4;
  if (scale < 0.07) return 3;
  if (scale < 0.14) return 2;
  return 0;
}

/** Dot radius in px for a zoom level: small when zoomed out, bigger when you can tell them apart. */
export function dotRadius(scale) {
  const t = Math.log(scale / LIMITS.min) / Math.log(LIMITS.max / LIMITS.min);
  return 2.5 + 5.5 * Math.min(1, Math.max(0, t * 1.3));
}

const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/**
 * Greedy label placement. cands: [{ id, sx, sy, text, prio, r }] (screen px, r = dot radius). measure(text) gives the width.
 * Highest priority first; a label goes right of its dot, else left, and is dropped if it would touch a label already placed
 * or leave the box. Returns [{ id, text, x, y, w, h, side }] with no two overlapping.
 */
export function placeLabels(cands, measure, box, { height = 18, gap = 4 } = {}) {
  const placed = [];
  const order = [...cands].sort((a, b) => b.prio - a.prio || a.text.localeCompare(b.text));
  for (const c of order) {
    const w = measure(c.text);
    for (const side of ['right', 'left']) {
      const x = side === 'right' ? c.sx + c.r + gap : c.sx - c.r - gap - w;
      const rect = { x, y: c.sy - height / 2, w, h: height };
      if (rect.x < 4 || rect.y < 4 || rect.x + w > box.w - 4 || rect.y + height > box.h - 4) continue;
      if (placed.some((p) => overlap(p, rect))) continue;
      placed.push({ id: c.id, text: c.text, ...rect, side });
      break;
    }
  }
  return placed;
}
