// Shapes into triangles. Every corner carries its colour at dusk and at night, how much lamplight it takes, how far it
// sways in the wind, and (for windows) how far along the line the power has to reach before it comes on.
const STRIDE = 24;

export function shade(dusk, night = dusk, o = {}) {
  const n = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
  return { d: n(dusk), n: n(night), a: 255, lit: 160, sway: 0, sw: 0, ...o };
}
export const vary = (c, o) => ({ ...c, ...o });
// a little lighter or darker, for the same thing seen in a different place
export const tone = (c, k) => ({ ...c, d: c.d.map((v) => Math.max(0, Math.min(255, v * k))), n: c.n.map((v) => Math.max(0, Math.min(255, v * k))) });

export class Mesh {
  constructor(room = 4096) { this.grow(room); this.count = 0; this.reset(); }
  grow(room) {
    const old = this.buf;
    this.room = room; this.buf = new ArrayBuffer(room * STRIDE);
    this.f = new Float32Array(this.buf); this.b = new Uint8Array(this.buf);
    if (old) this.b.set(new Uint8Array(old));
  }
  clear() { this.count = 0; this.reset(); }
  // where the next shapes go: move, turn, scale (sx < 0 mirrors)
  reset() { this.m = [1, 0, 0, 1, 0, 0]; return this; }
  at(x, y, turn = 0, sx = 1, sy = Math.abs(sx)) { const c = Math.cos(turn), s = Math.sin(turn); this.m = [c * sx, s * sx, -s * sy, c * sy, x, y]; return this; }
  v(x, y, c) {
    if (this.count >= this.room) this.grow(this.room * 2);
    const i = this.count++, f = i * 6, b = i * STRIDE, m = this.m;
    this.f[f] = m[0] * x + m[2] * y + m[4]; this.f[f + 1] = m[1] * x + m[3] * y + m[5];
    const B = this.b;
    B[b + 8] = c.d[0]; B[b + 9] = c.d[1]; B[b + 10] = c.d[2]; B[b + 11] = c.a;
    B[b + 12] = c.n[0]; B[b + 13] = c.n[1]; B[b + 14] = c.n[2]; B[b + 15] = c.lit;
    this.f[f + 4] = c.sway; this.f[f + 5] = c.sw;
  }
  tri(a, b, c, k1, k2 = k1, k3 = k1) { this.v(a[0], a[1], k1); this.v(b[0], b[1], k2); this.v(c[0], c[1], k3); }
  // top and bottom colours may differ, so a wall can fall away into shadow
  quad(a, b, c, d, k1, k2 = k1) { this.tri(a, b, c, k1, k1, k2); this.tri(a, c, d, k1, k2, k2); }
  box(x, y, w, h, k1, k2 = k1) { this.quad([x, y], [x + w, y], [x + w, y + h], [x, y + h], k1, k2); }
  disc(x, y, r, k, n = Math.max(10, Math.min(40, Math.round(r * 1.2))), ry = r, edge = k) {
    let px = x + r, py = y;
    for (let i = 1; i <= n; i++) { const a = i / n * 6.28318, qx = x + Math.cos(a) * r, qy = y + Math.sin(a) * ry; this.v(x, y, k); this.v(px, py, edge); this.v(qx, qy, edge); px = qx; py = qy; }
  }
  fill(pts, k) { for (const [a, b, c] of ears(pts)) this.tri(pts[a], pts[b], pts[c], k); }
  // colour by height between y0 and y1
  fillDown(pts, k1, k2, y0, y1) {
    const mix = (p) => { const t = Math.max(0, Math.min(1, (p[1] - y0) / (y1 - y0))); return { ...k1, d: k1.d.map((v, i) => v + (k2.d[i] - v) * t), n: k1.n.map((v, i) => v + (k2.n[i] - v) * t), sway: k1.sway + (k2.sway - k1.sway) * t }; };
    for (const [a, b, c] of ears(pts)) this.tri(pts[a], pts[b], pts[c], mix(pts[a]), mix(pts[b]), mix(pts[c]));
  }
  // a line with a width; w may be a number or [start, end], and it can have round ends
  line(pts, w, k, round = false, k2 = k) {
    const n = pts.length; if (n < 2) return;
    const wide = Array.isArray(w) ? w : [w, w];
    let la, lb, lk;
    for (let i = 0; i < n; i++) {
      const p = pts[Math.max(0, i - 1)], q = pts[Math.min(n - 1, i + 1)], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1;
      const t = i / (n - 1), h = (wide[0] + (wide[1] - wide[0]) * t) / 2, nx = -dy / l * h, ny = dx / l * h;
      const a = [pts[i][0] + nx, pts[i][1] + ny], b = [pts[i][0] - nx, pts[i][1] - ny], c = k2 === k || t < 0.5 ? k : k2;
      if (i) { this.tri(la, a, lb, lk, c, lk); this.tri(lb, a, b, lk, c, c); }
      la = a; lb = b; lk = c;
    }
    if (round) { this.disc(pts[0][0], pts[0][1], wide[0] / 2, k, 10); this.disc(pts[n - 1][0], pts[n - 1][1], wide[1] / 2, k2, 10); }
  }
  ring(x, y, r, w, k, n = 20, from = 0, to = 6.28318) { const p = []; for (let i = 0; i <= n; i++) { const a = from + (to - from) * i / n; p.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } this.line(p, w, k); }
  blob(pts, k, n = 5) { this.fill(smooth(pts, n), k); }
}
Mesh.STRIDE = STRIDE;

// a closed soft curve through the points
export function smooth(p, n = 5, open = false) {
  const out = [], N = p.length, g = (i) => (open ? p[Math.max(0, Math.min(N - 1, i))] : p[(i + N) % N]);
  for (let i = 0; i < (open ? N - 1 : N); i++) {
    const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
    for (let j = 0; j < n; j++) {
      const t = j / n, u = t * t, v = u * t;
      out.push([0, 1].map((z) => 0.5 * (2 * b[z] + (c[z] - a[z]) * t + (2 * a[z] - 5 * b[z] + 4 * c[z] - d[z]) * u + (3 * b[z] - a[z] - 3 * c[z] + d[z]) * v)));
    }
  }
  if (open) out.push(p[N - 1]);
  return out;
}

export function ears(p) {
  const n = p.length, out = [];
  if (n < 3) return out;
  let area = 0;
  for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const ids = [...p.keys()]; if (area < 0) ids.reverse();
  const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let i = 0, dry = 0;
  while (ids.length > 3 && dry < ids.length) {
    const m = ids.length, ia = ids[(i + m - 1) % m], ib = ids[i % m], ic = ids[(i + 1) % m], a = p[ia], b = p[ib], c = p[ic];
    let ok = side(a, b, c) > 0;
    if (ok) for (const j of ids) { if (j === ia || j === ib || j === ic) continue; const q = p[j]; if (side(a, b, q) >= 0 && side(b, c, q) >= 0 && side(c, a, q) >= 0) { ok = false; break; } }
    if (ok) { out.push([ia, ib, ic]); ids.splice(i % m, 1); dry = 0; } else { i++; dry++; }
    if (i >= ids.length) i = 0;
  }
  if (ids.length === 3) out.push(ids);
  return out;
}
