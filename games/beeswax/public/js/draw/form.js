// Solid shapes made in code: turned on a lathe, rolled into balls and tubes, or cut from a flat outline and raised.
// Each point carries where it is, which way it faces, its colour and how glossy it is (above 0.9 it reads as metal).
export const hex = (s) => [1, 3, 5].map((i) => (parseInt(s.slice(i, i + 2), 16) / 255) ** 2.2);
export const FLOATS = 10;

// ---- 4x4 matrices, column by column
export const mat = {
  one: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  mul(a, b, o = new Float32Array(16)) { for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3]; return o; },
  move: (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]),
  size: (x, y = x, z = x) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]),
  turnX(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); },
  turnY(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); },
  turnZ(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); },
  chain: (...m) => m.reduce((a, b) => mat.mul(a, b)),
};

export class Form {
  constructor() { this.v = []; this.i = []; }
  get count() { return this.v.length / FLOATS; }
  point(p, n, c, g) { this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], g); return this.v.length / FLOATS - 1; }
  tri(a, b, c) { this.i.push(a, b, c); }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  // takes another form in, moved by m
  add(f, m = null) {
    const at = this.count, u = [0, 0, 0], q = [0, 0, 0];
    for (let k = 0; k < f.v.length; k += FLOATS) {
      const [x, y, z, a, b, c, r, g, bl, gl] = f.v.slice(k, k + FLOATS);
      if (!m) { this.v.push(x, y, z, a, b, c, r, g, bl, gl); continue; }
      for (let r2 = 0; r2 < 3; r2++) { u[r2] = m[r2] * x + m[r2 + 4] * y + m[r2 + 8] * z + m[r2 + 12]; q[r2] = m[r2] * a + m[r2 + 4] * b + m[r2 + 8] * c; }
      const l = Math.hypot(...q) || 1; this.v.push(u[0], u[1], u[2], q[0] / l, q[1] / l, q[2] / l, r, g, bl, gl);
    }
    for (const n of f.i) this.i.push(n + at);
    return this;
  }
  at(x, y, z) { return new Form().add(this, mat.move(x, y, z)); }
  turned(ax, ay, az) { return new Form().add(this, mat.chain(mat.turnY(ay), mat.turnX(ax), mat.turnZ(az))); }
  sized(x, y, z) {
    const f = new Form(); f.i = this.i.slice();
    for (let k = 0; k < this.v.length; k += FLOATS) { const q = this.v.slice(k, k + FLOATS), n = [q[3] / x, q[4] / y, q[5] / z], l = Math.hypot(...n) || 1; f.v.push(q[0] * x, q[1] * y, q[2] * z, n[0] / l, n[1] / l, n[2] / l, q[6], q[7], q[8], q[9]); }
    return f;
  }
}

// line: [radius, height] from the bottom up. A repeated point makes a hard edge. wave(angle, k) scales the radius.
export function lathe(line, c, g = 0.3, sides = 24, wave = null) {
  const f = new Form(), n = line.length, per = sides + 1;
  const col = typeof c === 'function' ? c : () => c;
  for (let k = 0; k < n; k++) {
    const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];
    const lo = same(line[k], line[k - 1]) ? line[k] : line[Math.max(0, k - 1)], hi = same(line[k], line[k + 1]) ? line[k] : line[Math.min(n - 1, k + 1)];
    const dr = hi[0] - lo[0], dy = hi[1] - lo[1], l = Math.hypot(dr, dy) || 1;
    for (let s = 0; s < per; s++) { const a = s / sides * Math.PI * 2, x = Math.cos(a), z = Math.sin(a), w = wave ? wave(a, k / (n - 1)) : 1; f.point([x * line[k][0] * w, line[k][1], z * line[k][0] * w], [x * dy / l, -dr / l, z * dy / l], col(k / (n - 1), a), g); }
  }
  for (let k = 0; k + 1 < n; k++) for (let s = 0; s < sides; s++) { const a = k * per + s; f.quad(a, a + per, a + per + 1, a + 1); }
  return f;
}
export function ball(r, c, g = 0.3, sides = 18, rows = 12) {
  const line = []; for (let k = 0; k <= rows; k++) { const a = -Math.PI / 2 + Math.PI * k / rows; line.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const f = lathe(line, c, g, sides); for (let k = 0; k < f.v.length; k += FLOATS) for (let q = 0; q < 3; q++) f.v[k + 3 + q] = f.v[k + q] / r; return f;
}
// a tube through points [x, y, z, radius], with round ends
export function tube(points, c, g = 0.3, sides = 12) {
  const f = new Form(), per = sides + 1, rings = [], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((q) => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const along = points.map((p, k) => unit(sub(points[Math.min(points.length - 1, k + 1)], points[Math.max(0, k - 1)])));
  const cap = (p, d, s) => [0.95, 0.75, 0.4].map((q) => ({ p: p.slice(0, 3).map((v, i) => v + d[i] * s * p[3] * q), r: p[3] * Math.sqrt(1 - q * q), d, s: s * q }));
  rings.push(...cap(points[0], along[0], -1));
  points.forEach((p, k) => rings.push({ p: p.slice(0, 3), r: p[3], d: along[k], s: 0 }));
  rings.push(...cap(points.at(-1), along.at(-1), 1).reverse());
  let side = Math.abs(along[0][1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  for (const q of rings) {
    const a = unit(cross(side, q.d)), b = cross(q.d, a); side = b;
    for (let s = 0; s < per; s++) { const t = s / sides * Math.PI * 2, x = Math.cos(t), y = Math.sin(t), n = [0, 1, 2].map((i) => a[i] * x + b[i] * y); const w = Math.sqrt(1 - q.s * q.s); f.point(n.map((v, i) => q.p[i] + v * q.r), n.map((v, i) => v * w + q.d[i] * q.s), c, g); }
  }
  for (let k = 0; k + 1 < rings.length; k++) for (let s = 0; s < sides; s++) { const a = k * per + s; f.quad(a, a + 1, a + per + 1, a + per); }
  return f;
}
// a box with softened edges, standing on y = 0
export function box(w, h, d, c, g = 0.3, e = 0.03) {
  return raise([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], [[0, 0], [0, h - e], [e, h]], c, g, Math.min(w, d) * 0.12);
}

// Rounds the corners of an outline. The outline runs clockwise seen from above (x right, z down).
export function rounded(pts, r, cuts = 4) {
  const out = [], n = pts.length;
  pts.forEach((p, k) => {
    const a = pts[(k + n - 1) % n], b = pts[(k + 1) % n], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), q = Math.min(r, la * 0.45, lb * 0.45);
    const s = [p[0] + (a[0] - p[0]) / la * q, p[1] + (a[1] - p[1]) / la * q], e = [p[0] + (b[0] - p[0]) / lb * q, p[1] + (b[1] - p[1]) / lb * q];
    for (let i = 0; i <= cuts; i++) { const t = i / cuts; out.push([(1 - t) ** 2 * s[0] + 2 * t * (1 - t) * p[0] + t * t * e[0], (1 - t) ** 2 * s[1] + 2 * t * (1 - t) * p[1] + t * t * e[1]]); }
  });
  return out;
}
const outward = (pts) => pts.map((p, k) => { const n = pts.length; let a = pts[(k + n - 1) % n], b = pts[(k + 1) % n]; const x = b[1] - a[1], z = -(b[0] - a[0]), l = Math.hypot(x, z) || 1; return [x / l, z / l]; });
// Raises an outline: steps are [inset, height] from the ground up, colours per step or one for all. Closed on top.
export function raise(outline, steps, c, g = 0.3, r = 0, top = null) {
  const f = new Form(), pts = r ? rounded(outline, r) : outline, edge = skirt(f, pts, steps, c, g);
  lid(f, edge, steps.at(-1)[1], top || pick(c, steps.length), Array.isArray(g) ? g.at(-1) : g);
  return f;
}
const pick = (c, k) => (Array.isArray(c) && Array.isArray(c[0]) ? c[Math.min(k, c.length - 1)] : c);
// Just the sides. Gives back the edge at the top.
export function skirt(f, pts, steps, c, g = 0.3) {
  const out = outward(pts), n = pts.length, ring = (k) => pts.map((p, i) => [p[0] - out[i][0] * steps[k][0], steps[k][1], p[1] - out[i][1] * steps[k][0]]);
  for (let k = 0; k + 1 < steps.length; k++) {
    const a = ring(k), b = ring(k + 1), up = steps[k + 1][0] - steps[k][0], dy = steps[k + 1][1] - steps[k][1], l = Math.hypot(up, dy) || 1, at = f.count, col = Array.isArray(c[0]) ? c[Math.min(k, c.length - 1)] : c, gl = Array.isArray(g) ? g[Math.min(k, g.length - 1)] : g;
    for (let i = 0; i < n; i++) { const m = [out[i][0] * dy / l, up / l, out[i][1] * dy / l]; f.point(a[i], m, col, gl); f.point(b[i], m, col, gl); }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.quad(at + i * 2, at + i * 2 + 1, at + j * 2 + 1, at + j * 2); }
  }
  return ring(steps.length - 1).map((p) => [p[0], p[2]]);
}
export function lid(f, pts, y, c, g = 0.3) { const at = f.count; for (const p of pts) f.point([p[0], y, p[1]], [0, 1, 0], c, g); for (const t of clip(pts)) f.tri(at + t[0], at + t[1], at + t[2]); }
// Cuts a flat outline into triangles, one ear at a time.
export function clip(pts) {
  const left = pts.map((_, i) => i), out = [], area = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let sum = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; sum += p[0] * q[1] - q[0] * p[1]; }); const way = Math.sign(sum) || 1;
  let guard = pts.length * pts.length;
  while (left.length > 3 && guard-- > 0) {
    let cut = false;
    for (let k = 0; k < left.length; k++) {
      const n = left.length, ia = left[(k + n - 1) % n], ib = left[k], ic = left[(k + 1) % n], a = pts[ia], b = pts[ib], c = pts[ic];
      if (area(a, b, c) * way <= 1e-9) { if (Math.abs(area(a, b, c)) <= 1e-9) { left.splice(k, 1); cut = true; break; } continue; }
      if (left.some((i) => i !== ia && i !== ib && i !== ic && pts[i] !== a && !same(pts[i], a) && !same(pts[i], b) && !same(pts[i], c) && area(a, b, pts[i]) * way >= 0 && area(b, c, pts[i]) * way >= 0 && area(c, a, pts[i]) * way >= 0)) continue;
      out.push([ia, ib, ic]); left.splice(k, 1); cut = true; break;
    }
    if (!cut) break;
  }
  if (left.length === 3) out.push(left);
  return out;
}
const same = (a, b) => Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;

// The outlines of every group of joined cells: the outside clockwise, holes the other way. solid(x, y) says what is in.
export function outlines(w, h, solid) {
  const next = new Map(), key = (x, y) => y * (w + 2) + x, add = (x0, y0, x1, y1) => { const k = key(x0, y0); if (!next.has(k)) next.set(k, []); next.get(k).push([x1, y1, x1 - x0, y1 - y0]); };
  const s = (x, y) => x >= 0 && y >= 0 && x < w && y < h && solid(x, y);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!s(x, y)) continue;
    if (!s(x, y - 1)) add(x, y, x + 1, y); if (!s(x + 1, y)) add(x + 1, y, x + 1, y + 1);
    if (!s(x, y + 1)) add(x + 1, y + 1, x, y + 1); if (!s(x - 1, y)) add(x, y + 1, x, y);
  }
  const loops = [];
  for (const [k0, list] of next) while (list.length) {
    let [x, y, dx, dy] = list.pop(); const x0 = k0 % (w + 2), y0 = Math.floor(k0 / (w + 2)), pts = [[x0, y0, dx, dy]];
    while (key(x, y) !== k0) {
      const ways = next.get(key(x, y)); let n = 0;
      // where two blocks touch at a corner, keep to the same block
      if (ways.length > 1) n = Math.max(0, ways.findIndex((q) => dx * q[3] - dy * q[2] > 0));
      const q = ways.splice(n, 1)[0]; if (q[2] !== dx || q[3] !== dy) pts.push([x, y, q[2], q[3]]);
      [x, y, dx, dy] = q;
    }
    if (pts[0][2] === dx && pts[0][3] === dy) pts.shift();
    loops.push(pts.map((p) => [p[0], p[1]]));
  }
  return loops.map((pts) => { let a = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; }); return { pts, hole: a < 0 }; });
}
// Joins a hole to the outline round it with a cut, so both can be filled as one shape.
export function bridge(outer, hole) {
  let best = 1e9, a = 0, b = 0;
  outer.forEach((p, i) => hole.forEach((q, j) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < best) { best = d; a = i; b = j; } }));
  return [...outer.slice(0, a + 1), ...hole.slice(b), ...hole.slice(0, b + 1), ...outer.slice(a)];
}
