// The men nearest the reader, drawn round: the same joints as men.js, so they march, load and fall the same way, with a real coat,
// straps and pack, hands and a head. Faces, buttons and the folds of the cloth are drawn on by strokes.js, not built.
// Kit of 1863 as in men.js: Union forage cap, sack coat, belt with an oval plate, cartridge-box sling, haversack, knapsack and blanket;
// Confederate slouch hat, short jacket, blanket roll across the body, haversack and canteen.
import { JOINT, BADGE, maker } from './men.js';

const SKIN = '#dfae8a', FAIR = '#e3b594', WOOD = '#7a5233', STEEL = '#cfd3d2', BLACK = '#2e2826', WHITE = '#f3ecda', BRASS = '#c79a48', RED = '#b23a2c';

export const SEAT = [0.53, 0.06]; // how far up and back a mounted man sits from where he would stand; strokes.js knows it too

// Rings round the trunk, foot to neck: height, half width, half depth. The straps are laid on these too.
const SACK = [[0.36, 0.152, 0.136], [0.42, 0.14, 0.114], [0.5, 0.121, 0.092], [0.58, 0.124, 0.093], [0.68, 0.142, 0.1], [0.75, 0.151, 0.099], [0.795, 0.138, 0.087], [0.825, 0.092, 0.068], [0.845, 0.05, 0.05]];
const JACKET = [[0.47, 0.126, 0.097], ...SACK.slice(2)];
const FROCK = [[0.26, 0.172, 0.168], [0.36, 0.156, 0.142], ...SACK.slice(1)];
const girth = (y) => { let i = 0; while (i < SACK.length - 2 && SACK[i + 1][0] < y) i++; const a = SACK[i], b = SACK[i + 1], k = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };

function shaper() {
  const m = maker(), hyp = Math.hypot;
  const unit = (v) => { const l = hyp(...v) || 1; return v.map((q) => q / l); };
  // A skin over rings of points: neighbours share a normal, so the crayon shades it round.
  m.skin = (rings, colour, j, { cap = false, foot = false } = {}) => {
    const n = rings[0].length, R = rings.length, at = (r, k) => rings[r][((k % n) + n) % n];
    const normal = (r, k) => {
      const a = at(r, k - 1), b = at(r, k + 1), c = at(Math.max(0, r - 1), k), d = at(Math.min(R - 1, r + 1), k);
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
      return unit([v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]]);
    };
    const N = rings.map((ring, r) => ring.map((p, k) => normal(r, k)));
    // Outward is away from the middle of the ring, whichever way round the points were given.
    const mid = [0, 1, 2].map((q) => rings[R >> 1].reduce((s, p) => s + p[q], 0) / n), probe = at(R >> 1, 0), away = N[R >> 1][0].reduce((s, q, i) => s + q * (probe[i] - mid[i]), 0) < 0 ? -1 : 1;
    if (away < 0) for (const ring of N) for (const q of ring) { q[0] = -q[0]; q[1] = -q[1]; q[2] = -q[2]; }
    const nn = (r, k) => N[r][k % n];
    for (let r = 0; r < R - 1; r++) for (let k = 0; k < n; k++) m.face(at(r, k), at(r, k + 1), at(r + 1, k + 1), nn(r, k), nn(r, k + 1), nn(r + 1, k + 1), colour, j).face(at(r, k), at(r + 1, k + 1), at(r + 1, k), nn(r, k), nn(r + 1, k + 1), nn(r + 1, k), colour, j);
    const lid = (r, towards) => { const c = [0, 1, 2].map((q) => rings[r].reduce((s, p) => s + p[q], 0) / n), o = [0, 1, 2].map((q) => rings[towards].reduce((s, p) => s + p[q], 0) / n), up = unit(c.map((q, i) => q - o[i])); for (let k = 0; k < n; k++) m.face(c, at(r, k), at(r, k + 1), up, up, up, colour, j); };
    if (cap) lid(R - 1, R - 2); if (foot) lid(0, 1);
    return m;
  };
  // Rings [x, y, z, half width, half depth] along y; `square` pulls the round towards a box.
  m.round = (rings, sides, colour, j, opts = {}) => {
    const e = opts.square || 1, pull = (q) => Math.sign(q) * Math.abs(q) ** e;
    return m.skin(rings.map(([x, y, z, w, d]) => Array.from({ length: sides }, (_, k) => { const a = ((k + 0.5) / sides) * Math.PI * 2; return [x + pull(Math.cos(a)) * w, y, z + pull(Math.sin(a)) * d]; })), colour, j, opts);
  };
  // A pipe through points [x, y, z, r]: blanket rolls, straps in the round, a sabre, a barrel.
  m.pipe = (points, sides, colour, j, opts = {}) => {
    const rings = points.map((p, i) => {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], t = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      const s = unit(Math.abs(t[1]) > 0.9 ? [t[1], -t[0], 0] : [t[2], 0, -t[0]]), u = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]];
      return Array.from({ length: sides }, (_, k) => { const q = ((k + 0.5) / sides) * Math.PI * 2, c = Math.cos(q) * p[3], d = Math.sin(q) * (p[4] ?? p[3]); return [0, 1, 2].map((i) => p[i] + s[i] * c + u[i] * d); });
    });
    return m.skin(rings, colour, j, opts);
  };
  // A strap laid on the trunk from one shoulder to the other hip, `side` -1 in front and 1 behind.
  m.strap = ([x0, y0], [x1, y1], width, colour, side, lift = 0.006) => {
    const S = 6, on = (x, y) => { const [w, d] = girth(y); return [x, y, side * (d + lift) * Math.sqrt(Math.max(0.02, 1 - (x / (w + lift)) ** 2))]; }, l = hyp(x1 - x0, y1 - y0), px = (-(y1 - y0) / l) * width * 0.5, py = ((x1 - x0) / l) * width * 0.5;
    for (let i = 0; i < S; i++) { const p = (k, e) => { const u = (i + k) / S; return on(x0 + (x1 - x0) * u + px * e, y0 + (y1 - y0) * u + py * e); }, a = p(0, -1), b = p(1, -1), c = p(1, 1), d = p(0, 1); m.quad(a, b, c, d, unit([a[0] * 5, 0.2, side]), colour, 0); }
    return m;
  };
  m.box = (x, y, z, w, h, d, colour, j) => m.round([[x, y - h / 2, z, w * 0.46, d * 0.46], [x, y - h * 0.46, z, w / 2, d / 2], [x, y + h * 0.46, z, w / 2, d / 2], [x, y + h / 2, z, w * 0.46, d * 0.46]], 8, colour, j, { square: 0.3, cap: true, foot: true });
  return m;
}

function cap(m, o) {
  const J = JOINT.head;
  // The forage cap: a leather band, a tall crown that has slumped forward, and a visor.
  m.round([[0, 0.95, 0.002, 0.0635, 0.0715], [0, 0.972, 0.001, 0.0645, 0.0725]], 14, BLACK, J)
    .round([[0, 0.97, 0.001, 0.0635, 0.0715], [0, 1.0, -0.002, 0.062, 0.069], [0, 1.03, -0.012, 0.056, 0.06], [0, 1.045, -0.022, 0.05, 0.052], [0, 1.049, -0.024, 0.044, 0.046]], 14, o.hat, J, { cap: true });
  const S = 8, rim = (a, r, y) => [Math.sin(a) * r * 0.9, y, -Math.cos(a) * r];
  for (let i = 0; i < S; i++) {
    const a = (i / S - 0.5) * 2.3, b = ((i + 1) / S - 0.5) * 2.3, out = (q) => 0.072 + 0.046 * Math.cos(q * 1.25) ** 0.6, low = (q) => 0.952 - 0.016 * Math.cos(q);
    m.quad(rim(a, 0.07, 0.956), rim(b, 0.07, 0.956), rim(b, out(b), low(b)), rim(a, out(a), low(a)), [0, 1, -0.4], BLACK, J);
  }
}
function slouch(m, o) {
  const J = JOINT.head, n = 16, ring = (r, y, wave) => Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) / n) * Math.PI * 2; return [Math.cos(a) * r, y + wave * Math.cos(a * 2) - 0.4 * wave * Math.max(0, -Math.sin(a)), Math.sin(a) * r * 1.06]; });
  m.skin([ring(0.128, 0.953, 0.016), ring(0.1, 0.956, 0.01), ring(0.062, 0.962, 0)], o.hat, J).skin([ring(0.128, 0.953, 0.016), ring(0.128, 0.948, 0.016), ring(0.06, 0.955, 0)], o.hat, J);
  m.round([[0, 0.958, 0, 0.0655, 0.0725], [0, 0.976, 0, 0.0645, 0.0715]], 14, BLACK, J)
    .round([[0, 0.974, 0, 0.0635, 0.0705], [0, 1.02, 0, 0.058, 0.064], [0, 1.048, 0.002, 0.05, 0.057], [0, 1.056, 0.004, 0.038, 0.046], [0, 1.044, 0.004, 0.018, 0.03]], 14, o.hat, J, { cap: true });
}

// A white day cap, gathered behind, over hair in a knot.
function bonnet(m, o) {
  m.round([[0, 0.925, 0.022, 0.066, 0.058], [0, 0.955, 0.012, 0.07, 0.074], [0, 0.985, 0.01, 0.062, 0.066], [0, 1.005, 0.014, 0.036, 0.04]], 12, o.hat, JOINT.head, { cap: true }).pipe([[0, 0.9, 0.06, 0.02], [0, 0.915, 0.078, 0.03], [0, 0.93, 0.09, 0.018]], 8, o.hat, JOINT.head, { cap: true, foot: true });
}

function head(m, o, skin = SKIN) {
  const J = JOINT.head;
  m.round([[0, 0.82, 0.006, 0.036, 0.038], [0, 0.85, 0.004, 0.036, 0.04], [0, 0.856, -0.008, 0.036, 0.046], [0, 0.868, -0.008, 0.046, 0.058], [0, 0.888, -0.005, 0.054, 0.065], [0, 0.91, -0.002, 0.0585, 0.068], [0, 0.935, 0, 0.061, 0.069], [0, 0.965, 0, 0.061, 0.069]], 14, skin, J);
  // Nose and ears.
  const tip = [0, 0.9035, -0.089], top = [0, 0.929, -0.067];
  for (const s of [-1, 1]) {
    m.tri(top, tip, [s * 0.0125, 0.9, -0.066], [s * 0.8, 0.25, -0.6], skin, J).tri(tip, [0, 0.8975, -0.066], [s * 0.0125, 0.9, -0.066], [0, -1, -0.3], skin, J);
    m.round([[s * 0.062, 0.898, 0.008, 0.004, 0.006], [s * 0.066, 0.908, 0.01, 0.006, 0.011], [s * 0.067, 0.922, 0.012, 0.006, 0.013], [s * 0.063, 0.931, 0.012, 0.004, 0.008]], 6, skin, J, { cap: true });
  }
  if (o.kepi) cap(m, o); else if (skin === FAIR) bonnet(m, o); else slouch(m, o);
}

function musket(m) {
  const J = JOINT.musket;
  m.pipe([[0, -0.3, 0.036, 0.013, 0.042], [0, -0.285, 0.034, 0.015, 0.042], [0, -0.17, 0.018, 0.014, 0.03], [0, -0.08, 0.004, 0.012, 0.018], [0, 0, 0, 0.014, 0.018], [0, 0.12, 0, 0.012, 0.014], [0, 0.42, 0, 0.0095, 0.011]], 6, WOOD, J, { cap: true, foot: true });
  m.pipe([[0, -0.03, -0.014, 0.011], [0, 0.2, -0.013, 0.0095], [0, 0.62, -0.012, 0.008]], 5, '#9aa0a2', J, { cap: true });
  for (const y of [0.1, 0.25, 0.4]) m.pipe([[0, y, -0.004, 0.0145, 0.019], [0, y + 0.018, -0.004, 0.014, 0.0185]], 6, STEEL, J);
  m.pipe([[0.014, -0.035, -0.002, 0.004, 0.011], [0.014, 0.035, -0.004, 0.004, 0.01]], 6, '#9aa0a2', J, { cap: true, foot: true }).pipe([[0.018, -0.01, -0.012, 0.004], [0.018, 0.004, -0.032, 0.004], [0.016, 0.014, -0.034, 0.003]], 4, '#8a8f90', J);
  m.pipe([[0, -0.07, 0.018, 0.003], [0, -0.05, 0.036, 0.003], [0, -0.02, 0.036, 0.003], [0, 0, 0.018, 0.003]], 4, BRASS, J);
  m.pipe([[0, 0.585, -0.012, 0.0125], [0, 0.625, -0.012, 0.0125]], 6, STEEL, J).pipe([[0.012, 0.61, -0.012, 0.005], [0.018, 0.65, -0.012, 0.0085, 0.005], [0.017, 0.8, -0.012, 0.0065, 0.004], [0.016, 0.88, -0.012, 0.001]], 4, '#f1f4f3', J);
  m.pipe([[0, 0, 0, 0.005], [0, 0.5, 0, 0.005]], 5, STEEL, JOINT.rod);
}

// The colours of the nearest regiment: thirteen stripes and thirty-four stars, as carried until 4 July 1863. The other side's is plain red cloth.
function colours(m, side) {
  m.pipe([[0.1, 0.36, -0.18, 0.013], [0.1, 1.95, -0.18, 0.011]], 8, WOOD, 0).pipe([[0.1, 1.94, -0.18, 0.02], [0.1, 1.965, -0.18, 0.024, 0.01], [0.1, 2.06, -0.18, 0.002]], 6, BRASS, 0);
  const W = 16, H = 13, w = 0.92, h = 0.7, at = (i, k, x = 0) => [0.1 + x, 1.22 + (k / H) * h, -0.17 + (i / W) * w];
  for (let i = 0; i < W; i++) for (let k = 0; k < H; k++) m.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), [1, 0, 0], side !== 'union' ? (k % 5 === 2 ? '#a93628' : RED) : i < 7 && k > 5 ? '#2f4f86' : k % 2 ? '#f1e8d2' : RED, JOINT.cloth);
  if (side === 'union') [7, 7, 6, 7, 7].forEach((n, r) => { for (let q = 0; q < n; q++) for (const x of [-0.003, 0.003]) { const i = 0.55 + (q + (7 - n) / 2) * 0.98, k = 6.75 + r * 1.36, e = 0.26, f = 0.36; m.quad(at(i - e, k, x), at(i, k - f, x), at(i + e, k, x), at(i, k + f, x), [1, 0, 0], '#f1e8d2', JOINT.cloth); } });
}

/** One man of the front ranks. role: 'rank', 'officer', 'drum', 'flag', and 'town' or 'woman' for the people who live there, as in men.js. */
export function nearMan(o, role) {
  const m = shaper(), union = o.kepi, J = JOINT, officer = role === 'officer', woman = role === 'woman', local = woman || role === 'town', trunk = woman ? JACKET : officer || local ? FROCK : union ? SACK : JACKET;
  for (const s of [-1, 1]) {
    const L = s < 0 ? 0 : 1;
    m.round([[s * 0.058, 0.5, 0, 0.054, 0.062], [s * 0.067, 0.42, 0, 0.062, 0.072], [s * 0.069, 0.34, -0.002, 0.058, 0.066], [s * 0.068, 0.275, -0.004, 0.051, 0.057], [s * 0.068, 0.245, -0.002, 0.036, 0.042]], 10, o.legs, J.thigh + L);
    m.round([[s * 0.068, 0.3, -0.002, 0.036, 0.042], [s * 0.068, 0.272, -0.002, 0.05, 0.056], [s * 0.067, 0.19, 0.006, 0.047, 0.055], [s * 0.066, 0.1, 0.004, 0.043, 0.05], [s * 0.066, 0.045, 0, 0.049, 0.059]], 10, o.legs, J.shin + L);
    m.pipe([[s * 0.066, 0.026, 0.056, 0.024, 0.022], [s * 0.066, 0.036, 0.034, 0.034, 0.034], [s * 0.067, 0.036, -0.02, 0.036, 0.036], [s * 0.069, 0.026, -0.075, 0.037, 0.026], [s * 0.071, 0.019, -0.112, 0.025, 0.018]], 8, BLACK, J.shin + L, { cap: true, foot: true });
    m.round([[s * 0.135, 0.815, 0, 0.018, 0.03], [s * 0.15, 0.803, 0, 0.042, 0.052], [s * 0.163, 0.775, 0, 0.049, 0.056], [s * 0.174, 0.7, 0, 0.045, 0.05], [s * 0.184, 0.625, 0.004, 0.041, 0.045], [s * 0.185, 0.6, 0.004, 0.026, 0.03]], 9, o.coat, J.arm + L);
    m.round([[s * 0.185, 0.65, 0.004, 0.026, 0.03], [s * 0.185, 0.625, 0.004, 0.041, 0.045], [s * 0.182, 0.55, 0.002, 0.039, 0.043], [s * 0.179, 0.475, 0, 0.034, 0.038], [s * 0.179, 0.462, 0, 0.026, 0.03]], 9, o.coat, J.fore + L);
    if (officer || !(union || local)) m.round([[s * 0.179, 0.465, 0, 0.036, 0.04], [s * 0.18, 0.505, 0, 0.038, 0.042]], 9, officer && !union ? BRASS : union ? BRASS : '#8c8576', J.fore + L);
    // A hand: palm, closed fingers and a thumb to the front.
    m.round([[s * 0.178, 0.468, 0, 0.018, 0.022], [s * 0.178, 0.445, -0.003, 0.02, 0.028], [s * 0.176, 0.415, -0.006, 0.019, 0.029], [s * 0.174, 0.395, -0.008, 0.014, 0.022]], 7, SKIN, J.fore + L, { cap: true })
      .pipe([[s * 0.172, 0.45, -0.024, 0.008], [s * 0.168, 0.425, -0.036, 0.0075], [s * 0.166, 0.41, -0.036, 0.005]], 5, SKIN, J.fore + L, { cap: true });
  }
  if (woman) m.round([[0, 0.025, 0, 0.25, 0.23], [0, 0.06, 0, 0.252, 0.232], [0, 0.25, 0, 0.215, 0.195], [0, 0.42, 0, 0.158, 0.138], [0, 0.505, 0, 0.115, 0.09]], 18, o.legs, 0).round([[0, 0.12, -0.03, 0.17, 0.215], [0, 0.3, -0.02, 0.15, 0.178], [0, 0.5, 0, 0.1, 0.096]], 14, WHITE, 0);
  else if (!union) m.round([[0, 0.4, 0, 0.124, 0.1], [0, 0.49, 0, 0.12, 0.092]], 14, o.legs, 0);
  m.round(trunk.map(([y, w, d]) => [0, y, 0, w, d]), 14, o.coat, 0);
  m.round([[0, 0.832, 0.002, 0.056, 0.056], [0, 0.862, 0.002, 0.047, 0.05]], 12, officer && !union ? BRASS : o.coat, 0); // collar
  if (officer) {
    m.round([[0, 0.478, 0, 0.134, 0.104], [0, 0.5, 0, 0.129, 0.1], [0, 0.535, 0, 0.128, 0.099]], 14, union ? '#a23a34' : '#c9a24a', 0);
    m.pipe([[-0.1, 0.5, -0.07, 0.02, 0.012], [-0.115, 0.42, -0.085, 0.018, 0.012], [-0.115, 0.33, -0.095, 0.026, 0.012]], 6, union ? '#a23a34' : '#c9a24a', 0, { cap: true });
    for (const s of [-1, 1]) m.box(s * 0.112, 0.826, 0, 0.075, 0.012, 0.036, union ? '#d9b75c' : BRASS, 0);
    m.pipe([[-0.15, 0.48, 0.02, 0.012], [-0.17, 0.3, 0.09, 0.012], [-0.18, 0.1, 0.2, 0.009]], 6, '#7c8791', 0, { cap: true });
    // The sabre, drawn, with its curve and guard.
    m.pipe([[0.176, 0.425, 0.03, 0.009], [0.176, 0.42, -0.05, 0.009]], 6, BLACK, J.fore + 1).pipe([[0.176, 0.42, -0.05, 0.005, 0.012], [0.176, 0.408, -0.25, 0.004, 0.011], [0.176, 0.41, -0.45, 0.004, 0.009], [0.176, 0.44, -0.64, 0.001]], 6, '#eef1f0', J.fore + 1);
    m.pipe([[0.176, 0.42, -0.052, 0.006], [0.176, 0.385, -0.04, 0.005], [0.176, 0.38, 0, 0.005], [0.176, 0.41, 0.03, 0.005]], 5, BRASS, J.fore + 1);
  } else if (!local) {
    m.round([[0, 0.488, 0, 0.128, 0.098], [0, 0.518, 0, 0.126, 0.096]], 14, BLACK, 0);
    m.pipe([[0, 0.503, -0.094, 0.021, 0.0135], [0, 0.503, -0.101, 0.019, 0.012]], 8, BRASS, 0, { cap: true }); // the belt plate
  }
  // One of the walking wounded: an arm in a sling, a bandage under the hat, no musket.
  if (role === 'hurt') {
    m.strap([0.06, 0.82], [-0.13, 0.56], 0.03, WHITE, -1, 0.008).strap([0.06, 0.82], [-0.13, 0.62], 0.026, WHITE, 1, 0.006).pipe([[-0.185, 0.64, 0.004, 0.045], [-0.182, 0.55, 0.002, 0.046], [-0.179, 0.47, 0, 0.041]], 9, WHITE, J.fore, { cap: true });
    m.round([[0, 0.94, 0.001, 0.0635, 0.0715], [0, 0.962, 0.001, 0.0635, 0.0715]], 12, WHITE, J.head);
  }
  if (role === 'rank' || role === 'flag') {
    if (union) {
      m.box(0, 0.665, 0.142, 0.215, 0.2, 0.085, o.pack, 0).pipe([[-0.135, 0.795, 0.14, 0.041], [0.135, 0.795, 0.14, 0.041]], 10, o.roll, 0, { cap: true, foot: true });
      for (const s of [-1, 1]) {
        m.pipe([[s * 0.07, 0.795, 0.14, 0.0425], [s * 0.088, 0.795, 0.14, 0.0425]], 10, BLACK, 0).pipe([[s * 0.079, 0.75, 0.187, 0.009, 0.004], [s * 0.079, 0.57, 0.187, 0.009, 0.004]], 4, BLACK, 0);
        m.strap([s * 0.088, 0.808], [s * 0.104, 0.6], 0.02, BLACK, -1);
      }
    } else {
      // The blanket roll, left shoulder to right hip, round the body and tied at the hip.
      const loop = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 2, u = 0.5 - 0.5 * Math.cos(a), y = 0.825 - 0.33 * u, [w, d] = girth(y), x = -0.115 + 0.255 * u; return [x, y, -Math.sin(a) * (d + 0.03), 0.036]; });
      m.pipe(loop, 8, o.roll, 0);
      for (const i of [2, 9]) m.pipe([0, 1].map((k) => { const p = loop[i], q = loop[i + 1]; return [p[0] + (q[0] - p[0]) * k * 0.25, p[1] + (q[1] - p[1]) * k * 0.25, p[2] + (q[2] - p[2]) * k * 0.25, 0.038]; }), 8, BLACK, 0);
    }
    if (role === 'rank') {
      m.strap([-0.1, 0.8], [0.115, 0.53], 0.022, BLACK, -1).strap([-0.1, 0.8], [0.115, 0.53], 0.022, BLACK, 1, union ? 0.004 : 0.006);
      if (union) m.pipe([[0.004, 0.67, -0.1, 0.0155], [0.004, 0.67, -0.108, 0.014]], 8, BRASS, 0, { cap: true }); // the round plate on the sling
      m.box(0.128, 0.455, 0.062, 0.05, 0.085, 0.09, BLACK, 0).box(0.07, 0.49, -0.098, 0.035, 0.036, 0.02, BLACK, 0); // cartridge box, cap pouch
      m.pipe([[-0.125, 0.5, 0.07, 0.011], [-0.14, 0.3, 0.1, 0.006]], 6, BLACK, 0, { cap: true }); // the bayonet's scabbard
    }
    m.strap([0.095, 0.805], [-0.12, 0.52], 0.018, WHITE, -1, 0.008).strap([0.095, 0.805], [-0.12, 0.52], 0.018, WHITE, 1, 0.004);
    m.box(-0.148, 0.415, 0.008, 0.04, 0.11, 0.12, union ? '#3d3732' : '#d8cfb8', 0); // haversack
    m.pipe([[-0.166, 0.445, 0.04, 0.045], [-0.176, 0.445, 0.042, 0.048], [-0.192, 0.445, 0.044, 0.04]], 10, union ? '#7c8791' : '#8b6b48', 0, { cap: true, foot: true }).pipe([[-0.18, 0.488, 0.042, 0.007], [-0.18, 0.505, 0.042, 0.007]], 6, BLACK, 0, { cap: true }); // canteen
  }
  if (role === 'rank') musket(m);
  if (role === 'drum') {
    const body = union ? '#2f5788' : '#8a5a3a', x = 0.02, z = -0.215;
    m.round([[x, 0.345, z, 0.122, 0.122], [x, 0.535, z, 0.122, 0.122]], 18, body, 0).round([[x, 0.33, z, 0.128, 0.128], [x, 0.355, z, 0.128, 0.128]], 18, RED, 0).round([[x, 0.525, z, 0.128, 0.128], [x, 0.55, z, 0.128, 0.128]], 18, RED, 0).round([[x, 0.54, z, 0.12, 0.12], [x, 0.546, z, 0.12, 0.12]], 18, WHITE, 0, { cap: true });
    for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.2832, b = ((k + (k % 2 ? 1 : 1)) / 12) * 6.2832, p = (q, y) => [x + Math.cos(q) * 0.126, y, z + Math.sin(q) * 0.126, 0.0035]; m.pipe([p(a, k % 2 ? 0.35 : 0.53), p(b, k % 2 ? 0.53 : 0.35)], 4, WHITE, 0); } // the ropes
    m.strap([0.095, 0.805], [-0.03, 0.54], 0.028, WHITE, -1, 0.008);
    for (const s of [-1, 1]) m.pipe([[s * 0.176, 0.42, 0.03, 0.007], [s * 0.1, 0.43, -0.21, 0.005], [s * 0.098, 0.43, -0.222, 0.008]], 6, WOOD, J.fore + (s < 0 ? 0 : 1), { cap: true });
  }
  if (role === 'flag') colours(m, union ? 'union' : 'confederate');
  head(m, o, woman ? FAIR : SKIN);
  if (union && !officer) m.quad([-0.022, 1.0505, -0.045], [0.022, 1.0505, -0.045], [0.022, 1.0515, -0.005], [-0.022, 1.0515, -0.005], [0, 1, 0], BADGE, J.head); // the corps badge
  return m.v;
}

/** A horse near the reader, saddled and bridled, with a trooper up when `o` is given. The joints are those of men.js. */
export function nearHorse(hide, o) {
  const m = shaper(), dark = '#2c2420', H = JOINT.horse, N = JOINT.neck, strap = '#3a2c24';
  const ribs = (rings, sides, colour, j, opts) => m.skin(rings.map(([x, y, z, w, h]) => Array.from({ length: sides }, (_, k) => { const a = ((k + 0.5) / sides) * Math.PI * 2, s = Math.sin(a); return [x + Math.cos(a) * w * (s < 0 ? 1 : 1 - 0.18 * s), y + s * h, z]; })), colour, j, opts);
  // Rump, quarters, the belly tucked up behind, a deep girth, shoulder and breast.
  ribs([[0, 0.83, 0.6, 0.03, 0.04], [0, 0.82, 0.57, 0.1, 0.11], [0, 0.815, 0.48, 0.155, 0.165], [0, 0.805, 0.34, 0.178, 0.18], [0, 0.785, 0.16, 0.168, 0.168], [0, 0.765, -0.04, 0.17, 0.182], [0, 0.765, -0.22, 0.165, 0.2], [0, 0.79, -0.36, 0.148, 0.195], [0, 0.82, -0.46, 0.11, 0.155], [0, 0.84, -0.52, 0.05, 0.08]], 14, hide, H, { cap: true, foot: true });
  // The neck, deep at the shoulder and arched to the poll; a long head, cheek, face and muzzle.
  m.pipe([[0, 0.84, -0.34, 0.1, 0.17], [0, 0.96, -0.46, 0.08, 0.145], [0, 1.09, -0.555, 0.064, 0.115], [0, 1.2, -0.62, 0.055, 0.09], [0, 1.27, -0.66, 0.045, 0.07]], 12, hide, N, { cap: true });
  m.pipe([[0, 1.29, -0.635, 0.035, 0.04], [0, 1.265, -0.69, 0.054, 0.075], [0, 1.215, -0.76, 0.053, 0.078], [0, 1.15, -0.835, 0.041, 0.058], [0, 1.085, -0.905, 0.035, 0.045]], 12, hide, N, { foot: true });
  m.pipe([[0, 1.09, -0.9, 0.035, 0.045], [0, 1.045, -0.95, 0.038, 0.043], [0, 1.015, -0.975, 0.032, 0.034]], 10, dark, N, { cap: true });
  for (const s of [-1, 1]) {
    m.pipe([[s * 0.032, 1.29, -0.655, 0.018, 0.012], [s * 0.04, 1.33, -0.662, 0.019, 0.01], [s * 0.042, 1.385, -0.672, 0.002]], 6, hide, N);
    m.pipe([[s * 0.046, 1.235, -0.765, 0.013, 0.011], [s * 0.054, 1.235, -0.767, 0.009, 0.008]], 7, '#171210', N, { cap: true });                                  // the eye
    m.pipe([[s * 0.05, 1.31, -0.645, 0.006], [s * 0.058, 1.23, -0.72, 0.006], [s * 0.044, 1.085, -0.88, 0.006]], 4, strap, N);                                      // cheek strap
    m.pipe([[s * 0.044, 1.085, -0.885, 0.0055], [s * 0.1, 1.03, -0.62, 0.005], [s * 0.05, 1.08, -0.25, 0.005]], 4, strap, N);                                       // rein
  }
  m.pipe([[0, 1.15, -0.885, 0.006], [0.043, 1.125, -0.86, 0.006], [0, 1.07, -0.835, 0.006], [-0.043, 1.125, -0.86, 0.006], [0, 1.15, -0.885, 0.006]], 4, strap, N);
  m.pipe([[0, 1.0, -0.3, 0.014, 0.04], [0, 1.12, -0.42, 0.02, 0.055], [0, 1.25, -0.525, 0.02, 0.05], [0, 1.335, -0.61, 0.018, 0.036], [0, 1.3, -0.69, 0.016, 0.018], [0, 1.24, -0.735, 0.006]], 7, dark, N, { cap: true, foot: true }); // mane and forelock
  m.pipe([[0, 0.9, 0.55, 0.025], [0, 0.84, 0.62, 0.038], [0, 0.62, 0.675, 0.05], [0, 0.4, 0.69, 0.042], [0, 0.24, 0.7, 0.01]], 8, dark, JOINT.tail);
  [[-1, -0.33], [1, -0.33], [-1, 0.42], [1, 0.42]].forEach(([s, z], i) => {
    const x = s * 0.098, J = JOINT.leg + i;
    const up = i > 1 ? [[x, 0.86, z, 0.055, 0.12], [x, 0.74, z, 0.075, 0.14], [x, 0.6, z + 0.005, 0.056, 0.095], [x, 0.49, z + 0.045, 0.036, 0.055], [x, 0.41, z + 0.075, 0.034, 0.05], [x, 0.36, z + 0.068, 0.027, 0.036]]
      : [[x, 0.84, z, 0.055, 0.1], [x, 0.72, z, 0.066, 0.098], [x, 0.58, z - 0.005, 0.047, 0.062], [x, 0.46, z - 0.012, 0.036, 0.043], [x, 0.4, z - 0.018, 0.038, 0.043], [x, 0.35, z - 0.012, 0.028, 0.032]];
    const last = up[5], foot = i > 1 ? z + 0.03 : z - 0.02;
    m.round(up, 10, hide, J).round([[x, 0.37, last[2], 0.028, 0.034], [x, 0.2, foot + 0.012, 0.022, 0.026], [x, 0.12, foot + 0.008, 0.029, 0.034], [x, 0.07, foot - 0.008, 0.026, 0.029], [x, 0.055, foot - 0.012, 0.034, 0.04], [x, 0, foot - 0.024, 0.043, 0.052]], 8, dark, J, { cap: true });
  });
  ribs([[0, 0.8, 0.27, 0.183, 0.19], [0, 0.785, 0.1, 0.18, 0.187], [0, 0.78, -0.13, 0.181, 0.2]], 14, o ? '#27466f' : '#8f8a80', H);                                 // blanket
  ribs([[0, 0.785, -0.02, 0.186, 0.196], [0, 0.782, -0.06, 0.186, 0.2]], 14, strap, H);                                                                               // girth
  m.pipe([[0, 1.02, 0.2, 0.075, 0.022], [0, 0.985, 0.12, 0.1, 0.03], [0, 0.97, 0.02, 0.095, 0.03], [0, 1.0, -0.08, 0.05, 0.03], [0, 1.045, -0.13, 0.02, 0.02]], 10, '#6a4a33', H, { cap: true, foot: true }); // a McClellan saddle, high before and behind
  if (!o) return m.v;
  m.pipe([[-0.16, 1.0, 0.27, 0.05], [0.16, 1.0, 0.27, 0.05]], 10, o.roll, H, { cap: true, foot: true });
  for (const s of [-1, 1]) {
    m.pipe([[s * 0.06, 1.0, 0.09, 0.07, 0.07], [s * 0.15, 0.97, -0.01, 0.065, 0.068], [s * 0.212, 0.885, -0.14, 0.052, 0.054], [s * 0.216, 0.85, -0.13, 0.04, 0.04]], 10, o.legs, H, { cap: true });
    m.round([[s * 0.216, 0.9, -0.125, 0.046, 0.05], [s * 0.222, 0.78, -0.095, 0.044, 0.05], [s * 0.226, 0.63, -0.07, 0.034, 0.038], [s * 0.226, 0.575, -0.07, 0.034, 0.042]], 10, BLACK, H).pipe([[s * 0.226, 0.565, -0.03, 0.026, 0.024], [s * 0.226, 0.558, -0.1, 0.03, 0.022], [s * 0.228, 0.55, -0.17, 0.018, 0.014]], 8, BLACK, H, { cap: true, foot: true });
    m.pipe([[s * 0.222, 0.94, -0.07, 0.004, 0.009], [s * 0.232, 0.6, -0.09, 0.004, 0.009]], 4, strap, H).pipe([[s * 0.19, 0.545, -0.09, 0.008, 0.02], [s * 0.262, 0.545, -0.09, 0.008, 0.02]], 5, WOOD, H);
  }
  seated(m, o, 1.25);
  return m.v;
}

// The foot soldier from the hips up, for a saddle or a wagon seat, his hands brought forward to the reins; his head keeps a joint of
// its own so it gets a face.
function seated(m, o, reach) {
  const up = nearMan(o, 'trooper'), bend = (i, y0, a) => { for (const k of [1, 4]) { const base = k === 1 ? y0 : 0, y = up[i + k] - base, z = up[i + k + 1]; up[i + k] = y * Math.cos(a) - z * Math.sin(a) + base; up[i + k + 1] = y * Math.sin(a) + z * Math.cos(a); } };
  for (let i = 0; i < up.length; i += 10) {
    const j = up[i + 9]; if (j > 1 && j < 6) continue;
    if (j === JOINT.fore || j === JOINT.fore + 1) bend(i, 0.62, reach); if (j >= JOINT.arm && j < JOINT.fore + 2) { up[i] *= 0.92; bend(i, 0.79, 0.25); }
    up[i + 1] += SEAT[0]; up[i + 2] += SEAT[1]; up[i + 9] = j === JOINT.head ? JOINT.rider : JOINT.horse; for (let k = 0; k < 10; k++) m.v.push(up[i + k]);
  }
}

/** The man who drives a wagon, sitting, his boots on the board in front of him. */
export function nearDriver(o) {
  const m = shaper(), H = JOINT.horse;
  for (const s of [-1, 1]) {
    m.pipe([[s * 0.06, 1.0, 0.08, 0.068], [s * 0.075, 0.99, -0.06, 0.062], [s * 0.085, 0.975, -0.2, 0.052], [s * 0.085, 0.93, -0.235, 0.044]], 10, o.legs, H, { cap: true });
    m.pipe([[s * 0.085, 0.975, -0.215, 0.044], [s * 0.085, 0.8, -0.26, 0.044], [s * 0.085, 0.66, -0.29, 0.04]], 10, o.legs, H).pipe([[s * 0.085, 0.635, -0.25, 0.026], [s * 0.085, 0.64, -0.31, 0.034, 0.028], [s * 0.087, 0.635, -0.39, 0.02, 0.016]], 8, BLACK, H, { cap: true, foot: true });
  }
  seated(m, o, 1.35);
  return m.v;
}

// A wheel standing at x, z: a wooden rim in an iron tyre, a turned hub, and its spokes.
function spoked(m, x, z, R, spokes, colour, j) {
  const round = (r, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI * 2; return [x, R + Math.sin(a) * r, z + Math.cos(a) * r]; });
  m.pipe(round(R - 0.018, 16).map((p) => [...p, 0.018]), 5, colour, j).pipe(round(R - 0.004, 16).map((p) => [...p, 0.02, 0.006]), 4, '#3a3633', j);
  m.pipe([[x - 0.045, R, z, 0.03], [x - 0.02, R, z, 0.042], [x + 0.02, R, z, 0.042], [x + 0.045, R, z, 0.03]], 8, colour, j, { cap: true, foot: true });
  for (let k = 0; k < spokes; k++) { const c = Math.cos((k / spokes) * Math.PI * 2), s = Math.sin((k / spokes) * Math.PI * 2); m.pipe([[x, R + s * 0.035, z + c * 0.035, 0.0105], [x, R + s * (R - 0.025), z + c * (R - 0.025), 0.009]], 4, colour, j); }
}

/** The twelve-pounder close to: a smooth bronze barrel swelling at the muzzle, on two cheeks and a single trail, with fourteen-spoked wheels. */
export function nearGun() {
  const m = shaper(), K = JOINT.kick, paint = '#6f7a4c', dark = '#5f6a40', iron = '#3a3633';
  for (const s of [-1, 1]) spoked(m, s * 0.29, 0, 0.36, 14, paint, K);
  m.pipe([[-0.29, 0.36, 0, 0.026], [0.29, 0.36, 0, 0.026]], 6, iron, K).round([[0, 0.325, 0, 0.23, 0.045], [0, 0.4, 0, 0.23, 0.045]], 8, paint, K, { square: 0.2, cap: true, foot: true });
  // The barrel, breech to muzzle, with the knob behind, the ring round the breech, and the trunnions it tips on.
  m.pipe([[0, 0.548, 0.43, 0.012], [0, 0.548, 0.415, 0.03], [0, 0.549, 0.385, 0.03], [0, 0.55, 0.365, 0.018], [0, 0.551, 0.345, 0.05], [0, 0.552, 0.32, 0.084], [0, 0.553, 0.29, 0.088], [0, 0.554, 0.28, 0.08], [0, 0.562, 0.08, 0.077], [0, 0.573, -0.2, 0.066], [0, 0.586, -0.56, 0.055], [0, 0.589, -0.63, 0.058], [0, 0.591, -0.68, 0.07], [0, 0.592, -0.705, 0.066], [0, 0.592, -0.71, 0.04]], 14, BRASS, K);
  m.pipe([[0, 0.592, -0.708, 0.041], [0, 0.592, -0.66, 0.036]], 12, BLACK, K, { cap: true }).pipe([[0, 0.592, -0.712, 0.02], [0, 0.592, -0.7125, 0.039]], 12, BLACK, K, { foot: true });
  m.pipe([[-0.14, 0.555, 0, 0.026], [0.14, 0.555, 0, 0.026]], 8, BRASS, K, { cap: true, foot: true });
  for (const s of [-1, 1]) m.skin([[0.1, 0.028], [0.132, 0.028]].map(([x]) => [[s * x, 0.4, -0.17], [s * x, 0.52, -0.15], [s * x, 0.56, -0.05], [s * x, 0.56, 0.06], [s * x, 0.47, 0.22], [s * x, 0.35, 0.42], [s * x, 0.27, 0.4], [s * x, 0.33, 0.1]]), paint, K, { cap: true, foot: true });
  m.pipe([[0, 0.375, 0.04, 0.085, 0.06], [0, 0.29, 0.4, 0.08, 0.06], [0, 0.14, 0.86, 0.062, 0.055], [0, 0.05, 1.08, 0.055, 0.045]], 8, dark, K, { cap: true, foot: true });
  m.pipe([[0, 0.36, 0.27, 0.016], [0, 0.48, 0.27, 0.016]], 6, iron, K).pipe([[0, 0.1, 1.05, 0.013], [0, 0.17, 1.36, 0.017]], 6, WOOD, K, { cap: true }); // elevating screw and handspike
  m.pipe([[-0.055, 0.12, 0.98, 0.008], [-0.03, 0.17, 1.06, 0.008], [0.03, 0.17, 1.06, 0.008], [0.055, 0.12, 0.98, 0.008]], 4, iron, K);
  m.round([[0.18, 0.2, 0.05, 0.045, 0.045], [0.18, 0.31, 0.05, 0.055, 0.055]], 10, '#3f4a3a', K, { cap: true, foot: true }).pipe([[0.13, 0.31, 0.05, 0.005], [0.18, 0.38, 0.03, 0.005], [0.23, 0.31, 0.05, 0.005]], 4, iron, K); // the sponge bucket
  return m.v;
}

/** The limber behind it: two wheels, the ammunition chest with its lid, straps and handles, and the pole. */
export function nearLimber() {
  const m = shaper(), K = JOINT.kick, paint = '#6f7a4c', iron = '#3a3633', box = (x, y, z, w, h, d, c, q = 0.16) => m.round([[x, y - h / 2, z, w / 2, d / 2], [x, y + h / 2, z, w / 2, d / 2]], 8, c, K, { square: q, cap: true, foot: true });
  for (const s of [-1, 1]) spoked(m, s * 0.29, 0, 0.36, 14, paint, K);
  m.pipe([[-0.29, 0.36, 0, 0.026], [0.29, 0.36, 0, 0.026]], 6, iron, K); box(0, 0.4, 0, 0.46, 0.04, 0.4, paint);
  box(0, 0.505, 0.01, 0.46, 0.17, 0.26, paint); box(0, 0.605, 0.01, 0.485, 0.035, 0.285, '#4f5a38'); box(0, 0.41, -0.3, 0.42, 0.025, 0.12, '#8a6a48');
  for (const s of [-1, 1]) { box(s * 0.13, 0.55, 0.156, 0.026, 0.13, 0.012, iron); m.pipe([[s * 0.236, 0.52, -0.05, 0.007], [s * 0.262, 0.5, -0.02, 0.007], [s * 0.262, 0.5, 0.04, 0.007], [s * 0.236, 0.52, 0.07, 0.007]], 4, iron, K); }
  m.pipe([[0, 0.39, 0.2, 0.024], [0, 0.4, -0.3, 0.024], [0, 0.54, -1.5, 0.018]], 6, WOOD, K, { cap: true, foot: true });
  return m.v;
}

/** An army wagon or ambulance: a plank box on four spoked wheels, canvas stretched over five hoops and drawn in at the ends. */
export function nearWagon() {
  const m = shaper(), K = JOINT.kick, wood = '#7d8c96', iron = '#3a3633', canvas = '#f0e8d4', R = 0.27;
  for (const s of [-1, 1]) for (const z of [-0.5, 0.5]) spoked(m, s * 0.35, z, R, 10, '#8a6a48', JOINT.wheel);
  for (const z of [-0.5, 0.5]) m.pipe([[-0.34, R, z, 0.022], [0.34, R, z, 0.022]], 6, iron, K);
  m.pipe([[0, 0.31, -0.62, 0.02], [0, 0.31, 0.6, 0.02]], 6, wood, K).pipe([[0, 0.33, -0.7, 0.02], [0, 0.5, -1.95, 0.016]], 6, '#7a5233', K, { cap: true }); // reach and pole
  const box = (x, y, z, w, h, d, c) => m.round([[x, y - h / 2, z, w / 2, d / 2], [x, y + h / 2, z, w / 2, d / 2]], 8, c, K, { square: 0.16, cap: true, foot: true });
  box(0, 0.4, 0, 0.6, 0.05, 1.5, wood); for (const s of [-1, 1]) { box(s * 0.285, 0.47, 0, 0.03, 0.075, 1.5, wood); box(s * 0.29, 0.553, 0, 0.03, 0.075, 1.52, wood); for (const z of [-0.7, -0.24, 0.24, 0.7]) box(s * 0.308, 0.5, z, 0.018, 0.22, 0.04, iron); }
  box(0, 0.5, 0.74, 0.58, 0.18, 0.03, wood); box(0, 0.6, -0.66, 0.5, 0.03, 0.17, '#8a6a48'); box(0, 0.42, -0.86, 0.5, 0.03, 0.2, '#8a6a48'); // tailgate, seat, footboard
  // The canvas: full on the hoops, slack between them, gathered to an oval at each end with the dark inside showing.
  const hoop = (z, w, h, low) => Array.from({ length: 16 }, (_, k) => { const a = (k / 16) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.7 * w, s > 0 ? low + s ** 0.85 * h : low + s * 0.05, z]; });
  const rings = [hoop(-0.62, 0.2, 0.33, 0.62), hoop(-0.6, 0.235, 0.385, 0.6)]; for (let i = 0; i < 9; i++) { const z = -0.54 + (i / 8) * 1.32, tight = i % 2 === 0; rings.push(hoop(z, tight ? 0.31 : 0.296, tight ? 0.475 : 0.452, 0.58)); }
  rings.push(hoop(0.83, 0.24, 0.39, 0.6), hoop(0.85, 0.2, 0.33, 0.62)); m.skin(rings, canvas, K);
  for (const [z, inside] of [[-0.615, 1], [0.845, -1]]) { const ring = hoop(z + inside * 0.012, 0.2, 0.33, 0.62), c = [0, 0.76, z + inside * 0.02]; for (let k = 0; k < 16; k++) m.tri(c, ring[k], ring[(k + 1) % 16], [0, 0, -inside], '#4c453d', K); }
  return m.v;
}
