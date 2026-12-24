// Lays a tiled wall the way a setter does: rows that follow the letters first, straight courses after,
// each later tile cut where it meets one already down. Pure geometry, no drawing: see wall.js.

/** A small seeded random, so a station's wall is laid the same way every time. */
export function seeded(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Squared distance to the nearest marked pixel (Felzenszwalb and Huttenlocher), one row or column at a time.
function edt(marked, w, h) {
  const big = 1e12, f = new Float64Array(w * h), n = Math.max(w, h);
  for (let i = 0; i < f.length; i++) f[i] = marked[i] ? 0 : big;
  const v = new Int32Array(n), z = new Float64Array(n + 1), line = new Float64Array(n);
  const pass = (len, at, step) => {
    for (let q = 0; q < len; q++) line[q] = f[at + q * step];
    let k = 0; v[0] = 0; z[0] = -big; z[1] = big;
    for (let q = 1; q < len; q++) {
      let s;
      do { const r = v[k]; s = (line[q] + q * q - line[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1);
      k++; v[k] = q; z[k] = s; z[k + 1] = big;
    }
    k = 0;
    for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; f[at + q * step] = (q - v[k]) ** 2 + line[v[k]]; }
  };
  for (let x = 0; x < w; x++) pass(h, x, w);
  for (let y = 0; y < h; y++) pass(w, y * w, 1);
  return f;
}

/** Signed distance to the edge of a shape: below zero inside, in pixels. `alpha` is one byte a pixel. */
export function signedDistance(alpha, w, h) {
  const inside = new Uint8Array(w * h), outside = new Uint8Array(w * h);
  let any = false;
  for (let i = 0; i < alpha.length; i++) { inside[i] = alpha[i] > 127 ? 1 : 0; outside[i] = 1 - inside[i]; any ||= inside[i] === 1; }
  const d = new Float32Array(w * h).fill(1e6);
  if (!any) return d;
  const out = edt(inside, w, h), inn = edt(outside, w, h);
  for (let i = 0; i < d.length; i++) d[i] = Math.sqrt(out[i]) - Math.sqrt(inn[i]);
  return d;
}

const square = (x, y, a, s, t = s) => {
  const c = Math.cos(a), n = Math.sin(a), p = s / 2, q = t / 2;
  return [[-p, -q], [p, -q], [p, q], [-p, q]].map(([u, v]) => [x + u * c - v * n, y + u * n + v * c]);
};

/** The part of a convex shape on the near side of a line: keeps points where n·p <= k. */
export function cut(poly, nx, ny, k) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const da = a[0] * nx + a[1] * ny - k, db = b[0] * nx + b[1] * ny - k;
    if (da <= 0) out.push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}

export function area(poly) {
  let s = 0;
  for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; s += a[0] * b[1] - b[0] * a[1]; }
  return s / 2;
}

const span = (poly, nx, ny) => {
  let lo = Infinity, hi = -Infinity;
  for (const p of poly) { const d = p[0] * nx + p[1] * ny; if (d < lo) lo = d; if (d > hi) hi = d; }
  return [lo, hi];
};

// Cuts `poly` where it runs into a tile already laid, along whichever edge loses least.
function fit(poly, laid) {
  let best = Infinity, line = null;
  for (const shape of [laid, poly]) for (let i = 0; i < shape.length; i++) {
    const a = shape[i], b = shape[(i + 1) % shape.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.3) continue;
    const nx = (b[1] - a[1]) / len, ny = -(b[0] - a[0]) / len;
    for (const s of [1, -1]) {
      const [lo] = span(laid, nx * s, ny * s), [, hi] = span(poly, nx * s, ny * s);
      const over = hi - lo;
      if (over <= 0.02) return poly;
      if (over < best) { best = over; line = [nx * s, ny * s, lo]; }
    }
  }
  return line ? cut(poly, ...line) : poly;
}

/**
 * Lays the wall. `d` is the letters' signed distance at `scale` samples a pixel; `size` the tile, in pixels.
 * `courses` are straight bands from top to bottom: { from, to, size, zone }. Letters sit in the bands marked `letters`.
 * `strands` are single rows along a path, laid after the letters: { path: [[x, y], …], size, long, zone }.
 * Returns tiles as { poly, x, y, zone } with zone 'letter', 'halo' or the band's own.
 */
export function layTiles({ w, h, d, scale, size, halo = 2, courses, strands = [], random }) {
  const W = Math.round(w * scale), H = Math.round(h * scale);
  const at = (x, y) => {
    const u = Math.min(W - 1.001, Math.max(0, x * scale)), v = Math.min(H - 1.001, Math.max(0, y * scale));
    const i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * W + i;
    return ((d[o] * (1 - a) + d[o + 1] * a) * (1 - b) + (d[o + W] * (1 - a) + d[o + W + 1] * a) * b) / scale;
  };
  const slope = (x, y, e = 1.1) => {
    const gx = at(x + e, y) - at(x - e, y), gy = at(x, y + e) - at(x, y - e), l = Math.hypot(gx, gy);
    return [gx / (l || 1), gy / (l || 1), l / (2 * e)];
  };

  const tiles = [], cell = Math.max(...courses.map((c) => Math.max(c.size, c.long || 0)), size) * 1.5, grid = new Map();
  const near = (x, y) => {
    const out = [], cx = Math.floor(x / cell), cy = Math.floor(y / cell);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const g = grid.get((cy + j) * 4096 + cx + i); if (g) out.push(...g); }
    return out;
  };
  const lay = (poly, x, y, zone, least) => {
    const whole = area(poly);
    for (const t of near(x, y)) {
      if (Math.hypot(t.x - x, t.y - y) > cell) continue;
      poly = fit(poly, t.poly);
      if (poly.length < 3 || area(poly) < whole * least) return null;
    }
    let cx = 0, cy = 0;
    for (const p of poly) { cx += p[0] / poly.length; cy += p[1] / poly.length; }
    const t = { poly, x: cx, y: cy, zone }, key = Math.floor(cy / cell) * 4096 + Math.floor(cx / cell);
    tiles.push(t);
    if (grid.has(key)) grid.get(key).push(t); else grid.set(key, [t]);
    return t;
  };

  // Walk each contour of the letters and set tiles along it, evenly spaced so a loop closes without a sliver.
  const follow = (level, zone) => {
    const seen = new Uint8Array(W * H), step = 0.6;
    const mark = (x, y) => { const r = Math.ceil(1.6 * scale), u = Math.round(x * scale), v = Math.round(y * scale); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (u + i >= 0 && u + i < W && v + j >= 0 && v + j < H) seen[(v + j) * W + u + i] = 1; };
    for (let v = 1; v < H - 1; v++) for (let u = 1; u < W - 1; u++) {
      const o = v * W + u;
      if (seen[o] || Math.abs(d[o] / scale - level) > 0.6 / scale) continue;
      let x = u / scale, y = v / scale;
      const path = [[x, y]];
      for (let n = 0; n < 20000; n++) {
        const [gx, gy, l] = slope(x, y);
        if (l < 0.25) break; // a ridge: two contours meet here
        x += -gy * step; y += gx * step;
        const e = at(x, y) - level, [hx, hy] = slope(x, y);
        x -= hx * e * 0.8; y -= hy * e * 0.8;
        if (x < 0 || y < 0 || x > w || y > h) break;
        path.push([x, y]);
        if (n > 8 && Math.hypot(x - path[0][0], y - path[0][1]) < step) break;
      }
      for (const p of path) mark(p[0], p[1]);
      if (path.length * step < size * 0.6) continue;
      const count = Math.max(1, Math.round((path.length * step) / size)), every = path.length / count;
      for (let k = 0; k < count; k++) {
        const [px, py] = path[Math.min(path.length - 1, Math.round((k + 0.5) * every))], [gx, gy] = slope(px, py, size * 0.3);
        lay(square(px, py, Math.atan2(gx, -gy) + (random() - 0.5) * 0.07, size * (0.98 + random() * 0.05), size), px, py, zone, 0.3);
      }
    }
  };
  let deep = 0;
  for (let i = 0; i < d.length; i++) if (-d[i] / scale > deep) deep = -d[i] / scale;
  for (let k = 0; (k + 0.5) * size < deep; k++) follow(-(k + 0.5) * size, 'letter');
  for (let k = 0; k < halo; k++) follow((k + 0.5) * size, 'halo');

  // Small cut pieces close what the rows leave open inside the letters.
  patch(tiles, { w, h, at, slope, size, lay, want: (x, y) => at(x, y) < -0.4, zone: 'letter' });

  for (const s of strands) {
    const run = [0];
    for (let i = 1; i < s.path.length; i++) run.push(run[i - 1] + Math.hypot(s.path[i][0] - s.path[i - 1][0], s.path[i][1] - s.path[i - 1][1]));
    const total = run.at(-1), count = Math.max(1, Math.round(total / (s.long || s.size))), each = total / count;
    for (let k = 0, i = 1; k < count; k++) {
      const m = (k + 0.5) * each;
      while (run[i] < m && i < run.length - 1) i++;
      const a = s.path[i - 1], b = s.path[i], f = (m - run[i - 1]) / (run[i] - run[i - 1] || 1), x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
      if (x < -each || y < -each || x > w + each || y > h + each) continue;
      const t = lay(square(x, y, Math.atan2(b[1] - a[1], b[0] - a[0]), each, s.size), x, y, s.zone, 0.3);
      if (t) t.nth = k;
    }
  }

  const reach = halo * size;
  for (const band of courses) {
    const rows = Math.max(1, Math.round((band.to - band.from) / band.size)), t = (band.to - band.from) / rows, long = band.long || t;
    for (let r = 0; r < rows; r++) {
      const y = band.from + (r + 0.5) * t;
      let x = -long * (r % 2 && !band.stack ? 0.5 : 0) - random() * (band.stack ? 0 : 0.2) * long;
      while (x < w + long) {
        const wide = long * (band.even ? 1 : 0.94 + random() * 0.12), cx = x + wide / 2;
        x += wide;
        if (at(cx, y) < reach - t * 0.42) continue;
        lay(square(cx, y + (band.even ? 0 : (random() - 0.5) * t * 0.05), band.even ? 0 : (random() - 0.5) * 0.035, wide, t), cx, y, band.zone, 0.22);
      }
    }
  }
  patch(tiles, { w, h, at, slope, size, lay, want: (x, y) => { const e = at(x, y); return e > 0.4 && y < courses[0].to; }, zone: (x, y) => (at(x, y) < reach ? 'halo' : 'view') });
  return tiles;
}

// Finds open grout wider than a joint and drops a trimmed piece in it.
function patch(tiles, { w, h, slope, size, lay, want, zone }) {
  const s = 2, W = Math.ceil(w * s), H = Math.ceil(h * s), full = new Uint8Array(W * H);
  const fill = (poly) => {
    let y0 = Infinity, y1 = -Infinity;
    for (const p of poly) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let v = Math.max(0, Math.floor(y0 * s)); v <= Math.min(H - 1, y1 * s); v++) {
      const y = (v + 0.5) / s; let a = Infinity, b = -Infinity;
      for (let i = 0; i < poly.length; i++) {
        const p = poly[i], q = poly[(i + 1) % poly.length];
        if ((p[1] <= y) === (q[1] <= y)) continue;
        const x = p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0]); a = Math.min(a, x); b = Math.max(b, x);
      }
      for (let u = Math.max(0, Math.round(a * s)); u < Math.min(W, Math.round(b * s)); u++) full[v * W + u] = 1;
    }
  };
  for (const t of tiles) fill(t.poly);
  for (let v = 0; v < H; v++) for (let u = 0; u < W; u++) if (!full[v * W + u] && !want(u / s, v / s)) full[v * W + u] = 1;
  const gap = edt(full, W, H), spots = [];
  for (let i = 0; i < gap.length; i++) if (gap[i] >= (size * 0.17 * s) ** 2) spots.push(i);
  spots.sort((a, b) => gap[b] - gap[a]);
  for (const i of spots) {
    if (full[i]) continue;
    const x = (i % W) / s, y = ((i / W) | 0) / s, [gx, gy] = slope(x, y, size * 0.3);
    const t = lay(square(x, y, Math.atan2(gx, -gy), size, size), x, y, typeof zone === 'function' ? zone(x, y) : zone, 0.06);
    if (t) fill(t.poly); else full[i] = 1;
  }
}
