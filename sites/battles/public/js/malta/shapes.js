// The paints and the tool every solid thing in the picture is built with: a list of flat faces. A mesh is a list of corners,
// 12 numbers each: place, facing, colour, mat, move, aux.
//   mat: 0 keeps its colour, 1 and 2 take the figure's first and second colour, 3 is cut stone.
//   move: 1 oar, 2 flag, 4 sail, 5 windmill, 6 rower, 7 foam on the water, 8 wing, 10+n part of ruin group n (aux holds
//   the height of its foot). Men and beasts use the limbs in limbs.js instead.

export const STRIDE = 12;
export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

export const STEEL = hex('#8d959a'), SKIN = hex('#c69a74'), LINEN = hex('#e9dfc8'), DARK = hex('#4a3a2e'), WOOD = hex('#8a6240');
export const BRONZE = hex('#8f7a45'), GOLD = hex('#c9a24e'), RED = hex('#a63a2a'), HORSE = hex('#7a5238'), CREAM = hex('#f0e6cd');
export const STONE = hex('#d9bd8a'), STONE_LIT = hex('#ead6a9'), STONE_DARK = hex('#b8955f'), ROOF = hex('#e2cda0');

export class Mesh {
  constructor() { this.v = []; this.style(STONE); }
  style(colour, mat = 0, move = 0, aux = 0) { Object.assign(this, { colour, mat, move, aux }); return this; }
  tri(a, b, c, auxes) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const l = Math.hypot(...n) || 1;
    [a, b, c].forEach((p, i) => this.v.push(...p, n[0] / l, n[1] / l, n[2] / l, ...this.colour, this.mat, this.move, auxes ? auxes[i] : this.aux));
    return this;
  }
  quad(a, b, c, d, aux) { return this.tri(a, b, c, aux && [aux[0], aux[1], aux[2]]).tri(a, c, d, aux && [aux[0], aux[2], aux[3]]); }
  // A round (or square, sides = 4) body turned about an upright line: profile is [[height, radius], ...] from the foot.
  turned(x, z, profile, sides = 6, squash = 1, spin = 0) {
    const ring = ([y, r]) => Array.from({ length: sides }, (_, i) => {
      const a = spin + (i / sides) * Math.PI * 2;
      return [x + Math.sin(a) * r, y, z + Math.cos(a) * r * squash];
    });
    for (let k = 0; k < profile.length - 1; k++) {
      const p = ring(profile[k]), q = ring(profile[k + 1]);
      for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; this.quad(p[i], p[j], q[j], q[i]); }
    }
    const top = ring(profile.at(-1));
    if (profile.at(-1)[1] > 0.001) for (let i = 1; i < sides - 1; i++) this.tri(top[0], top[i], top[i + 1]);
    return this;
  }
  // A box between two points with a width and thickness: limbs, spears, beams.
  bar(a, b, w, t = w, end = 1) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, f = d.map((n) => n / l);
    const up = Math.abs(f[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0];
    const s = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]];
    const sl = Math.hypot(...s), r = s.map((n) => n / sl), u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const c = (p, i, j, k) => p.map((n, m) => n + r[m] * i * w * 0.5 * k + u[m] * j * t * 0.5 * k);
    const A = [c(a, -1, -1, 1), c(a, 1, -1, 1), c(a, 1, 1, 1), c(a, -1, 1, 1)], B = [c(b, -1, -1, end), c(b, 1, -1, end), c(b, 1, 1, end), c(b, -1, 1, end)];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(A[j], A[i], B[i], B[j]); }
    return this.quad(B[3], B[2], B[1], B[0]).quad(A[0], A[1], A[2], A[3]);
  }
  // A smooth round body lying along z, from the first ring to the last: rings are [x, y, z, radius].
  barrel(rings, sides = 14) {
    const at = (r, k) => { const a = (k / sides) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [r[0] + c * r[3], r[1] + s * r[3], r[2], c, s, 0]; };
    const push = (...corners) => { for (const c of corners) this.v.push(...c, ...this.colour, this.mat, this.move, this.aux); };
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < sides; k++) {
      const a = at(rings[i], k), b = at(rings[i], k + 1), c = at(rings[i + 1], k + 1), d = at(rings[i + 1], k); push(a, c, b, a, d, c);
    }
    return this;
  }
  // A wheel standing in the y and z plane: a rim with a tyre, spokes and a hub.
  wheel(x, y, z, r, thick, rim, tyre, wood, spokes = 10) {
    const n = 20, p = (q, a, o) => [x + o * thick, y + Math.cos(a) * q, z + Math.sin(a) * q];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832, q = r - rim;
      this.style(tyre).quad(p(r, a, -0.5), p(r, b, -0.5), p(r, b, 0.5), p(r, a, 0.5)); this.style(wood);
      this.quad(p(r, a, 0.5), p(r, b, 0.5), p(q, b, 0.5), p(q, a, 0.5)).quad(p(q, a, -0.5), p(q, b, -0.5), p(r, b, -0.5), p(r, a, -0.5)).quad(p(q, a, 0.5), p(q, b, 0.5), p(q, b, -0.5), p(q, a, -0.5));
    }
    for (let i = 0; i < spokes; i++) this.bar(p(r * 0.12, (i / spokes) * 6.2832, 0), p(r - rim * 0.6, (i / spokes) * 6.2832, 0), rim * 0.75, thick * 0.6);
    return this.style(tyre).box(x, y - r * 0.17, z, thick * 1.9, r * 0.34, r * 0.34);
  }
  box(x, y, z, w, h, d, turn = 0) {
    const c = Math.cos(turn), s = Math.sin(turn);
    const p = (i, j, k) => [x + (i * w * c - k * d * s) / 2, y + j * h, z + (i * w * s + k * d * c) / 2];
    this.quad(p(-1, 0, 1), p(1, 0, 1), p(1, 1, 1), p(-1, 1, 1)).quad(p(1, 0, -1), p(-1, 0, -1), p(-1, 1, -1), p(1, 1, -1));
    this.quad(p(1, 0, 1), p(1, 0, -1), p(1, 1, -1), p(1, 1, 1)).quad(p(-1, 0, -1), p(-1, 0, 1), p(-1, 1, 1), p(-1, 1, -1));
    return this.quad(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1));
  }
  // A cloth that waves: starts at a pole and streams along +x. aux grows from the pole.
  flag(x, y, z, w, h, cols, cut = 0) {
    const n = 5;
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n, ha = 1 - cut * a, hb = 1 - cut * b;
      const q = (u, k, v) => [x + u * w, y + (0.5 + (v - 0.5) * k) * h, z];
      this.colour = cols[i % cols.length];
      this.quad(q(a, ha, 0), q(b, hb, 0), q(b, hb, 1), q(a, ha, 1), [a, b, b, a]);
    }
    return this;
  }
  get count() { return this.v.length / STRIDE; }
}
