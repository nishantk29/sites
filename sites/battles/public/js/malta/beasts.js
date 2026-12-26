// The animals nearest the reader, carved round like the people in near.js: horses and their riders, draught oxen, mules under
// packs, camels, goats. Their legs swing in pairs from the hip, at the height kept in `aux`, as limbs.js wants.
import { byInk, carver } from '../engine/chisel.js';
import { LIMB as L, SEAT } from './limbs.js';

const HIDE = '#050505', COAT = '#060606', PACK = '#010101', DARK = '#2e241f', HOOF = '#3a2f29', STRAP = '#3f2d23', CREAM = '#f0e6cd', HORN = '#e3d5b4', SAND = '#c9a670', DUN = '#8b7a68', LINEN = '#e9dfc8', RED = '#a63a2a', GOLD = '#c9a24e', WICKER = '#a98550';
// mat: 11 and 12 the second and the first colour as a hide, 13 a hide of its own colour, 1 the first colour as cloth, 5 other cloth.
const MATS = { [HIDE]: 11, [COAT]: 12, [SAND]: 13, [DUN]: 13, [CREAM]: 13, [DARK]: 13, [HOOF]: 13, [HORN]: 13, [PACK]: 1, [LINEN]: 5, [RED]: 5 };
const { sin, cos, PI } = Math;

const matOf = byInk(MATS, 0);
function pack(m, pivot, scale = 1, seat = null) {
  const v = m.v, own = (v.length / 10) * 12, out = new Float32Array(own + (seat ? seat.length : 0));
  for (let i = 0, o = 0; i < v.length; i += 10, o += 12) {
    const limb = v[i + 9], l = Math.sqrt(v[i + 3] ** 2 + v[i + 4] ** 2 + v[i + 5] ** 2) || 1;
    for (let k = 0; k < 9; k++) out[o + k] = k < 3 ? v[i + k] * scale : k < 6 ? v[i + k] / l : v[i + k];
    out[o + 9] = matOf(v[i + 6], v[i + 7], v[i + 8]); out[o + 10] = limb; out[o + 11] = limb === L.legA || limb === L.legB || limb === L.neck ? pivot * scale : 0;
  }
  if (seat) out.set(seat, own);
  return { v: out, count: out.length / 12 };
}
// Rings across the body, [height, z, half width, half depth], a little narrower along the back than at the belly.
const trunk = (m, rings, colour, limb, opts = { cap: true, foot: true }, sides = 14) => m.skin(rings.map(([y, z, w, h]) => Array.from({ length: sides }, (_, k) => { const a = ((k + 0.5) / sides) * PI * 2, s = sin(a); return [cos(a) * w * (s < 0 ? 1 : 1 - 0.2 * s), y + s * h, z]; })), colour, limb, opts);
const pair = (f) => { for (const s of [-1, 1]) f(s); };
// Four legs: each a list of [height, forward, half width, half depth] from the shoulder or the haunch down, then the hoof.
function legs(m, front, hind, x, z, colour, hoof, low = colour) {
  for (const [s, end, g] of [[-1, -1, L.legA], [1, -1, L.legB], [-1, 1, L.legB], [1, 1, L.legA]]) {
    const list = end < 0 ? front : hind, at = z[end < 0 ? 0 : 1], cut = list.length - 4, ring = ([y, f, w, d]) => [s * x, y, at + f, w, d];
    m.round(list.slice(0, cut + 1).map(ring), 10, colour, g).round(list.slice(cut).map(ring), 9, low, g);
    const [, f, w, d] = list.at(-1); m.round([[s * x, 0.06, at + f - 0.004, w * 1.15, d * 1.1], [s * x, 0, at + f - 0.016, w * 1.55, d * 1.45]], 9, hoof, g, { cap: true });
  }
}
const eye = (m, x, y, z) => pair((s) => m.pipe([[s * x, y, z, 0.013, 0.011], [s * (x + 0.009), y, z - 0.002, 0.008, 0.007]], 7, DARK, L.neck, { cap: true }));

function horse(hide, { ears = 0.095, mane = true, bridle = true, saddle = PACK } = {}) {
  const m = carver(), N = L.neck, H = L.body;
  trunk(m, [[0.83, 0.6, 0.03, 0.04], [0.82, 0.57, 0.1, 0.11], [0.815, 0.48, 0.155, 0.165], [0.805, 0.34, 0.178, 0.18], [0.785, 0.16, 0.168, 0.168], [0.765, -0.04, 0.17, 0.182], [0.765, -0.22, 0.165, 0.2], [0.79, -0.36, 0.148, 0.195], [0.82, -0.46, 0.11, 0.155], [0.84, -0.52, 0.05, 0.08]], hide, H);
  m.pipe([[0, 0.84, -0.34, 0.1, 0.17], [0, 0.96, -0.46, 0.08, 0.145], [0, 1.09, -0.555, 0.064, 0.115], [0, 1.2, -0.62, 0.055, 0.09], [0, 1.27, -0.66, 0.045, 0.07]], 12, hide, N, { cap: true });
  m.pipe([[0, 1.29, -0.635, 0.035, 0.04], [0, 1.265, -0.69, 0.054, 0.075], [0, 1.215, -0.76, 0.053, 0.078], [0, 1.15, -0.835, 0.041, 0.058], [0, 1.085, -0.905, 0.035, 0.045]], 12, hide, N, { foot: true });
  m.pipe([[0, 1.09, -0.9, 0.035, 0.045], [0, 1.045, -0.95, 0.038, 0.043], [0, 1.015, -0.975, 0.032, 0.034]], 10, DARK, N, { cap: true });
  pair((s) => m.pipe([[s * 0.032, 1.29, -0.655, 0.018, 0.012], [s * 0.04, 1.29 + ears * 0.45, -0.662, 0.02, 0.011], [s * (0.042 + ears * 0.2), 1.29 + ears, -0.672, 0.002]], 6, hide, N)); eye(m, 0.046, 1.235, -0.765);
  if (bridle) {
    pair((s) => m.pipe([[s * 0.05, 1.31, -0.645, 0.006], [s * 0.058, 1.23, -0.72, 0.006], [s * 0.044, 1.085, -0.88, 0.006]], 4, STRAP, N).pipe([[s * 0.044, 1.085, -0.885, 0.0055], [s * 0.1, 1.03, -0.62, 0.005], [s * 0.05, 1.04, -0.2, 0.005]], 4, STRAP, N));
    m.pipe([[0, 1.15, -0.885, 0.006], [0.043, 1.125, -0.86, 0.006], [0, 1.07, -0.835, 0.006], [-0.043, 1.125, -0.86, 0.006], [0, 1.15, -0.885, 0.006]], 4, STRAP, N);
  }
  if (mane) m.pipe([[0, 1.0, -0.3, 0.014, 0.04], [0, 1.12, -0.42, 0.02, 0.055], [0, 1.25, -0.525, 0.02, 0.05], [0, 1.335, -0.61, 0.018, 0.036], [0, 1.3, -0.69, 0.016, 0.018], [0, 1.24, -0.735, 0.006]], 7, DARK, N, { cap: true, foot: true });
  m.pipe([[0, 0.9, 0.55, 0.025], [0, 0.84, 0.62, 0.038], [0, 0.62, 0.675, mane ? 0.05 : 0.022], [0, 0.4, 0.69, 0.042], [0, 0.24, 0.7, 0.01]], 8, DARK, H);
  legs(m, [[0.84, 0, 0.055, 0.1], [0.72, 0, 0.066, 0.098], [0.58, -0.005, 0.047, 0.062], [0.46, -0.012, 0.036, 0.043], [0.36, -0.015, 0.031, 0.037], [0.2, -0.01, 0.022, 0.026], [0.1, -0.012, 0.028, 0.032]],
    [[0.86, 0, 0.055, 0.12], [0.74, 0, 0.075, 0.14], [0.6, 0.005, 0.056, 0.095], [0.49, 0.045, 0.036, 0.055], [0.39, 0.075, 0.032, 0.046], [0.22, 0.045, 0.022, 0.027], [0.1, 0.036, 0.028, 0.032]], 0.098, [-0.33, 0.42], hide, HOOF, hide === DUN ? DUN : DARK);
  if (saddle) { trunk(m, [[0.8, 0.26, 0.183, 0.19], [0.785, 0.1, 0.18, 0.187], [0.78, -0.13, 0.181, 0.2]], saddle, H, {}); trunk(m, [[0.785, -0.02, 0.186, 0.196], [0.782, -0.06, 0.186, 0.2]], STRAP, H, {}); }
  return m;
}
const rode = (m) => m.pipe([[0, 1.05, 0.2, 0.09, 0.022], [0, 0.985, 0.13, 0.11, 0.03], [0, 0.97, 0.02, 0.1, 0.03], [0, 1.0, -0.08, 0.06, 0.03], [0, 1.06, -0.13, 0.025, 0.025]], 10, STRAP, L.body, { cap: true, foot: true });

function ox() {
  const m = carver(), N = L.neck, H = L.body;
  trunk(m, [[0.79, 0.6, 0.04, 0.06], [0.79, 0.57, 0.12, 0.14], [0.78, 0.46, 0.185, 0.205], [0.76, 0.28, 0.2, 0.215], [0.735, 0.06, 0.225, 0.24], [0.735, -0.14, 0.215, 0.245], [0.765, -0.32, 0.18, 0.25], [0.79, -0.45, 0.13, 0.2], [0.79, -0.54, 0.06, 0.1]], COAT, H);
  m.pipe([[0, 0.83, -0.42, 0.11, 0.2], [0, 0.84, -0.56, 0.09, 0.16], [0, 0.85, -0.68, 0.08, 0.12]], 12, COAT, N, { cap: true });
  m.pipe([[0, 0.9, -0.66, 0.07, 0.06], [0, 0.86, -0.74, 0.085, 0.09], [0, 0.78, -0.83, 0.068, 0.08], [0, 0.69, -0.91, 0.052, 0.062], [0, 0.65, -0.945, 0.054, 0.056]], 12, COAT, N, { foot: true });
  m.pipe([[0, 0.655, -0.94, 0.05, 0.052], [0, 0.625, -0.975, 0.046, 0.042]], 10, DARK, N, { cap: true });
  m.pipe([[0, 0.62, -0.4, 0.03, 0.05], [0, 0.6, -0.55, 0.018, 0.07], [0, 0.68, -0.68, 0.012, 0.05]], 7, COAT, N); // the dewlap
  pair((s) => m.pipe([[s * 0.055, 0.925, -0.7, 0.026], [s * 0.14, 0.945, -0.7, 0.024], [s * 0.215, 1.0, -0.725, 0.018], [s * 0.235, 1.1, -0.745, 0.009], [s * 0.225, 1.15, -0.74, 0.002]], 8, HORN, N, { cap: true }).pipe([[s * 0.07, 0.875, -0.69, 0.02, 0.016], [s * 0.14, 0.86, -0.675, 0.034, 0.012], [s * 0.19, 0.835, -0.665, 0.004]], 7, COAT, N)); eye(m, 0.075, 0.83, -0.79);
  m.pipe([[0, 0.9, 0.58, 0.02], [0, 0.8, 0.64, 0.02], [0, 0.45, 0.66, 0.014], [0, 0.4, 0.66, 0.035], [0, 0.26, 0.66, 0.006]], 7, DARK, H);
  legs(m, [[0.8, 0, 0.07, 0.12], [0.66, 0, 0.078, 0.11], [0.52, -0.005, 0.055, 0.072], [0.4, -0.01, 0.045, 0.052], [0.33, -0.012, 0.042, 0.046], [0.18, -0.008, 0.03, 0.034], [0.09, -0.01, 0.036, 0.04]],
    [[0.82, 0, 0.07, 0.14], [0.68, 0, 0.09, 0.15], [0.54, 0.01, 0.064, 0.1], [0.44, 0.05, 0.042, 0.058], [0.36, 0.07, 0.04, 0.05], [0.2, 0.04, 0.03, 0.034], [0.09, 0.03, 0.036, 0.04]], 0.12, [-0.34, 0.42], COAT, HOOF);
  m.pipe([[-0.24, 1.06, -0.44, 0.03], [0, 1.09, -0.44, 0.036], [0.24, 1.06, -0.44, 0.03]], 8, '#8a6240', H, { cap: true, foot: true }); pair((s) => m.pipe([[s * 0.14, 1.06, -0.44, 0.012], [s * 0.15, 0.78, -0.46, 0.012], [s * 0.04, 0.6, -0.47, 0.012]], 5, '#8a6240', H)); // the yoke
  return m;
}
function camel() { // the one-humped kind, with a load on each side
  const m = carver(), N = L.neck, H = L.body;
  trunk(m, [[1.0, 0.52, 0.04, 0.05], [1.0, 0.47, 0.11, 0.12], [1.02, 0.32, 0.16, 0.18], [1.06, 0.12, 0.185, 0.23], [1.05, -0.08, 0.19, 0.25], [1.02, -0.26, 0.17, 0.23], [1.0, -0.38, 0.12, 0.18], [1.0, -0.46, 0.05, 0.09]], SAND, H);
  m.round([[0, 1.2, 0.04, 0.12, 0.24], [0, 1.32, 0.04, 0.09, 0.17], [0, 1.42, 0.03, 0.05, 0.1], [0, 1.46, 0.02, 0.012, 0.02]], 12, SAND, H, { cap: true });
  m.pipe([[0, 1.0, -0.36, 0.08, 0.15], [0, 0.98, -0.52, 0.06, 0.1], [0, 1.03, -0.68, 0.052, 0.078], [0, 1.18, -0.8, 0.047, 0.066], [0, 1.36, -0.85, 0.042, 0.058], [0, 1.48, -0.86, 0.036, 0.05]], 12, SAND, N, { cap: true });
  m.pipe([[0, 1.53, -0.82, 0.03, 0.035], [0, 1.515, -0.88, 0.046, 0.058], [0, 1.485, -0.96, 0.04, 0.048], [0, 1.455, -1.04, 0.034, 0.038], [0, 1.44, -1.09, 0.034, 0.034], [0, 1.43, -1.11, 0.02, 0.02]], 11, SAND, N, { cap: true, foot: true });
  pair((s) => m.pipe([[s * 0.036, 1.545, -0.84, 0.014], [s * 0.05, 1.59, -0.83, 0.014, 0.009], [s * 0.052, 1.61, -0.83, 0.002]], 6, SAND, N)); eye(m, 0.04, 1.525, -0.92);
  m.pipe([[0, 1.51, -1.0, 0.044, 0.005], [0, 1.41, -1.0, 0.04, 0.005]], 8, RED, N).pipe([[0, 1.06, 0.5, 0.018], [0, 0.95, 0.55, 0.014], [0, 0.72, 0.56, 0.02], [0, 0.62, 0.56, 0.004]], 6, DARK, H);
  const leg = (f) => [[1.0, 0, 0.055, 0.1], [0.84, 0, 0.058, 0.09], [0.66, f, 0.042, 0.055], [0.54, f, 0.042, 0.048], [0.46, f, 0.034, 0.038], [0.24, 0, 0.026, 0.03], [0.08, 0, 0.036, 0.042]]; legs(m, leg(-0.012), leg(0.04), 0.1, [-0.27, 0.33], SAND, HOOF);
  trunk(m, [[1.1, 0.27, 0.2, 0.235], [1.13, 0.1, 0.21, 0.26], [1.1, -0.15, 0.21, 0.26]], PACK, H, {});
  pair((s) => m.pipe([[s * 0.27, 1.02, -0.32, 0.1, 0.15], [s * 0.28, 1.02, -0.26, 0.125, 0.18], [s * 0.28, 1.02, 0.28, 0.125, 0.18], [s * 0.27, 1.02, 0.34, 0.1, 0.15]], 10, LINEN, H, { cap: true, foot: true }).pipe([[s * 0.1, 1.3, -0.12, 0.012], [s * 0.3, 1.2, -0.12, 0.012], [s * 0.41, 1.02, -0.12, 0.012], [s * 0.3, 0.84, -0.12, 0.012]], 5, STRAP, H).pipe([[s * 0.1, 1.3, 0.16, 0.012], [s * 0.3, 1.2, 0.16, 0.012], [s * 0.41, 1.02, 0.16, 0.012], [s * 0.3, 0.84, 0.16, 0.012]], 5, STRAP, H));
  return m;
}
function mule() {
  const m = horse(DUN, { ears: 0.2, mane: false, saddle: PACK });
  pair((s) => m.round([[s * 0.27, 0.62, 0.05, 0.09, 0.15], [s * 0.28, 0.7, 0.05, 0.12, 0.19], [s * 0.28, 0.9, 0.05, 0.13, 0.21], [s * 0.27, 0.985, 0.05, 0.115, 0.19]], 12, WICKER, L.body, { cap: true, foot: true }).round([[s * 0.27, 0.98, 0.05, 0.1, 0.17], [s * 0.26, 1.05, 0.05, 0.08, 0.14], [s * 0.25, 1.08, 0.05, 0.02, 0.05]], 10, LINEN, L.body, { cap: true }));
  return m;
}
function goat() {
  const m = carver(), N = L.neck, H = L.body;
  trunk(m, [[0.33, 0.21, 0.02, 0.03], [0.33, 0.18, 0.06, 0.07], [0.32, 0.08, 0.076, 0.09], [0.315, -0.06, 0.076, 0.095], [0.335, -0.17, 0.058, 0.08], [0.345, -0.21, 0.02, 0.03]], CREAM, H, undefined, 10);
  m.pipe([[0, 0.35, -0.15, 0.04, 0.065], [0, 0.42, -0.22, 0.03, 0.045], [0, 0.48, -0.25, 0.024, 0.035]], 9, CREAM, N, { cap: true }).pipe([[0, 0.505, -0.235, 0.02, 0.02], [0, 0.49, -0.275, 0.03, 0.035], [0, 0.455, -0.325, 0.022, 0.026], [0, 0.435, -0.355, 0.016, 0.016]], 9, CREAM, N, { cap: true, foot: true });
  pair((s) => m.pipe([[s * 0.014, 0.515, -0.255, 0.01], [s * 0.03, 0.57, -0.23, 0.008], [s * 0.05, 0.6, -0.19, 0.002]], 6, DARK, N).pipe([[s * 0.026, 0.495, -0.25, 0.01, 0.007], [s * 0.07, 0.475, -0.245, 0.013, 0.005], [s * 0.085, 0.46, -0.245, 0.002]], 5, CREAM, N)); eye(m, 0.022, 0.485, -0.295);
  m.pipe([[0, 0.43, -0.33, 0.01], [0, 0.375, -0.33, 0.007], [0, 0.36, -0.33, 0.001]], 5, CREAM, N).pipe([[0, 0.37, 0.2, 0.012], [0, 0.42, 0.23, 0.012], [0, 0.4, 0.25, 0.002]], 5, CREAM, H);
  const leg = [[0.32, 0, 0.026, 0.045], [0.25, 0, 0.022, 0.032], [0.18, 0, 0.014, 0.018], [0.14, 0, 0.0135, 0.016], [0.11, 0, 0.012, 0.014], [0.08, 0, 0.011, 0.013], [0.06, 0, 0.012, 0.014]];
  for (const [s, z, g] of [[-1, -0.15, L.legA], [1, -0.15, L.legB], [-1, 0.14, L.legB], [1, 0.14, L.legA]]) m.round([...leg.map(([y, f, w, d]) => [s * 0.045, y, z + f, w, d]), [s * 0.045, 0.0, z - 0.004, 0.016, 0.018]], 8, CREAM, g, { cap: true });
  return m;
}

// A man in the saddle: the upper half of one of near.js's figures, moved up on to the horse, his hands brought to the reins and
// the lance; his own legs are drawn again astride. The limbs `up` and `face` tell limbs.js to paint him as he stood.
export const BRAND = [0.168, 1.66, -0.29]; // where the flame of a rider's torch stands, on a rider one high
export function mounted(man, brand = false) { // a lance in his right hand, or a torch held up in it
  const v = man.v, out = [], turn = (p, i, y0, a) => { const y = p[i] - y0, z = p[i + 1]; p[i] = y * cos(a) - z * sin(a) + y0; p[i + 1] = y * sin(a) + z * cos(a); };
  for (let i = 0; i < v.length; i += 12) {
    const limb = v[i + 10]; if ((limb >= L.thighL && limb <= L.shinR) || limb === L.weapon) continue;
    const p = [...v.slice(i, i + 12)], right = limb === L.armR || limb === L.foreR;
    if (limb === L.foreL || limb === L.foreR) { const a = !right ? 1.2 : brand ? 0.4 : 1.0; turn(p, 1, 0.6, a); turn(p, 4, 0, a); }
    if (limb >= L.armL && limb <= L.foreR) { const a = !right ? 0.3 : brand ? 2.2 : 0.1; turn(p, 1, 0.77, a); turn(p, 4, 0, a); }
    if (limb === L.skirt) { const k = p[11]; p[0] *= 1 + k * 0.55; p[1] += k * 0.06; p[2] *= 1.1; p[11] = 0; }
    p[1] += SEAT[0]; p[2] += SEAT[1]; p[10] = limb === L.head ? L.face : L.up; if (p[9] === 10) p.splice(6, 4, 0.58, 0.62, 0.64, 6); out.push(...p); // the horse has the second colour, so his steel is plain
  }
  const m = horse(HIDE); rode(m);
  pair((s) => { // thigh, boot and stirrup, then what is in his right hand
    m.pipe([[s * 0.07, 1.02, 0.07, 0.075, 0.075], [s * 0.16, 0.98, -0.03, 0.068, 0.07], [s * 0.216, 0.885, -0.15, 0.055, 0.056], [s * 0.218, 0.85, -0.14, 0.04, 0.04]], 10, '#8d959a', L.body, { cap: true });
    m.round([[s * 0.218, 0.9, -0.135, 0.05, 0.054], [s * 0.224, 0.78, -0.1, 0.046, 0.052], [s * 0.228, 0.62, -0.07, 0.036, 0.04], [s * 0.228, 0.575, -0.07, 0.036, 0.044]], 10, '#4a3a2e', L.body).pipe([[s * 0.228, 0.565, -0.03, 0.028, 0.026], [s * 0.228, 0.558, -0.1, 0.032, 0.024], [s * 0.23, 0.55, -0.18, 0.018, 0.014]], 8, '#4a3a2e', L.body, { cap: true, foot: true });
    m.pipe([[s * 0.224, 0.94, -0.08, 0.004, 0.009], [s * 0.236, 0.6, -0.09, 0.004, 0.009]], 4, STRAP, L.body).pipe([[s * 0.19, 0.543, -0.09, 0.008, 0.02], [s * 0.266, 0.543, -0.09, 0.008, 0.02]], 5, GOLD, L.body);
  });
  const held = (points) => points.map((p) => p.map((q) => q / 0.82)); // the horse is drawn larger than he stands; the hand is not
  if (brand) m.pipe(held([[0.122, 1.2, -0.155, 0.013], [0.13, 1.36, -0.195, 0.015], [0.158, 1.58, -0.262, 0.017]]), 8, '#8a6240', L.up, { cap: true, foot: true }).pipe(held([[0.156, 1.55, -0.255, 0.024], [0.161, 1.6, -0.27, 0.036], [0.167, 1.66, -0.288, 0.032], [0.169, 1.68, -0.293, 0.01]]), 8, '#4a3a2e', L.up, { cap: true, foot: true });
  else m.pipe([[0.21, 0.88, 0.75, 0.016], [0.205, 1.08, 0, 0.018], [0.2, 1.32, -0.95, 0.013]], 8, '#8a6240', L.body, { foot: true }).pipe([[0.2, 1.31, -0.92, 0.018], [0.2, 1.335, -1.0, 0.026, 0.008], [0.199, 1.37, -1.14, 0.002]], 6, '#8d959a', L.body, { cap: true });
  return pack(m, 0.72, 0.82, out);
}

export const BEASTS = { horse: () => pack(horse(HIDE), 0.72, 0.82), ox: () => pack(ox(), 0.72, 0.84), mule: () => pack(mule(), 0.72, 0.68), camel: () => pack(camel(), 0.92, 1), goat: () => pack(goat(), 0.3) };
