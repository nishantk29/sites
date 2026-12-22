// Every solid thing in the picture, built from a few flat faces: men, galleys, boats, guns, tents, trees, and the walls
// and towns of 1565. A mesh is a list of corners, 12 numbers each: place, facing, colour, mat, move, aux.
//   mat: 0 keeps its colour, 1 and 2 take the figure's first and second colour.
//   move: 1 oar, 2 flag, 3 stride, 4 sail, 5 windmill, 10+n part of ruin group n (aux holds the height of its foot).
import { rng } from '../engine/timeline.js';
import { ground, heightAt } from './harbour.js';

export const STRIDE = 12;
export const RUINS = ['elmo', 'ravelin', 'angelo', 'michael', 'birguWall', 'castile', 'town'];
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

const STEEL = hex('#8d959a'), SKIN = hex('#c69a74'), LINEN = hex('#e9dfc8'), DARK = hex('#4a3a2e'), WOOD = hex('#8a6240');
const BRONZE = hex('#8f7a45'), GOLD = hex('#c9a24e'), RED = hex('#a63a2a'), HORSE = hex('#7a5238'), CREAM = hex('#f0e6cd');
const STONE = hex('#d9bd8a'), STONE_LIT = hex('#ead6a9'), STONE_DARK = hex('#b8955f'), ROOF = hex('#e2cda0');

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

// Men are one unit tall and stand facing -z. Tall and narrow, as painters of the time drew them, with no faces.
function man(m, { coat, coatMat = 0, skirt = 0.17, long = true, legs = DARK, legMat = 0 }) {
  m.style(legs, legMat, 3, 1).bar([-0.055, 0, 0.01], [-0.045, 0.45, 0], 0.075);
  m.style(legs, legMat, 3, -1).bar([0.055, 0, -0.01], [0.045, 0.45, 0], 0.075);
  m.style(coat, coatMat).turned(0, 0, [[long ? 0.12 : 0.36, skirt], [0.54, 0.095], [0.76, 0.14], [0.82, 0.06]], 7, 0.72);
  m.style(SKIN).turned(0, 0, [[0.81, 0.035], [0.86, 0.052], [0.91, 0.05], [0.94, 0.02]], 6);
}
const arms = (m, coat, mat, left, right) => {
  m.style(coat, mat).bar([-0.13, 0.76, 0], left, 0.06).bar([0.13, 0.76, 0], right, 0.06);
};
const turban = (m, y = 0.92) => {
  m.style(CREAM).turned(0, 0, [[y - 0.03, 0.055], [y, 0.098], [y + 0.05, 0.1], [y + 0.085, 0.055]], 8);
  m.style(RED).turned(0, 0, [[y + 0.08, 0.04], [y + 0.13, 0.012]], 5);
};

function janissary() {
  const m = new Mesh();
  man(m, { coat: RED, coatMat: 1 });
  m.style(GOLD).turned(0, 0, [[0.52, 0.106], [0.565, 0.108]], 7, 0.74);
  m.style(CREAM).turned(0, 0, [[0.9, 0.056], [0.98, 0.058], [1.1, 0.05]], 6); // the tall felt cap, folded back
  m.bar([0, 1.09, 0.03], [0, 0.82, 0.14], 0.1, 0.03);
  m.style(GOLD).turned(0, 0, [[0.905, 0.062], [0.935, 0.062]], 6);
  arms(m, RED, 1, [-0.1, 0.56, -0.13], [0.1, 0.62, -0.12]);
  m.style(WOOD).bar([0.12, 0.5, -0.12], [0.05, 1.12, 0.12], 0.035, 0.05); // the long gun
  return m;
}
function foot() {
  const m = new Mesh();
  man(m, { coat: RED, coatMat: 1 });
  turban(m);
  arms(m, RED, 1, [-0.15, 0.56, -0.12], [0.18, 0.6, -0.1]);
  m.style(GOLD, 2);
  const c = [-0.16, 0.57, -0.17]; // a round shield
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, b = ((i + 1) / 8) * 6.283; m.tri([c[0], c[1], c[2] - 0.05], [c[0] + Math.cos(b) * 0.13, c[1] + Math.sin(b) * 0.13, c[2]], [c[0] + Math.cos(a) * 0.13, c[1] + Math.sin(a) * 0.13, c[2]]); }
  m.style(WOOD).bar([0.18, 0, -0.1], [0.18, 1.5, -0.1], 0.022);
  m.style(STEEL).bar([0.18, 1.5, -0.1], [0.18, 1.64, -0.1], 0.05, 0.02, 0.1);
  return m;
}
function volunteer() {
  const m = new Mesh();
  man(m, { coat: LINEN, coatMat: 1, skirt: 0.15 });
  turban(m, 0.915);
  arms(m, LINEN, 1, [-0.14, 0.58, -0.12], [0.2, 0.84, -0.1]);
  m.style(STEEL).bar([0.2, 0.84, -0.1], [0.24, 1.05, -0.02], 0.02, 0.05).bar([0.24, 1.05, -0.02], [0.2, 1.17, 0.08], 0.02, 0.05, 0.2);
  return m;
}
function garrison() { // soldiers of the Order: a red war coat with a white cross, or plain coat; morion and pike
  const m = new Mesh();
  man(m, { coat: RED, coatMat: 1, long: false, skirt: 0.13, legs: STEEL, legMat: 2 });
  m.style(CREAM).bar([0, 0.47, -0.1], [0, 0.77, -0.108], 0.035, 0.015).bar([-0.085, 0.66, -0.1], [0.085, 0.66, -0.1], 0.035, 0.015);
  m.style(CREAM).bar([0, 0.47, 0.1], [0, 0.77, 0.108], 0.035, 0.015).bar([-0.085, 0.66, 0.1], [0.085, 0.66, 0.1], 0.035, 0.015);
  m.style(STEEL).turned(0, 0, [[0.9, 0.095], [0.92, 0.062], [0.97, 0.056], [1.02, 0.018]], 7, 1.25);
  arms(m, STEEL, 0, [-0.12, 0.56, -0.12], [0.15, 0.62, -0.13]);
  m.style(WOOD).bar([0.15, 0.02, -0.12], [0.15, 1.75, -0.12], 0.022);
  m.style(STEEL).bar([0.15, 1.75, -0.12], [0.15, 1.88, -0.12], 0.045, 0.02, 0.1);
  return m;
}
function militia() {
  const m = new Mesh();
  man(m, { coat: LINEN, coatMat: 1, long: false, skirt: 0.13, legs: SKIN });
  m.style(RED, 2).turned(0, 0, [[0.91, 0.06], [0.95, 0.062], [1.0, 0.02]], 6);
  arms(m, SKIN, 0, [-0.15, 0.6, -0.1], [0.19, 0.8, -0.08]);
  m.style(WOOD).bar([0.19, 0.3, -0.2], [0.19, 1.25, 0.02], 0.025);
  return m;
}
function rider() {
  const m = new Mesh();
  m.style(HORSE, 2).bar([0, 0.55, -0.34], [0, 0.58, 0.36], 0.24, 0.27, 0.9);
  m.bar([0, 0.6, -0.3], [0, 0.95, -0.52], 0.12, 0.2, 0.7).bar([0, 0.97, -0.46], [0, 0.85, -0.74], 0.1, 0.13, 0.6);
  for (const [x, z, s] of [[-0.08, -0.28, 1], [0.08, -0.28, -1], [-0.08, 0.3, -1], [0.08, 0.3, 1]]) m.style(HORSE, 2, 3, s).bar([x, 0, z], [x, 0.5, z], 0.07);
  m.style(DARK).bar([0, 0.62, 0.36], [0, 0.2, 0.5], 0.06, 0.06, 0.4);
  m.style(RED, 1).turned(0, 0.02, [[0.6, 0.16], [0.9, 0.09], [1.12, 0.13], [1.18, 0.05]], 7, 0.75);
  m.style(SKIN).turned(0, 0.02, [[1.17, 0.035], [1.22, 0.05], [1.28, 0.03]], 6);
  m.style(STEEL).turned(0, 0.02, [[1.25, 0.085], [1.28, 0.06], [1.37, 0.015]], 7, 1.2);
  m.style(WOOD).bar([0.17, 0.8, 0.3], [0.17, 1.25, -0.85], 0.028);
  return m;
}

// A galley, 1 unit long, bow to -z. Scaled when drawn.
function galley() {
  const m = new Mesh();
  const S = 12, half = (k) => 0.092 * Math.sin(Math.PI * Math.min(1, 0.12 + k * 0.93)) ** 0.6, deck = (k) => 0.075 + 0.075 * k ** 5 + 0.02 * (1 - k) ** 3;
  const at = (k, x, y) => [x, y, -0.42 + k * 0.92];
  for (let i = 0; i < S; i++) {
    const a = i / S, b = (i + 1) / S, wa = half(a), wb = half(b), da = deck(a), db = deck(b);
    for (const s of [-1, 1]) {
      const f = (p, q, r, t) => (s > 0 ? m.quad(p, q, r, t) : m.quad(t, r, q, p));
      m.style(RED, 1); f(at(b, s * wb, db), at(a, s * wa, da), at(a, s * wa * 0.55, -0.02), at(b, s * wb * 0.55, -0.02));
      m.style(GOLD); f(at(b, s * wb * 1.12, db + 0.012), at(a, s * wa * 1.12, da + 0.012), at(a, s * wa, da - 0.006), at(b, s * wb, db - 0.006));
    }
    m.style(i % 2 ? hex('#b58a57') : hex('#a67b49')).quad(at(a, -wa, da), at(b, -wb, db), at(b, wb, db), at(a, wa, da));
  }
  m.style(GOLD).bar([0, 0.09, -0.4], [0, 0.1, -0.62], 0.035, 0.025, 0.2); // spur
  m.style(DARK).bar([0, 0.115, -0.41], [0, 0.115, -0.28], 0.03);
  for (let i = 0; i < 13; i++) for (const s of [-1, 1]) {
    const z = -0.27 + i * 0.047;
    m.style(hex('#d9c08d'), 0, 1);
    const w = 0.0065, a = [s * 0.09, 0.092, z], b = [s * 0.33, 0.004, z + 0.012];
    m.quad([a[0], a[1], a[2] - w], [b[0], b[1], b[2] - w * 1.8], [b[0], b[1], b[2] + w * 1.8], [a[0], a[1], a[2] + w], [0, 1, 1, 0]);
  }
  // The captain's awning at the stern.
  const hoop = (k) => Array.from({ length: 6 }, (_, i) => { const a = (i / 5) * Math.PI; return [Math.cos(a) * 0.075, 0.13 + Math.sin(a) * 0.075, k]; });
  for (let j = 0; j < 4; j++) {
    const p = hoop(0.3 + j * 0.042), q = hoop(0.3 + (j + 1) * 0.042);
    m.style(j % 2 ? CREAM : RED, j % 2 ? 0 : 2);
    for (let i = 0; i < 5; i++) m.quad(p[i], p[i + 1], q[i + 1], q[i]);
  }
  // Mast, the long slanting yard, and its sail (move 4 drops and fills it).
  m.style(WOOD).bar([0, 0.08, -0.08], [0, 0.62, -0.08], 0.018).bar([0, 0.33, -0.4], [0, 0.86, 0.17], 0.014);
  const N = 6, yard = (k) => [0, 0.33 + 0.53 * k, -0.4 + 0.57 * k], foot = (k) => [0, 0.2 + 0.03 * k, -0.36 + 0.66 * k];
  for (let i = 0; i < N; i++) {
    const a = i / N, b = (i + 1) / N;
    m.style(i % 2 ? CREAM : hex('#e4d3ab'), 0, 4);
    for (let j = 0; j < 3; j++) {
      const mix = (p, q, u) => p.map((n, c) => n + (q[c] - n) * u);
      const c = (k, v) => mix(yard(k), foot(k), v), u = j / 3, v = (j + 1) / 3;
      const belly = (k, w) => Math.sin(k * Math.PI) * Math.sin(w * Math.PI * 0.8);
      const P = [c(a, u), c(b, u), c(b, v), c(a, v)], A = [belly(a, u), belly(b, u), belly(b, v), belly(a, v)];
      // aux carries the drop along the sail and its belly in one number: whole part is the drop in thirds.
      m.quad(...P, [j + A[0] * 0.5, j + A[1] * 0.5, j + 1 + A[2] * 0.5, j + 1 + A[3] * 0.5]);
    }
  }
  m.style(RED, 2, 2).flag(0, 0.62, -0.08, 0.24, 0.045, [RED], 0.8);
  m.style(WOOD).bar([0, 0.1, 0.5], [0, 0.36, 0.52], 0.01);
  m.style(RED, 2, 2).flag(0, 0.27, 0.52, 0.17, 0.085, [RED], 0.1);
  return m;
}
function boat(men) {
  const m = new Mesh();
  const half = [0.02, 0.16, 0.2, 0.18, 0.1], z = [-0.62, -0.3, 0, 0.3, 0.56];
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const f = (p, q, r, t) => (s > 0 ? m.quad(p, q, r, t) : m.quad(t, r, q, p));
    m.style(WOOD); f([s * half[i + 1], 0.17, z[i + 1]], [s * half[i], i ? 0.17 : 0.25, z[i]], [s * half[i] * 0.6, 0, z[i]], [s * half[i + 1] * 0.6, 0, z[i + 1]]);
  }
  m.style(DARK); for (let i = 0; i < 4; i++) m.quad([-half[i], 0.12, z[i]], [-half[i + 1], 0.12, z[i + 1]], [half[i + 1], 0.12, z[i + 1]], [half[i], 0.12, z[i]]);
  for (const k of [-0.15, 0.05, 0.25]) for (const s of [-1, 1]) m.style(LINEN, 0, 1).quad([s * 0.18, 0.16, k - 0.012], [s * 0.55, 0.02, k - 0.02], [s * 0.55, 0.02, k + 0.02], [s * 0.18, 0.16, k + 0.012], [0, 1, 1, 0]);
  if (men) for (const [x, y] of [[-0.07, -0.35], [0.07, -0.2], [-0.08, -0.03], [0.08, 0.12], [-0.06, 0.28], [0.06, 0.42]]) {
    m.style(RED, 1).turned(x, y, [[0.1, 0.075], [0.36, 0.07], [0.42, 0.03]], 5);
    m.style(CREAM).turned(x, y, [[0.42, 0.045], [0.47, 0.06], [0.54, 0.02]], 5);
  }
  return m;
}

function gun() { // bronze gun on its carriage, muzzle to -z
  const m = new Mesh();
  m.style(BRONZE).bar([0, 0.4, 0.45], [0, 0.55, -0.75], 0.24, 0.24, 0.72).bar([0, 0.555, -0.75], [0, 0.565, -0.85], 0.21);
  m.style(WOOD).bar([-0.13, 0.35, -0.1], [-0.13, 0.12, 0.95], 0.07, 0.15).bar([0.13, 0.35, -0.1], [0.13, 0.12, 0.95], 0.07, 0.15);
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.283, b = ((i + 1) / 10) * 6.283, x = s * 0.24, p = (r, t, o) => [x + o, 0.29 + Math.cos(t) * r, -0.05 + Math.sin(t) * r];
    m.style(DARK).quad(p(0.29, a, 0), p(0.29, b, 0), p(0.22, b, 0), p(0.22, a, 0));
    if (i % 2) m.style(WOOD).tri(p(0.22, a, 0), p(0.22, b, 0), p(0, 0, 0));
  }
  return m;
}
function gabion() { // a wicker basket filled with earth
  const m = new Mesh();
  m.style(hex('#a98550')).turned(0, 0, [[0, 0.27], [0.25, 0.3], [0.5, 0.29], [0.72, 0.31]], 7);
  m.style(hex('#8a6b46')).turned(0, 0, [[0.7, 0.26], [0.8, 0.12]], 6);
  return m;
}
function tent() { // round, with a pointed roof and a trimmed edge
  const m = new Mesh();
  m.style(CREAM).turned(0, 0, [[0, 0.5], [0.42, 0.46]], 10);
  const n = 10;
  for (let i = 0; i < n; i++) {
    const p = (k, r, y) => [Math.sin((k / n) * 6.283) * r, y, Math.cos((k / n) * 6.283) * r];
    m.style(i % 2 ? CREAM : RED, i % 2 ? 0 : 1).quad(p(i, 0.53, 0.4), p(i + 1, 0.53, 0.4), p(i + 1, 0.2, 0.74), p(i, 0.2, 0.74)).tri(p(i, 0.2, 0.74), p(i + 1, 0.2, 0.74), [0, 1.08, 0]);
  }
  m.style(GOLD).bar([0, 1.05, 0], [0, 1.24, 0], 0.03);
  m.style(DARK).quad([-0.09, 0, -0.505], [-0.05, 0.36, -0.47], [0.05, 0.36, -0.47], [0.09, 0, -0.505]);
  return m;
}
function tree() {
  const m = new Mesh();
  m.style(DARK).bar([0, 0, 0], [0.04, 0.4, 0], 0.09);
  m.style(hex('#6b7448')).turned(0, 0, [[0.28, 0.12], [0.42, 0.42], [0.68, 0.44], [0.9, 0.2]], 7);
  m.style(hex('#8b9160')).turned(0.1, 0.05, [[0.62, 0.3], [0.86, 0.26], [1.0, 0.06]], 6);
  return m;
}
function pole(cols, cut) {
  const m = new Mesh();
  m.style(WOOD).bar([0, 0, 0], [0, 1, 0], 0.028);
  m.style(GOLD).bar([0, 1, 0], [0, 1.05, 0], 0.05, 0.05, 0.3);
  if (cols) m.style(RED, 0, 2).flag(0.01, 0.58, 0, 0.72, 0.4, cols, cut);
  return m;
}
function orderFlag() { // white cross on red
  const m = pole(null);
  const f = (x0, x1, y0, y1, c) => { for (let i = 0; i < 3; i++) { const a = x0 + ((x1 - x0) * i) / 3, b = x0 + ((x1 - x0) * (i + 1)) / 3; m.style(c, 0, 2).quad([a * 0.72, y0, 0], [b * 0.72, y0, 0], [b * 0.72, y1, 0], [a * 0.72, y1, 0], [a, b, b, a]); } };
  f(0, 0.4, 0.56, 0.72, RED); f(0, 0.4, 0.8, 0.98, RED); f(0.56, 1, 0.56, 0.72, RED); f(0.56, 1, 0.8, 0.98, RED);
  f(0, 1, 0.72, 0.8, CREAM); f(0.4, 0.56, 0.56, 0.72, CREAM); f(0.4, 0.56, 0.8, 0.98, CREAM);
  return m;
}
const ball = () => new Mesh().style(DARK).turned(0, 0, [[-0.5, 0.05], [-0.3, 0.4], [0.3, 0.4], [0.5, 0.05]], 6);
function tower() { // the siege tower, hung with wet hides
  const m = new Mesh();
  m.style(hex('#8f6e4c')).turned(0, 0, [[0.15, 0.62], [2.1, 0.5]], 4, 1, Math.PI / 4);
  m.style(hex('#6d5340'));
  for (const y of [0.6, 1.1, 1.6]) m.bar([-0.46, y, -0.44], [0.46, y, -0.44], 0.06).bar([-0.46, y, 0.44], [0.46, y, 0.44], 0.06);
  m.style(WOOD).bar([0, 2.0, -0.35], [0, 1.75, -1.0], 0.6, 0.06);
  m.style(DARK).bar([-0.5, 0.15, -0.5], [-0.5, 0.15, 0.5], 0.12, 0.3).bar([0.5, 0.15, -0.5], [0.5, 0.15, 0.5], 0.12, 0.3);
  return m;
}
const mound = () => new Mesh().style(hex('#c59f68')).bar([-0.36, 0.02, 0], [0.36, 0.02, 0], 0.55, 0.42).style(hex('#6d4d36')).bar([-0.36, 0.0, 0.42], [0.36, 0.0, 0.42], 0.36, 0.14);
const stake = () => new Mesh().style(WOOD).bar([0, -0.4, 0], [0.05, 0.62, 0], 0.09, 0.09, 0.5);

export const KIT = {
  janissary: janissary(), foot: foot(), volunteer: volunteer(), garrison: garrison(), militia: militia(), rider: rider(),
  galley: galley(), boat: boat(true), skiff: boat(false), gun: gun(), gabion: gabion(), tent: tent(), tree: tree(),
  orderFlag: orderFlag(), sultanFlag: pole([hex('#4f6b4a'), hex('#567351')], 0.35), redFlag: pole([RED, RED, GOLD], 0.6),
  ball: ball(), tower: tower(), stake: stake(), mound: mound(),
};

// ---- The walls and towns of 1565 ----

// Where the walls run (x, z), as drawn. The plan is simplified from later descriptions and period maps.
export const WALLS = {
  elmo: [[18.6, -40.2], [22, -41.6], [22.3, -46.6], [24.6, -43.8], [28.4, -45], [26.3, -42], [27.6, -38.2], [23.8, -39.4], [21.3, -36.6], [21.4, -39.6]],
  birguLand: [[31.4, 16.5], [34, 17.2], [35, 19.8], [38, 19.6], [38.6, 17.2], [42.4, 16.2]],
  castile: [[42.4, 16.2], [43.6, 18.2], [47.4, 16.6], [47.2, 13.6], [49.4, 9.6]],
  michael: [[17.6, 24.2], [20, 24], [20.6, 26.6], [23.8, 26.8], [24.6, 24.4], [27, 24.4], [27.8, 26.4], [30.2, 25.4]],
};
const spread = (a, b, step) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); return Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]); };

function wall(m, points, tall, thick, group, closed) {
  const move = 10 + RUINS.indexOf(group);
  const line = closed ? [...points, points[0]] : points;
  for (let k = 0; k < line.length - 1; k++) {
    const pts = spread(line[k], line[k + 1], 0.5), dx = line[k + 1][0] - line[k][0], dz = line[k + 1][1] - line[k][1], l = Math.hypot(dx, dz);
    const nx = -dz / l, nz = dx / l; // to one side; both faces are drawn
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]], ha = heightAt(...a), hb = heightAt(...b), T = Math.max(heightAt(...line[k]), heightAt(...line[k + 1]), ha, hb) * 0.35;
      const top = (h) => h * 0.65 + T + tall, foot = Math.min(ha, hb) - 0.15;
      const at = (p, h, o) => [p[0] + nx * o, h, p[1] + nz * o];
      const slope = thick * 0.5 + tall * 0.12, cr = thick * 0.5;
      m.style(i % 2 ? STONE : STONE_LIT, 0, move, Math.min(ha, hb));
      m.quad(at(b, foot, slope), at(a, foot, slope), at(a, top(ha), cr), at(b, top(hb), cr));
      m.style(i % 2 ? STONE_DARK : STONE, 0, move, Math.min(ha, hb));
      m.quad(at(a, foot, -slope), at(b, foot, -slope), at(b, top(hb), -cr), at(a, top(ha), -cr));
      m.style(STONE_LIT, 0, move, Math.min(ha, hb));
      m.quad(at(a, top(ha), cr), at(a, top(ha), -cr), at(b, top(hb), -cr), at(b, top(hb), cr));
      if (i % 2) for (const o of [-1, 1]) { // parapet blocks
        const p = [(a[0] + b[0]) / 2 + nx * cr * o * 0.75, (a[1] + b[1]) / 2 + nz * cr * o * 0.75];
        m.box(p[0], top((ha + hb) / 2), p[1], 0.34, 0.17, 0.16, Math.atan2(dz, dx));
      }
    }
  }
}
function block(m, x, z, w, h, d, turn, group, colour = STONE, base = heightAt(x, z)) {
  m.style(colour, 0, group ? 10 + RUINS.indexOf(group) : 0, base);
  m.box(x, base - 0.3, z, w, h + 0.3, d, turn);
  m.style(ROOF, 0, group ? 10 + RUINS.indexOf(group) : 0, base).box(x, base + h, z, w * 0.96, 0.05, d * 0.96, turn);
}

function town(m, inside, count, seed, faces) {
  const rand = rng(seed), placed = [];
  for (let n = 0; n < 5000 && placed.length < count; n++) {
    const [x, z] = inside(rand);
    if (ground(x, z) < 3) continue;
    const w = 0.75 + rand() * 0.65, d = 0.7 + rand() * 0.5;
    if (placed.some((p) => Math.hypot(p[0] - x, p[1] - z) < (p[2] + w) * 0.62)) continue;
    placed.push([x, z, w]);
    const h = 0.5 + rand() * 0.65, turn = faces + (rand() - 0.5) * 0.25;
    block(m, x, z, w, h, d, turn, 'town', [STONE, STONE_LIT, STONE_DARK, hex('#e6d0a4')][(rand() * 4) | 0]);
    const y = heightAt(x, z);
    m.style(DARK, 0, 10 + RUINS.indexOf('town'), y);
    const c = Math.cos(turn), s = Math.sin(turn), q = (i, j) => [x + i * c - (d / 2 + 0.012) * s, y + j, z + i * s + (d / 2 + 0.012) * c];
    m.quad(q(-0.07, 0), q(0.07, 0), q(0.07, 0.24), q(-0.07, 0.24));
    if (w > 1) m.quad(q(0.24, h * 0.55), q(0.35, h * 0.55), q(0.35, h * 0.8), q(0.24, h * 0.8));
  }
}
function church(m, x, z, turn, k = 1) {
  const y = heightAt(x, z), g = 10 + RUINS.indexOf('town');
  block(m, x, z, 1.3 * k, 1.15 * k, 2.2 * k, turn, 'town', STONE_LIT);
  m.style(hex('#b9805a'), 0, g, y).turned(x, z, [[y + 1.15 * k, 0.55 * k], [y + 1.5 * k, 0.5 * k], [y + 1.8 * k, 0.28 * k], [y + 1.95 * k, 0.03]], 9);
  const tx = x + Math.cos(turn) * 0.95 * k, tz = z + Math.sin(turn) * 0.95 * k;
  block(m, tx, tz, 0.5 * k, 2.3 * k, 0.5 * k, turn, 'town', STONE, y);
  m.style(hex('#b9805a'), 0, g, y).turned(tx, tz, [[y + 2.3 * k, 0.34 * k], [y + 2.75 * k, 0.02]], 4, 1, turn + Math.PI / 4);
}
function windmill(m, x, z) {
  const y = heightAt(x, z);
  m.style(STONE_LIT).turned(x, z, [[y - 0.2, 0.42], [y + 1.15, 0.33]], 9);
  m.style(hex('#a8794f')).turned(x, z, [[y + 1.15, 0.38], [y + 1.5, 0.02]], 9);
}

export function buildWorks() {
  const m = new Mesh();
  // St Elmo: a star with a tall gun platform towards the sea and an outwork on the Marsamxett side.
  wall(m, WALLS.elmo, 1.05, 0.62, 'elmo', true);
  block(m, 24, -42.2, 2.1, 0.95, 1.7, -0.7, 'elmo');
  block(m, 27.1, -47, 1.7, 1.6, 1.5, -0.6, 'elmo', STONE_LIT);
  wall(m, [[17.2, -43.8], [15.6, -41.6], [18.2, -41.8]], 0.7, 0.5, 'ravelin', true);
  // St Angelo: walls stepping up from the water to an old castle.
  wall(m, [[25.4, -1.8], [28.6, -2], [30, 0.2], [31, 2.4], [27.4, 3], [26, 0.6]], 0.9, 0.5, 'angelo', true);
  block(m, 27.9, -0.4, 2.6, 1.7, 2, 0.15, 'angelo');
  block(m, 28.4, 1.2, 1.9, 2.3, 1.5, 0.15, 'angelo', STONE_LIT);
  block(m, 27.2, -0.9, 0.9, 2.7, 0.9, 0.15, 'angelo', STONE_LIT);
  // The two land fronts.
  wall(m, WALLS.birguLand, 1.15, 0.8, 'birguWall');
  wall(m, WALLS.castile, 1.15, 0.8, 'castile');
  wall(m, WALLS.michael, 1.1, 0.75, 'michael');
  block(m, 23.8, 23.9, 2.5, 1.7, 1.5, 0.1, 'michael', STONE_LIT);
  // Low walls along the towns' shores.
  wall(m, [[33, 3.8], [38, 5.8], [43, 7.6], [46.6, 8.6]], 0.55, 0.35, 'birguWall');
  wall(m, [[10.2, 4.6], [11.4, 8], [13.4, 12], [15.4, 16], [17, 20], [17.7, 24]], 0.6, 0.4, 'michael');
  town(m, (r) => { const u = r(), v = r(); return [30.5 + u * 15, 4.6 + u * 4 + v * (12.4 - u * 5.5)]; }, 74, 7, 0.25);
  town(m, (r) => { const u = r(); return [11.8 + u * 14 + (r() - 0.5) * 7, 5.4 + u * 15.5 + (r() - 0.5) * 3]; }, 46, 11, 1.05);
  church(m, 36.4, 10.4, 0.3, 1.25);
  church(m, 21.4, 14, 1.0, 1);
  // Bormla and the scattered villages stood outside the walls.
  town(m, (r) => [25 + r() * 9, 29.5 + r() * 3.5], 12, 5, 0.2);
  town(m, (r) => [-70 + r() * 12, 14 + r() * 9], 12, 21, 0.4); church(m, -64, 18, 0.4, 1);
  town(m, (r) => [48 + r() * 13, 56 + r() * 8], 15, 29, 0.1); church(m, 55, 60, 0.1, 1.1);
  for (const [x, z] of MILLS) windmill(m, x, z);
  return m;
}
export const MILLS = [[13.6, 7.4], [16.4, 9.8], [18.6, 13.2]];
export function millSails() {
  const m = new Mesh();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283, c = Math.cos(a), s = Math.sin(a), n = [-s, c];
    m.style(WOOD, 0, 5).bar([0, 0, 0], [c, s, 0], 0.05);
    m.style(CREAM, 0, 5).tri([c * 0.25, s * 0.25, 0.02], [c, s, 0.02], [c * 0.9 + n[0] * 0.42, s * 0.9 + n[1] * 0.42, 0.02]);
  }
  return m;
}
// The boom across the galley creek, the floating bridge behind it, and the Order's own galleys at their moorings.
export const CHAIN = [[17.6, 3.4], [27.2, 3.2]];
export const BRIDGE = [[22.2, 8.6], [28.8, 8.6]];
export function buildCreek() {
  const m = new Mesh();
  const [a, b] = CHAIN, n = 9;
  for (let i = 0; i <= n; i++) m.style(WOOD).box(a[0] + ((b[0] - a[0]) * i) / n, 0, a[1] + ((b[1] - a[1]) * i) / n, 0.5, 0.16, 0.34, 0.1);
  for (let i = 0; i < n * 3; i++) { const u = i / (n * 3), v = (i + 0.6) / (n * 3); m.style(DARK).bar([a[0] + (b[0] - a[0]) * u, 0.2, a[1] + (b[1] - a[1]) * u], [a[0] + (b[0] - a[0]) * v, 0.2, a[1] + (b[1] - a[1]) * v], 0.11, 0.09); }
  const [c, d] = BRIDGE;
  for (let i = 0; i < 12; i++) { const u = (i + 0.5) / 12, x = c[0] + (d[0] - c[0]) * u; m.style(i % 2 ? WOOD : hex('#a07a50')).box(x, 0.18, c[1], 0.5, 0.06, 0.7); if (i % 2) m.style(DARK).box(x, 0, c[1], 0.34, 0.18, 1.3); }
  return m;
}
