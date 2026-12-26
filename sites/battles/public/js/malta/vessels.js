// What floats: the war galley with its banks of oars, the small boats, the wake behind them, and the gulls.
// Everything is one unit long with its bow to -z, and is scaled when it is drawn.
import { BRONZE, CREAM, DARK, GOLD, LINEN, Mesh, RED, SKIN, WOOD, hex } from './shapes.js';

const PLANK = hex('#b58a57'), PLANK2 = hex('#a0754a'), SAIL = hex('#f1e6ca'), STRIPE = hex('#5b7c93');

function sail(m, mast, low, high, foot, bands, fine) {
  const N = fine ? 7 : 4, R = 3, mix = (p, q, u) => p.map((n, c) => n + (q[c] - n) * u);
  const yard = (k) => mix(low, high, k), hem = (k) => mix([low[0], low[1] - 0.05, low[2] + 0.03], foot, k ** 0.9);
  m.style(WOOD).bar([0, 0.06, mast], [0, low[1] + (high[1] - low[1]) * 0.62, mast + 0.01], 0.02).bar(low, high, 0.017, 0.017, 0.6);
  for (let i = 0; i < N; i++) {
    const a = i / N, b = (i + 1) / N;
    m.style(bands[i % bands.length], bands[i % bands.length] === STRIPE ? 1 : 0, 4); // a stripe takes the hull's colour, so it says whose ship it is
    for (let j = 0; j < R; j++) {
      const c = (k, v) => mix(yard(k), hem(k), v), u = j / R, v = (j + 1) / R, belly = (k, w) => Math.sin(k * Math.PI) ** 0.7 * Math.sin(w * Math.PI * 0.82);
      // aux carries the drop along the sail and its belly in one number: whole part is the drop in thirds.
      m.quad(c(a, u), c(b, u), c(b, v), c(a, v), [j + belly(a, u) * 0.5, j + belly(b, u) * 0.5, j + 1 + belly(b, v) * 0.5, j + 1 + belly(a, v) * 0.5]);
    }
  }
}

export function galley(fine) {
  const m = new Mesh(), S = fine ? 12 : 6;
  const half = (k) => 0.074 * Math.sin(Math.PI * Math.min(1, 0.1 + k * 0.94)) ** 0.55, deck = (k) => 0.075 + 0.085 * k ** 6 + 0.018 * (1 - k) ** 3, at = (k, x, y) => [x, y, -0.44 + k * 0.94];
  for (let i = 0; i < S; i++) {
    const a = i / S, b = (i + 1) / S, wa = half(a), wb = half(b), da = deck(a), db = deck(b);
    for (const s of [-1, 1]) {
      const f = (p, q, r, t, x) => (s > 0 ? m.quad(p, q, r, t, x) : m.quad(t, r, q, p, x));
      m.style(RED, 1); f(at(b, s * wb, db), at(a, s * wa, da), at(a, s * wa * 0.5, -0.03), at(b, s * wb * 0.5, -0.03));
      m.style(GOLD); f(at(b, s * wb * 1.1, db + 0.012), at(a, s * wa * 1.1, da + 0.012), at(a, s * wa * 1.02, da - 0.008), at(b, s * wb * 1.02, db - 0.008));
    }
    m.style(i % 2 ? PLANK : PLANK2).quad(at(a, -wa, da), at(b, -wb, db), at(b, wb, db), at(a, wa, da));
  }
  // The rowing frame that stands out over the water on both sides, and the gangway down the middle.
  for (const s of [-1, 1]) m.style(PLANK2).bar([s * 0.088, 0.1, -0.31], [s * 0.088, 0.1, 0.3], 0.02, 0.022);
  m.style(PLANK).bar([0, 0.105, -0.3], [0, 0.105, 0.3], 0.026, 0.03);
  m.style(GOLD).bar([0, 0.09, -0.42], [0, 0.105, -0.64], 0.035, 0.026, 0.15); // the spur
  m.style(PLANK2).box(0, 0.09, -0.355, 0.115, 0.045, 0.09); m.style(BRONZE); // the fighting deck at the bow, guns under it
  for (const x of fine ? [-0.035, 0, 0.035] : [0]) m.bar([x, 0.108, -0.38], [x, 0.112, -0.46], 0.018);
  // Oars pull together: aux is how far along the oar a corner is.
  const oars = fine ? 15 : 9;
  for (let i = 0; i < oars; i++) for (const s of [-1, 1]) {
    const z = -0.285 + (i * 0.56) / (oars - 1), w = fine ? 0.005 : 0.008, a = [s * 0.05, 0.125, z], b = [s * 0.235, 0.03, z + 0.01], c = [s * 0.285, 0.004, z + 0.012];
    m.style(hex('#e2c891'), 0, 1).quad([a[0], a[1], a[2] - w], [b[0], b[1], b[2] - w], [b[0], b[1], b[2] + w], [a[0], a[1], a[2] + w], [0.1, 0.8, 0.8, 0.1]);
    m.quad([b[0], b[1], b[2] - w], [c[0], c[1], c[2] - w * 2.6], [c[0], c[1], c[2] + w * 2.6], [b[0], b[1], b[2] + w], [0.8, 1, 1, 0.8]);
    if (fine) { // the bench of rowers, who lean with the oar
      const x = s * 0.034; m.style(SKIN, 0, 6, 1).turned(x, z + 0.012, [[0.085, 0.014], [0.13, 0.017], [0.142, 0.007]], 4); m.style(i % 3 ? CREAM : RED, 0, 6, 1).turned(x, z + 0.012, [[0.142, 0.01], [0.165, 0.004]], 4);
    }
  }
  // The stern: a carved house under a striped awning, three lanterns, the ensign.
  const hoop = (k, r) => Array.from({ length: 6 }, (_, i) => { const a = (i / 5) * Math.PI; return [Math.cos(a) * 0.066, 0.12 + Math.sin(a) * r, k]; }), R = fine ? 5 : 2;
  for (let j = 0; j < R; j++) { const p = hoop(0.29 + (j * 0.19) / R, 0.085 - j * 0.004), q = hoop(0.29 + ((j + 1) * 0.19) / R, 0.081 - j * 0.004); m.style(j % 2 ? CREAM : RED, j % 2 ? 0 : 2); for (let i = 0; i < 5; i++) m.quad(p[i], p[i + 1], q[i + 1], q[i]); }
  m.style(GOLD).bar([0, 0.14, 0.47], [0, 0.23, 0.55], 0.075, 0.03, 0.7); for (const x of fine ? [-0.03, 0, 0.03] : [0]) m.style(GOLD).turned(x, 0.545, [[0.23, 0.006], [0.25, 0.013], [0.275, 0.004]], 5);
  sail(m, -0.1, [0, 0.24, -0.43], [0, 0.86, 0.13], [0, 0.2, 0.16], fine ? [SAIL, SAIL, SAIL, STRIPE] : [SAIL, STRIPE, SAIL, SAIL], fine);
  if (fine) sail(m, 0.17, [0, 0.22, 0.02], [0, 0.6, 0.34], [0, 0.22, 0.36], [SAIL, STRIPE, SAIL, SAIL], false);
  m.style(RED, 2, 2).flag(0, 0.62, -0.1, 0.4, 0.05, [RED], 0.85); // the long pennant
  m.style(WOOD).bar([0, 0.1, 0.5], [0, 0.4, 0.53], 0.011); m.style(RED, 2, 2).flag(0, 0.28, 0.53, 0.2, 0.115, [RED], 0.12);
  if (fine) for (const s of [-1, 1]) for (const z of [-0.3, 0.02, 0.26]) m.style(WOOD).bar([s * 0.09, 0.1, z], [s * 0.095, 0.21, z], 0.006).style(RED, 2, 2).flag(s * 0.095, 0.165, z, 0.07, 0.045, [RED], 0.4);
  return m;
}

/** A boat near enough to look into: planked sides, ribs, benches, oars. Its people are drawn as men (crowd.js, `afloat`). */
export function hull() {
  const m = new Mesh(), S = 12, ease = (k) => k * k * (3 - 2 * k), TAR = hex('#5d4532');
  const half = (k) => 0.172 * Math.min(1, ease(Math.min(1, k * 2.6 + 0.02))) * (1 - 0.34 * Math.max(0, (k - 0.7) / 0.3) ** 2), top = (k) => 0.165 + 0.13 * (1 - k) ** 4 + 0.05 * k ** 6, keel = (k) => -0.04 + 0.1 * (1 - k) ** 6;
  const PLANKS = [[0, 0.3, TAR], [0.3, 0.62, WOOD], [0.62, 0.86, hex('#9a7049')], [0.86, 1, null]];
  const skin = (k, v, s, inset = 0) => [s * (half(k) - inset) * (0.42 + 0.58 * Math.sin(v * Math.PI * 0.5) ** 0.8), keel(k) + (top(k) - keel(k)) * v, -0.62 + k * 1.2];
  const both = (s, p, q, r, t) => (s > 0 ? m.quad(p, q, r, t) : m.quad(t, r, q, p));
  for (let i = 0; i < S; i++) for (const s of [-1, 1]) {
    const a = i / S, b = (i + 1) / S;
    for (const [lo, hi, colour] of PLANKS) {
      if (colour) m.style(colour); else m.style(RED, 2);
      both(s, skin(b, hi, s), skin(a, hi, s), skin(a, lo, s), skin(b, lo, s)); m.style(hi < 0.7 ? TAR : PLANK2); both(-s, skin(b, hi, s, 0.012), skin(a, hi, s, 0.012), skin(a, lo, s, 0.012), skin(b, lo, s, 0.012));
    }
    m.style(PLANK); const e = (k) => { const p = skin(k, 1, s); return [p[0], p[1] + 0.006, p[2]]; }; m.bar(e(a), e(b), 0.03, 0.022);
    if (i > 1 && i < S - 1) m.style(PLANK2).bar(skin(a, 0.15, s, 0.016), skin(a, 0.98, s, 0.016), 0.018, 0.02);
  }
  const back = [-1, 1].map((s) => [skin(1, 1, s), skin(1, 0, s)]); m.style(WOOD).quad(back[0][1], back[1][1], back[1][0], back[0][0]).quad(back[0][0], back[1][0], back[1][1], back[0][1]);
  m.style(PLANK).bar([0, keel(0) - 0.02, -0.6], [0, top(0) + 0.09, -0.655], 0.035, 0.03);
  for (let i = 1; i < S; i++) { const a = i / S, b = Math.min(1, (i + 0.94) / S), w = half(a) * 0.72, u = half(b) * 0.72; m.style(i % 2 ? PLANK2 : TAR).quad([-w, 0.035, -0.62 + a * 1.2], [-u, 0.035, -0.62 + b * 1.2], [u, 0.035, -0.62 + b * 1.2], [w, 0.035, -0.62 + a * 1.2]); }
  for (const k of ROWS) {
    m.style(PLANK).bar([-0.155, 0.118, k + 0.07], [0.155, 0.118, k + 0.07], 0.06, 0.018);
    for (const s of [-1, 1]) {
      const at = (x, y, z) => [s * x, y, z]; m.style(DARK).bar(at(0.166, 0.17, k), at(0.168, 0.21, k), 0.012);
      const oar = (x0, y0, x1, y1, w0, w1, a0, a1, colour) => { m.style(colour, 0, 1); for (const o of [-1, 1]) { const p = [at(x0, y0 + o * 0.004, k - w0), at(x1, y1 + o * 0.004, k - w1), at(x1, y1 + o * 0.004, k + w1), at(x0, y0 + o * 0.004, k + w0)]; if (o * s > 0) m.quad(p[3], p[2], p[1], p[0], [a0, a1, a1, a0]); else m.quad(p[0], p[1], p[2], p[3], [a0, a1, a1, a0]); } };
      oar(0.04, 0.235, 0.5, 0.045, 0.008, 0.008, 0.1, 0.85, LINEN); oar(0.5, 0.045, 0.66, -0.02, 0.012, 0.03, 0.85, 1, PLANK);
    }
  }
  return m;
}
/** Where the rowers' benches are along a boat, in boat lengths from its middle. */
export const ROWS = [-0.2, 0.05, 0.3];

/** crew: 0 empty, 1 rowers only, 2 packed with soldiers. */
export function boat(crew) {
  const m = new Mesh(), half = [0.015, 0.13, 0.17, 0.165, 0.1], z = [-0.62, -0.32, -0.02, 0.28, 0.56];
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const f = (p, q, r, t) => (s > 0 ? m.quad(p, q, r, t) : m.quad(t, r, q, p)), top = (k) => (k ? (k === 4 ? 0.2 : 0.17) : 0.27);
    m.style(WOOD); f([s * half[i + 1], top(i + 1), z[i + 1]], [s * half[i], top(i), z[i]], [s * half[i] * 0.55, -0.03, z[i]], [s * half[i + 1] * 0.55, -0.03, z[i + 1]]);
    m.style(RED, 2); f([s * half[i + 1] * 1.05, top(i + 1) + 0.02, z[i + 1]], [s * half[i] * 1.05, top(i) + 0.02, z[i]], [s * half[i] * 1.02, top(i) - 0.02, z[i]], [s * half[i + 1] * 1.02, top(i + 1) - 0.02, z[i + 1]]);
  }
  m.style(DARK); for (let i = 0; i < 4; i++) m.quad([-half[i], 0.09, z[i]], [-half[i + 1], 0.09, z[i + 1]], [half[i + 1], 0.09, z[i + 1]], [half[i], 0.09, z[i]]);
  for (const k of [-0.18, 0.04, 0.26]) for (const s of [-1, 1]) {
    m.style(LINEN, 0, 1).quad([s * 0.08, 0.24, k - 0.01], [s * 0.6, 0.0, k - 0.026], [s * 0.6, 0.0, k + 0.026], [s * 0.08, 0.24, k + 0.01], [0.1, 1, 1, 0.1]);
    if (crew) { m.style(SKIN, 0, 6, 1.4).turned(s * 0.075, k + 0.05, [[0.1, 0.045], [0.3, 0.055], [0.36, 0.02]], 5); m.style(CREAM, 0, 6, 1.4).turned(s * 0.075, k + 0.05, [[0.36, 0.034], [0.43, 0.04], [0.47, 0.012]], 5); }
  }
  if (crew > 1) for (const [x, y] of [[0, -0.42], [-0.06, -0.3], [0.07, -0.28], [0, -0.1], [-0.02, 0.14], [0.05, 0.42], [-0.06, 0.44]]) {
    m.style(RED, 1).turned(x, y, [[0.1, 0.07], [0.44, 0.062], [0.5, 0.025]], 5); m.style(SKIN).turned(x, y, [[0.5, 0.036], [0.57, 0.036]], 5); m.style(CREAM).turned(x, y, [[0.57, 0.042], [0.72, 0.045], [0.75, 0.02]], 5); m.style(WOOD).bar([x + 0.07, 0.2, y], [x + 0.1, 0.85, y - 0.05], 0.014);
  }
  if (crew > 1) m.style(WOOD).bar([0, 0.1, 0.52], [0, 1.0, 0.54], 0.016).style(RED, 2, 2).flag(0, 0.72, 0.54, 0.34, 0.24, [RED], 0.5);
  return m;
}

// The mark a moving hull leaves: two lines of broken foam opening from the bow, and the churn astern. Lies on the water.
export function wake() {
  const m = new Mesh();
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
    const a = i / 9, b = a + 0.085, x = (k) => s * (0.05 + k * 0.5), z = (k) => -0.38 + k * 2.1, w = 0.03 * (1 - a * 0.75);
    m.style(CREAM, 0, 7, a).quad([x(a), 0, z(a)], [x(b), 0, z(b)], [x(b) - s * w, 0, z(b) + w], [x(a) - s * w * 1.4, 0, z(a) + w]);
  }
  for (let i = 0; i < 11; i++) { const a = i / 11, z = 0.5 + a * 1.5, w = 0.055 + a * 0.05, o = i % 2 ? 0.035 : -0.035; m.style(CREAM, 0, 7, a).quad([o - w, 0, z], [o + w, 0, z + 0.03], [o + w * 0.7, 0, z + 0.055], [o - w * 0.8, 0, z + 0.03]); }
  return m;
}
// A gull: two bent wings that beat (move 8, aux is how far out along the wing).
export function gull() {
  const m = new Mesh().style(CREAM).bar([0, 0, -0.18], [0, 0, 0.2], 0.09, 0.08, 0.4);
  for (const s of [-1, 1]) m.style(CREAM, 0, 8).quad([0, 0.03, -0.1], [s * 0.34, 0.06, -0.14], [s * 0.34, 0.05, 0.02], [0, 0.02, 0.1], [0, 0.5, 0.5, 0]).style(DARK, 0, 8).tri([s * 0.34, 0.06, -0.14], [s * 0.72, 0.03, 0.02], [s * 0.34, 0.05, 0.02], [0.5, 1, 0.5]);
  return m;
}
