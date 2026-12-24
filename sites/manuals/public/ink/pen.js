// The pen behind the ink drawings. A drawing is a list of strokes made by one hand: each has its own pressure,
// lands, runs and lifts, swells on the side away from the light and breaks where the light falls. Nothing here
// distorts a finished shape. Coordinates are drawing units; the result is one SVG path of filled ink.

const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
// Progress of t through the span a..b, eased.
export const span = (t, a, b) => ease((t - a) / (b - a));

function hash(n) {
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d);
  n = Math.imul(n ^ (n >>> 12), 0x297a2d39);
  return ((n ^ (n >>> 15)) >>> 0) / 4294967296;
}
// Smooth noise from -1 to 1 along a line.
function drift(seed, x) {
  const i = Math.floor(x), f = ease(x - i);
  return mix(hash(seed * 7919 + i), hash(seed * 7919 + i + 1), f) * 2 - 1;
}

// ---- Shapes: every helper returns a list of [x, y] points ----

export const line = (a, b) => [a, b];

// A smooth run through the points given.
export function curve(...p) {
  const out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    for (let k = 0; k < 12; k++) {
      const t = k / 12, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
    }
  }
  out.push(p.at(-1));
  return out;
}

// Straight runs with the corners turned, not mitred. Works on 2D or 3D points.
export function bend(points, r, closed = false) {
  const n = points.length, out = [];
  const toward = (a, b, d) => { const l = Math.hypot(...a.map((v, i) => b[i] - v)) || 1; const t = Math.min(0.5, d / l); return a.map((v, i) => mix(v, b[i], t)); };
  for (let i = 0; i < n; i++) {
    if (!closed && (i === 0 || i === n - 1)) { out.push(points[i]); continue; }
    const p = points[i], a = toward(p, points[(i + n - 1) % n], r), b = toward(p, points[(i + 1) % n], r);
    for (let k = 0; k <= 6; k++) { const t = k / 6; out.push(p.map((v, j) => mix(mix(a[j], v, t), mix(v, b[j], t), t))); }
  }
  if (closed) out.push(out[0]);
  return out;
}

// An arc in the plane of u and v, in 2D or 3D. Angles are in turns.
export function arc(c, u, v, r, from = 0, to = 1, n = 60) {
  const m = Math.max(4, Math.ceil(n * Math.abs(to - from)));
  return Array.from({ length: m + 1 }, (_, i) => { const a = mix(from, to, i / m) * TAU; return c.map((k, j) => k + r * (Math.cos(a) * u[j] + Math.sin(a) * v[j])); });
}

export function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && cross(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  const h = [...half(p), ...half(p.reverse())];
  return [...h, h[0]];
}

// Where the artist stands. Turns 3D points (x right, y up, z toward the viewer) into the drawing's units.
export function eye({ yaw = 0, pitch = 0, far = 9, scale = 100, at = [200, 150] }) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const see = ([x, y, z]) => {
    const x1 = x * cy + z * sy, z1 = z * cy - x * sy;
    const y2 = y * cp - z1 * sp, z2 = z1 * cp + y * sp;
    const k = scale * far / (far - z2);
    return [at[0] + x1 * k, at[1] - y2 * k];
  };
  see.all = (list) => list.map(see);
  return see;
}

export const turn = (points, [cx, cy], angle, [dx, dy] = [0, 0]) => {
  const c = Math.cos(angle), s = Math.sin(angle);
  return points.map(([x, y]) => [cx + dx + (x - cx) * c - (y - cy) * s, cy + dy + (x - cx) * s + (y - cy) * c]);
};

// ---- The pen ----

const STEP = 3;
const LIGHT = [-0.55, -0.83];

function even(points) {
  const out = [points[0]];
  let left = STEP;
  for (let i = 1; i < points.length; i++) {
    let a = points[i - 1];
    const b = points[i];
    let l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (l >= left && l > 0) { const t = left / l; a = [mix(a[0], b[0], t), mix(a[1], b[1], t)]; out.push(a); l -= left; left = STEP; }
    left -= l;
  }
  const end = points.at(-1), last = out.at(-1);
  if (Math.hypot(end[0] - last[0], end[1] - last[1]) > 0.8) out.push(end);
  return out;
}

function inside([x, y], poly) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}
function nearEdge([x, y], poly, d) {
  for (let i = 1; i < poly.length; i++) {
    const [ax, ay] = poly[i - 1], bx = poly[i][0] - ax, by = poly[i][1] - ay;
    const t = clamp(((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1));
    if ((ax + t * bx - x) ** 2 + (ay + t * by - y) ** 2 < d * d) return true;
  }
  return false;
}

const f1 = (n) => { const s = n.toFixed(1); return s.endsWith('.0') ? s.slice(0, -2) : s; };

// seed: the drawing. take: which time it is being drawn; a moving drawing is inked afresh for every frame, so each
// frame differs a little, and a still one is a single take.
export class Pen {
  constructor({ seed = 1, take = 0, weight = 3.2, loose = 1 } = {}) {
    Object.assign(this, { seed, take, weight, loose, n: 0, covers: [], d: [] });
  }

  // Things in front are drawn first, then cover what is behind them. Lines stop just short of the edge.
  // hole: an opening in the cover that still shows what is behind.
  cover(poly, gap = 2.4, hole = null) {
    const xs = poly.map((q) => q[0]), ys = poly.map((q) => q[1]);
    this.covers.push({ poly, gap, hole, box: [Math.min(...xs) - gap, Math.min(...ys) - gap, Math.max(...xs) + gap, Math.max(...ys) + gap] });
    return this;
  }

  hidden(q) {
    return this.covers.some(({ poly, gap, hole, box }) => q[0] > box[0] && q[0] < box[2] && q[1] > box[1] && q[1] < box[3] && (inside(q, poly) || (gap && nearEdge(q, poly, gap))) && !(hole && inside(q, hole) && !nearEdge(q, hole, gap)));
  }

  // w: weight against the pen's own. p: pressure along the stroke. land, lift: how long the nib takes to press and leave.
  // round: a contour, heavier away from the light and broken where the light is strongest (0 = even, 1 = strong).
  // over: how far a line runs past its end. within: draw only inside this shape.
  draw(points, { w = 1, p = null, land = 5, lift = 14, round = 0, over = 0, sway = 1, open = 0.2, within = null } = {}) {
    const id = ++this.n, s1 = this.seed * 131 + id * 17, s2 = s1 + 5003 * (this.take + 1);
    let pts = even(points);
    if (over && pts.length > 1) {
      const push = (a, b, d) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return [a[0] + ((a[0] - b[0]) / l) * d, a[1] + ((a[1] - b[1]) / l) * d]; };
      pts = even([push(pts[0], pts[1], over * hash(s1)), ...pts, push(pts.at(-1), pts.at(-2), over * (0.4 + 0.6 * hash(s1 + 1)))]);
    }
    const n = pts.length;
    if (n < 2) return this;
    const long = n * STEP, reach = this.loose * sway * Math.min(1.5, 0.25 + long / 190);
    const area = round ? Math.sign(pts.reduce((a, q, i) => { const r = pts[(i + 1) % n]; return a + q[0] * r[1] - r[0] * q[1]; }, 0)) || 1 : 1;
    const nodes = pts.map((q, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, s = i * STEP;
      const off = reach * (1.25 * drift(s1, s / 118) + 0.45 * drift(s2, s / 96) + 0.13 * drift(s2 + 9, s / 17));
      let k = 1;
      if (p) { const x = (i / (n - 1)) * (p.length - 1), j = Math.min(p.length - 2, Math.floor(x)); k = mix(p[j], p[j + 1], ease(x - j)); }
      if (round) { const lit = -area * (nx * LIGHT[0] + ny * LIGHT[1]); k *= lit > 1 - open ? 0 : 1 - round * lit * 0.85; }
      k *= 1 + 0.24 * drift(s1 + 3, s / 43) + 0.05 * drift(s2 + 4, s / 7);
      return { x: q[0] + nx * off, y: q[1] + ny * off, nx, ny, k, hid: this.hidden(q) || (within && (!inside(q, within) || nearEdge(q, within, 2))) };
    });
    // Each visible stretch is one touch of the nib.
    let run = [];
    const flush = () => { if (run.length > (n < 7 ? 1 : 4)) this.#ink(run, w, land, lift); run = []; };
    for (const q of nodes) { if (q.hid || q.k <= 0) flush(); else run.push(q); }
    flush();
    return this;
  }

  #ink(run, w, land, lift) {
    const n = run.length, left = [], right = [];
    const a = Math.min(land, (n * STEP) / 3), b = Math.min(lift, (n * STEP) / 2.2);
    run.forEach((q, i) => {
      const s = i * STEP, e = (n - 1 - i) * STEP;
      const h = Math.max(0.28, 0.5 * w * this.weight * q.k * mix(0.42, 1, Math.sqrt(clamp(s / a))) * mix(0.16, 1, Math.sqrt(clamp(e / b))));
      left.push([q.x + q.nx * h, q.y + q.ny * h]);
      right.push([q.x - q.nx * h, q.y - q.ny * h]);
    });
    this.#blot([...left, ...right.reverse()]);
  }

  // A closed, rounded patch of ink through the middle of each side of the ring.
  #blot(ring) {
    const m = ring.length;
    const mid = (i) => { const u = ring[i % m], v = ring[(i + 1) % m]; return [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]; };
    // Relative coordinates keep the path short; each step is measured from the rounded pen position so errors do not add up.
    let [px, py] = mid(0).map((v) => Math.round(v * 10) / 10);
    let d = `M${f1(px)} ${f1(py)}q`;
    for (let i = 1; i <= m; i++) {
      const c = ring[i % m], e = mid(i), v = [c[0] - px, c[1] - py, e[0] - px, e[1] - py].map((k) => Math.round(k * 10) / 10);
      d += v.map((k, j) => (j && k >= 0 ? ' ' : j ? '' : i > 1 && k >= 0 ? ' ' : '') + f1(k)).join('');
      px = Math.round((px + v[2]) * 10) / 10; py = Math.round((py + v[3]) * 10) / 10;
    }
    this.d.push(`${d}z`);
  }

  // One press of the nib.
  dot([x, y], r) {
    const id = ++this.n, s = this.seed * 131 + id * 17 + 5003 * (this.take + 1);
    this.#blot(Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU, k = r * (1.02 + 0.13 * drift(s, i * 0.9)); return [x + Math.cos(a) * k, y + Math.sin(a) * k * 0.94]; }));
    return this;
  }

  get path() { return this.d.join(''); }
}
