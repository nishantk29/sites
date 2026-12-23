// Small mesh builder. Every solid of the machine goes through here as plain triangles: position, normal, material id.
import { ShapeUtils, Vector2 } from 'three';

export const DEG = Math.PI / 180;
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp = (a, b, t) => a + (b - a) * t;
export const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
// the machine's axis is x; theta 0 is straight up, 90 degrees is towards the camera (+z)
export const pol = (x, r, th) => [x, r * Math.cos(th), r * Math.sin(th)];

export class Mesh {
  constructor() { this.n = 0; this.cap = 1 << 16; this.d = new Float32Array(this.cap * 7); }
  v(p, n, m) {
    if (this.n === this.cap) { this.cap *= 2; const d = new Float32Array(this.cap * 7); d.set(this.d); this.d = d; }
    const o = this.n++ * 7, d = this.d;
    d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = n[0]; d[o + 4] = n[1]; d[o + 5] = n[2]; d[o + 6] = m;
  }
  tri(a, b, c, na, nb, nc, m) {
    // keep the winding in step with the shading normal
    const g = cross(sub(b, a), sub(c, a));
    if (dot(g, na) + dot(g, nb) + dot(g, nc) < 0) { this.v(a, na, m); this.v(c, nc, m); this.v(b, nb, m); }
    else { this.v(a, na, m); this.v(b, nb, m); this.v(c, nc, m); }
  }
  quad(a, b, c, d, n, m) { this.tri(a, b, c, n, n, n, m); this.tri(a, c, d, n, n, n, m); }
  data() { return this.d.subarray(0, this.n * 7); }

  // a smooth sheet through a grid of points; closed wraps the columns; out points away from the solid
  grid(P, closed, m, outSign = 1) {
    const R = P.length, C = P[0].length, N = [];
    for (let i = 0; i < R; i++) {
      N.push([]);
      for (let j = 0; j < C; j++) {
        const j0 = closed ? (j + C - 1) % C : Math.max(0, j - 1), j1 = closed ? (j + 1) % C : Math.min(C - 1, j + 1);
        const du = sub(P[i][j1], P[i][j0]), dv = sub(P[Math.min(R - 1, i + 1)][j], P[Math.max(0, i - 1)][j]);
        N[i].push(mul(norm(cross(du, dv)), outSign));
      }
    }
    const last = closed ? C : C - 1;
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < last; j++) {
      const k = (j + 1) % C;
      this.tri(P[i][j], P[i][k], P[i + 1][k], N[i][j], N[i][k], N[i + 1][k], m);
      this.tri(P[i][j], P[i + 1][k], P[i + 1][j], N[i][j], N[i + 1][k], N[i + 1][j], m);
    }
  }

  // Solid of revolution from a closed outline [[x, r], ...]. mats may be one id or one per edge.
  // Between a0 and a1 (radians); the two end faces are filled with capM when the sweep is not a full turn.
  lathe(pts, a0, a1, m, capM, seg = 128, f = pol) {
    const full = a1 - a0 > Math.PI * 2 - 1e-4, n = Math.max(3, Math.round(seg * (a1 - a0) / (Math.PI * 2)));
    let area = 0;
    for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; }
    const s = area > 0 ? 1 : -1, dir = (nx, nr, t) => sub(f(nx, nr, t), f(0, 0, t));
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length], ex = q[0] - p[0], er = q[1] - p[1], l = Math.hypot(ex, er);
      if (l < 1e-6 || (p[1] < 1e-5 && q[1] < 1e-5)) continue;
      const nx = s * er / l, nr = -s * ex / l, mm = Array.isArray(m) ? m[i] : m;
      if (mm < 0) continue;
      for (let k = 0; k < n; k++) {
        const t0 = a0 + (a1 - a0) * k / n, t1 = a0 + (a1 - a0) * (k + 1) / n;
        const A = f(p[0], p[1], t0), B = f(q[0], q[1], t0), D = f(p[0], p[1], t1), E = f(q[0], q[1], t1);
        const n0 = dir(nx, nr, t0), n1 = dir(nx, nr, t1);
        if (q[1] > 1e-5) this.tri(A, B, E, n0, n0, n1, mm);
        if (p[1] > 1e-5) this.tri(A, E, D, n0, n1, n1, mm);
      }
    }
    if (!full && capM >= 0) {
      const faces = ShapeUtils.triangulateShape(pts.map((p) => new Vector2(p[0], p[1])), []);
      for (const [t, sg] of [[a0, -1], [a1, 1]]) {
        const c = f(0, 1, t + 0.01), b = f(0, 1, t - 0.01), nn = mul(norm(sub(c, b)), sg);
        for (const fc of faces) this.tri(f(...pts[fc[0]], t), f(...pts[fc[1]], t), f(...pts[fc[2]], t), nn, nn, nn, capM);
      }
    }
  }

  // box with a small chamfer so edges catch the light; ax is an optional [X, Y, Z] frame
  box(c, h, m, ax, bev = 0.02) {
    const X = ax ? ax[0] : [1, 0, 0], Y = ax ? ax[1] : [0, 1, 0], Z = ax ? ax[2] : [0, 0, 1];
    const b = Math.min(bev, h[0] * 0.45, h[1] * 0.45, h[2] * 0.45);
    const P = (x, y, z) => add(c, add(mul(X, x), add(mul(Y, y), mul(Z, z))));
    const F = [X, Y, Z], H = h;
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
      const u = (a + 1) % 3, w = (a + 2) % 3, q = (su, sw) => { const v = [0, 0, 0]; v[a] = s * H[a]; v[u] = su * (H[u] - b); v[w] = sw * (H[w] - b); return P(...v); };
      this.quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), mul(F[a], s), m);
      for (const s2 of [-1, 1]) { // chamfer towards axis u
        const n = norm(add(mul(F[a], s), mul(F[u], s2)));
        const e = (k, sw) => { const v = [0, 0, 0]; v[a] = s * (H[a] - (k ? b : 0)); v[u] = s2 * (H[u] - (k ? 0 : b)); v[w] = sw * (H[w] - b); return P(...v); };
        this.quad(e(0, -1), e(1, -1), e(1, 1), e(0, 1), n, m);
      }
    }
  }
  // an axis-aligned box from two corners
  bb(x0, x1, y0, y1, z0, z1, m, bev) { this.box([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], m, null, bev); }

  // round tube along a polyline of points
  tube(pts, r, m, seg = 20, caps = true) {
    // anything thicker than a wire gets a round section, whatever the scene asked for
    if (typeof r !== 'number' || r >= 0.05) seg = Math.max(seg, 16);
    const n = pts.length, rings = []; let up = null;
    for (let i = 0; i < n; i++) {
      const t = norm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]));
      if (!up) up = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      const s = norm(cross(t, up)); up = norm(cross(s, t));
      const rr = typeof r === 'function' ? r(i / (n - 1)) : r, ring = [];
      for (let k = 0; k < seg; k++) { const a = k / seg * Math.PI * 2; ring.push(add(pts[i], add(mul(s, Math.cos(a) * rr), mul(up, Math.sin(a) * rr)))); }
      rings.push(ring);
      if (caps && (i === 0 || i === n - 1)) { const nn = mul(t, i ? 1 : -1); for (let k = 0; k < seg; k++) this.tri(pts[i], ring[k], ring[(k + 1) % seg], nn, nn, nn, m); }
    }
    this.grid(rings, true, m, -1);
  }
  cyl(a, b, r, m, seg = 28) { this.tube([a, b], r, m, seg); }

  bolt(p, dir, r, h, m) { this.tube([p, add(p, mul(dir, h))], r, m, 6); }

  // One aerofoil from hub to tip. sec(f) gives {chord, thick, stag, camb}; see scene.js for the sign rules.
  blade(x, r0, r1, th, sec, m, { nr = 6, nc = 14, tip = true } = {}) {
    const rows = [];
    for (let i = 0; i < nr; i++) {
      const f = i / (nr - 1), r = lerp(r0, r1, f), s = sec(f), cd = Math.cos(s.stag), sd = Math.sin(s.stag), loop = [];
      const at = (u, side) => {
        const e = 0.5 - 0.5 * Math.cos(Math.PI * u), yt = 5 * s.thick * (0.2969 * Math.sqrt(e) - 0.126 * e - 0.3516 * e * e + 0.2843 * e ** 3 - 0.1036 * e ** 4);
        const c = 4 * s.camb * e * (1 - e) + side * yt, a = (e - 0.5) * s.chord, o = c * s.chord;
        return pol(x + a * cd - o * sd, r, th + (a * sd + o * cd) / r);
      };
      for (let j = 0; j <= nc; j++) loop.push(at(j / nc, 1));
      for (let j = nc - 1; j > 0; j--) loop.push(at(j / nc, -1));
      rows.push(loop);
    }
    this.grid(rows, true, m, 1);
    if (tip) {
      const L = rows[nr - 1], n = pol(0, 1, th), C = L.length;
      for (let j = 0; j < nc; j++) { const a = L[j], b = L[j + 1], c = L[(C - j - 1) % C], d = L[(C - j) % C]; this.tri(a, b, c, n, n, n, m); this.tri(a, c, d, n, n, n, m); }
    }
  }
}

export function spline(P, per = 8) { // Catmull-Rom through points
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per, a = t * t, b = a * t;
      out.push([0, 1, 2].map((c) => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * a + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * b)));
    }
  }
  out.push(P[P.length - 1]);
  return out;
}
