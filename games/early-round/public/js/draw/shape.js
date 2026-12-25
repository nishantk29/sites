// Solid shapes made in code. Every corner carries where it is, which way it faces, its colour, what it is made of
// (the numbers in MADE, which gl.js turns into brick, slate, brass and so on) and where it lies on its surface, in metres.
export const MADE = { plain: 0, slate: 1, front: 2, flags: 3, metal: 4, glow: 5, wet: 6, planks: 7, glass: 8, ribs: 9, belt: 10, water: 11, face: 12, brick: 13, leaf: 14, shopfront: 15, shade: 16, tar: 17, ice: 18, setts: 19, panes: 20, earth: 21, stripes: 22 };
export const STRIDE = 28;
export const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
export const mixed = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const tone = (c, k) => c.map((v) => Math.max(0, Math.min(255, v * k)));
export function dice(seed) { let a = 0; for (const c of String(seed)) a = (a * 31 + c.charCodeAt(0)) | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---- 4x4 matrices, column by column
export const mat = {
  mul(a, b, o = new Float32Array(16)) { for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3]; return o; },
  move: (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]),
  size: (x, y = x, z = x) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]),
  turnX(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); },
  turnY(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); },
  turnZ(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); },
  chain: (...m) => m.reduce((a, b) => mat.mul(a, b)),
};

export class Shape {
  constructor(room = 2048) { this.n = 0; this.#grow(room); this.m = null; this.stack = []; }
  #grow(room) { const old = this.b; this.room = room; this.buf = new ArrayBuffer(room * STRIDE); this.f = new Float32Array(this.buf); this.b = new Uint8Array(this.buf); this.s = new Int8Array(this.buf); if (old) this.b.set(old); }
  clear() { this.n = 0; this.m = null; return this; }
  // everything after this is moved by m, until done()
  with(m) { this.stack.push(this.m); this.m = this.m ? mat.mul(this.m, m) : m; return this; }
  done() { this.m = this.stack.pop(); return this; }
  at(x, y, z = 0, yaw = 0) { return this.with(yaw ? mat.mul(mat.move(x, y, z), mat.turnY(yaw)) : mat.move(x, y, z)); }
  v(x, y, z, nx, ny, nz, c, made, u = 0, w = 0, gloss = 40) {
    if (this.n >= this.room) this.#grow(this.room * 2);
    const m = this.m; if (m) { const a = m[0] * x + m[4] * y + m[8] * z + m[12], b = m[1] * x + m[5] * y + m[9] * z + m[13], d = m[2] * x + m[6] * y + m[10] * z + m[14], p = m[0] * nx + m[4] * ny + m[8] * nz, q = m[1] * nx + m[5] * ny + m[9] * nz, r = m[2] * nx + m[6] * ny + m[10] * nz, l = Math.hypot(p, q, r) || 1; x = a; y = b; z = d; nx = p / l; ny = q / l; nz = r / l; }
    const i = this.n++, f = i * 7, b = i * STRIDE;
    this.f[f] = x; this.f[f + 1] = y; this.f[f + 2] = z;
    this.s[b + 12] = nx * 127; this.s[b + 13] = ny * 127; this.s[b + 14] = nz * 127; this.s[b + 15] = gloss;
    this.b[b + 16] = c[0]; this.b[b + 17] = c[1]; this.b[b + 18] = c[2]; this.b[b + 19] = made;
    this.f[f + 5] = u; this.f[f + 6] = w;
  }
  // a flat four-sided face, corners anticlockwise seen from the front; uv: [u0, w0, u1, w1] in metres. c2: the colour of the last two corners
  quad(a, b, c, d, col, made = 0, uv = null, gloss = 40, col2 = col) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const q = uv || [0, 0, Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz)];
    const P = [[a, q[0], q[1], col], [b, q[2], q[1], col], [c, q[2], q[3], col2], [d, q[0], q[3], col2]];
    for (const i of [0, 1, 2, 0, 2, 3]) { const [p, u, w, k] = P[i]; this.v(p[0], p[1], p[2], nx, ny, nz, k, made, u, w, gloss); }
    return this;
  }
  // a box from corner to corner, with its edges taken off by e so they catch the light. skip: faces nobody sees, as letters
  box(x0, y0, z0, x1, y1, z1, c, made = 0, { e = 0, skip = '', gloss = 40, u = 0, top = null, topMade = made } = {}) {
    const t = top || c, uv = (a, b) => [u + a, 0, u + b, y1 - y0];
    if (!skip.includes('f')) this.quad([x0 + e, y0, z1], [x1 - e, y0, z1], [x1 - e, y1 - e, z1], [x0 + e, y1 - e, z1], c, made, uv(x0, x1), gloss);
    if (!skip.includes('b')) this.quad([x1 - e, y0, z0], [x0 + e, y0, z0], [x0 + e, y1 - e, z0], [x1 - e, y1 - e, z0], c, made, uv(-x1, -x0), gloss);
    if (!skip.includes('l')) this.quad([x0, y0, z0 + e], [x0, y0, z1 - e], [x0, y1 - e, z1 - e], [x0, y1 - e, z0 + e], c, made, uv(z0, z1), gloss);
    if (!skip.includes('r')) this.quad([x1, y0, z1 - e], [x1, y0, z0 + e], [x1, y1 - e, z0 + e], [x1, y1 - e, z1 - e], c, made, uv(-z1, -z0), gloss);
    if (!skip.includes('t')) this.quad([x0 + e, y1, z1 - e], [x1 - e, y1, z1 - e], [x1 - e, y1, z0 + e], [x0 + e, y1, z0 + e], t, topMade, [x0, z0, x1, z1], gloss);
    if (skip.includes('u') === false && y0 > -900 && skip.includes('d') === false) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], tone(c, 0.7), made === MADE.front ? 0 : made, null, gloss);
    if (e) {
      if (!skip.includes('f')) this.quad([x0 + e, y1 - e, z1], [x1 - e, y1 - e, z1], [x1 - e, y1, z1 - e], [x0 + e, y1, z1 - e], t, 0, null, gloss);
      if (!skip.includes('b')) this.quad([x1 - e, y1 - e, z0], [x0 + e, y1 - e, z0], [x0 + e, y1, z0 + e], [x1 - e, y1, z0 + e], t, 0, null, gloss);
      if (!skip.includes('l')) { this.quad([x0, y1 - e, z0 + e], [x0, y1 - e, z1 - e], [x0 + e, y1, z1 - e], [x0 + e, y1, z0 + e], t, 0, null, gloss); this.quad([x0, y0, z1 - e], [x0 + e, y0, z1], [x0 + e, y1 - e, z1], [x0, y1 - e, z1 - e], c, 0, null, gloss); }
      if (!skip.includes('r')) { this.quad([x1, y1 - e, z1 - e], [x1, y1 - e, z0 + e], [x1 - e, y1, z0 + e], [x1 - e, y1, z1 - e], t, 0, null, gloss); this.quad([x1 - e, y0, z1], [x1, y0, z1 - e], [x1, y1 - e, z1 - e], [x1 - e, y1 - e, z1], c, 0, null, gloss); }
    }
    return this;
  }
  // a box with every edge and corner properly round, for anything meant to look good to hold. r: how round
  round(x0, y0, z0, x1, y1, z1, r, c, made = 0, { gloss = 55, n = 3, top = c } = {}) {
    r = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2); const C = [[x0 + r, x1 - r], [y0 + r, y1 - r], [z0 + r, z1 - r]], stops = []; for (let i = 0; i <= n; i++) stops.push([0, i / n]); for (let i = 0; i <= n; i++) stops.push([1, i / n]);
    // each face is a grid whose outer cells are bent round the corner
    for (const [a, b, k] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const side of [0, 1]) {
      const at = (i, j) => { const N = [0, 0, 0], P = [0, 0, 0], u = stops[i], v = stops[j], ang = (q) => (q[0] ? q[1] : q[1] - 1) * Math.PI / 4; N[a] = Math.tan(ang(u)); N[b] = Math.tan(ang(v)); N[k] = side ? 1 : -1; const l = Math.hypot(...N); for (const q of [0, 1, 2]) N[q] /= l; P[a] = C[a][u[0]] + N[a] * r; P[b] = C[b][v[0]] + N[b] * r; P[k] = C[k][side] + N[k] * r; return [P, N]; };
      const m = stops.length, put = ([P, N]) => this.v(P[0], P[1], P[2], N[0], N[1], N[2], N[1] > 0.6 ? top : c, made, P[a], P[b], gloss);
      for (let i = 0; i + 1 < m; i++) for (let j = 0; j + 1 < m; j++) { const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], o = side ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; for (const e of o) put(q[e]); }
    }
    return this;
  }
  // turned on a lathe: line is [radius, height] from the bottom up; a repeated point makes a hard edge
  lathe(line, c, made = 0, { sides = 20, gloss = 40, from = 0, to = Math.PI * 2 } = {}) {
    const n = line.length, same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1], N = [];
    for (let k = 0; k < n; k++) { const lo = same(line[k], line[k - 1]) ? line[k] : line[Math.max(0, k - 1)], hi = same(line[k], line[k + 1]) ? line[k] : line[Math.min(n - 1, k + 1)], dr = hi[0] - lo[0], dy = hi[1] - lo[1], l = Math.hypot(dr, dy) || 1; N.push([dy / l, -dr / l]); }
    const put = (k, s) => { const a = from + (to - from) * s / sides, x = Math.cos(a), z = Math.sin(a); this.v(x * line[k][0], line[k][1], z * line[k][0], x * N[k][0], N[k][1], z * N[k][0], Array.isArray(c[0]) ? c[Math.min(k, c.length - 1)] : c, made, a * Math.max(line[k][0], 0.2), line[k][1], gloss); };
    for (let k = 0; k + 1 < n; k++) { if (same(line[k], line[k + 1])) continue; for (let s = 0; s < sides; s++) { put(k, s); put(k + 1, s); put(k + 1, s + 1); put(k, s); put(k + 1, s + 1); put(k, s + 1); } }
    return this;
  }
  ball(r, c, made = 0, { sides = 16, rows = 10, gloss = 40, y = 1 } = {}) {
    const at = (k, s) => { const a = -Math.PI / 2 + Math.PI * k / rows, b = s / sides * Math.PI * 2, x = Math.cos(a) * Math.cos(b), z = Math.cos(a) * Math.sin(b), h = Math.sin(a); this.v(x * r, h * r * y, z * r, x, h / y, z, c, made, 0, 0, gloss); };
    for (let k = 0; k < rows; k++) for (let s = 0; s < sides; s++) { at(k, s); at(k + 1, s); at(k + 1, s + 1); at(k, s); at(k + 1, s + 1); at(k, s + 1); }
    return this;
  }
  // a round bar through points [x, y, z, radius], with round ends
  tube(pts, c, made = 0, { sides = 10, gloss = 40, caps = true, c2 = c } = {}) {
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const N = pts.length, along = pts.map((_, k) => unit(sub(pts[Math.min(N - 1, k + 1)], pts[Math.max(0, k - 1)]))), rings = [], cap = (p, d, s) => [0.98, 0.8, 0.45].map((q) => ({ p: [p[0] + d[0] * s * p[3] * q, p[1] + d[1] * s * p[3] * q, p[2] + d[2] * s * p[3] * q], r: p[3] * Math.sqrt(1 - q * q), d, s: s * q }));
    if (caps) rings.push(...cap(pts[0], along[0], -1)); pts.forEach((p, k) => rings.push({ p, r: p[3], d: along[k], s: 0 })); if (caps) rings.push(...cap(pts[N - 1], along[N - 1], 1).reverse());
    let side = Math.abs(along[0][1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], last = null;
    rings.forEach((q, j) => {
      const a = unit(cross(side, q.d)), b = cross(q.d, a); side = b; const col = j / rings.length < 0.5 ? c : c2, w = Math.sqrt(1 - q.s * q.s), now = [];
      for (let s = 0; s <= sides; s++) { const t = s / sides * Math.PI * 2, x = Math.cos(t), y = Math.sin(t), n = [a[0] * x + b[0] * y, a[1] * x + b[1] * y, a[2] * x + b[2] * y]; now.push([q.p[0] + n[0] * q.r, q.p[1] + n[1] * q.r, q.p[2] + n[2] * q.r, n[0] * w + q.d[0] * q.s, n[1] * w + q.d[1] * q.s, n[2] * w + q.d[2] * q.s, col]); }
      if (last) for (let s = 0; s < sides; s++) for (const p of [last[s], last[s + 1], now[s + 1], last[s], now[s + 1], now[s]]) this.v(p[0], p[1], p[2], p[3], p[4], p[5], p[6], made, 0, 0, gloss);
      last = now;
    });
    return this;
  }
  // a flat outline in x and y, pushed out from z0 to z1. Convex outlines only, anticlockwise
  slab(pts, z0, z1, c, made = 0, { gloss = 40, side = c, back = false, sideMade = made } = {}) {
    const n = pts.length; for (let i = 1; i + 1 < n; i++) for (const p of [pts[0], pts[i], pts[i + 1]]) this.v(p[0], p[1], z1, 0, 0, 1, c, made, p[0], p[1], gloss);
    if (back) for (let i = 1; i + 1 < n; i++) for (const p of [pts[0], pts[i + 1], pts[i]]) this.v(p[0], p[1], z0, 0, 0, -1, c, made, p[0], p[1], gloss);
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; this.quad([b[0], b[1], z1], [a[0], a[1], z1], [a[0], a[1], z0], [b[0], b[1], z0], side, sideMade, null, gloss); }
    return this;
  }
  disc(r, z, c, made = 0, { sides = 28, gloss = 40 } = {}) { for (let s = 0; s < sides; s++) { const a = s / sides * 6.28319, b = (s + 1) / sides * 6.28319; this.v(0, 0, z, 0, 0, 1, c, made, 0, 0, gloss); this.v(Math.cos(a) * r, Math.sin(a) * r, z, 0, 0, 1, c, made, Math.cos(a), Math.sin(a), gloss); this.v(Math.cos(b) * r, Math.sin(b) * r, z, 0, 0, 1, c, made, Math.cos(b), Math.sin(b), gloss); } return this; }
  // a flat ring facing the front, from a0 to a1, with its inner and outer edges
  ring(r0, r1, z0, z1, c, made = 0, { a0 = 0, a1 = 6.28319, steps = 40, gloss = 60, inner = c, innerMade = made } = {}) {
    for (let s = 0; s < steps; s++) {
      const a = a0 + (a1 - a0) * s / steps, b = a0 + (a1 - a0) * (s + 1) / steps, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      this.quad([ca * r0, sa * r0, z1], [ca * r1, sa * r1, z1], [cb * r1, sb * r1, z1], [cb * r0, sb * r0, z1], c, made, [r0, a * r0, r1, b * r0], gloss);
      for (const [r, k, col, md] of [[r0, -1, inner, innerMade], [r1, 1, c, made]]) { const p = [[a, z0], [a, z1], [b, z1], [a, z0], [b, z1], [b, z0]]; if (k > 0) p.reverse(); for (const [t, z] of p) this.v(Math.cos(t) * r, Math.sin(t) * r, z, Math.cos(t) * k, Math.sin(t) * k, 0, col, md, t * r, z, gloss); }
    }
    if (a1 - a0 < 6.28) for (const [a, k] of [[a0, -1], [a1, 1]]) { const c1 = Math.cos(a), s1 = Math.sin(a), p = [[c1 * r0, s1 * r0, z0], [c1 * r1, s1 * r1, z0], [c1 * r1, s1 * r1, z1], [c1 * r0, s1 * r0, z1]]; if (k > 0) p.reverse(); this.quad(...p, c, made, null, gloss); }
    return this;
  }
}
