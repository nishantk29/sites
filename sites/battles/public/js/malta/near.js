// The people nearest the reader, carved round. They have the same limbs in the same places as folk.js, so limbs.js bends them the
// same way, but a real turn to every limb, hands, and the dress of 1565: the janissary's felt cap folded down his back, wound
// turbans, morions with their comb, the Order's red war coat with the white cross. Faces, folds, crosses and the shine of
// steel are painted on by MAN_F in shaders.js; the `mat` number here says which.
import { atGrain, byInk, carver, faces } from '../engine/chisel.js';
import { LIMB as L } from './limbs.js';
import { BEASTS, mounted } from './beasts.js';

// Colours that stand for a figure's own two come out as those; the rest are pigments. mat: 4 a face, 5 cloth, 6 steel, 7 and 8 the
// figure's first and second colour as cloth, 9 the first colour with the cross on it, 10 the second as steel.
const COAT = '#010101', SECOND = '#020202', WAR = '#030303', PLATE = '#040404';
const LINEN = '#e9dfc8', CREAM = '#f0e6cd', FELT = '#f3ecd9', RED = '#a63a2a', OCHRE = '#d8a64a', BOOT = '#b8472e', BLACK = '#3a2b26', BREECH = '#5a4236', SKIN = '#c69a74', TAN = '#a9754f', WOOD = '#8a6240', DARK = '#4a3a2e';
const STEEL = '#8d959a', BRIGHT = '#aab1b3', GOLD = '#c9a24e', WICKER = '#a98550', CLAY = '#b8683f', RUBBLE = '#e2cda0';
const MATS = { [COAT]: 7, [SECOND]: 8, [WAR]: 9, [PLATE]: 10, [STEEL]: 6, [BRIGHT]: 6, [LINEN]: 5, [CREAM]: 5, [FELT]: 5, [RED]: 5, [OCHRE]: 5, [BREECH]: 5, [BLACK]: 5 };
const FACE = { beard: 4, moustache: 4.25, bare: 4.5, old: 4.75 };

const BODY = [[0.44, 0.118, 0.094], [0.5, 0.108, 0.085], [0.56, 0.107, 0.084], [0.64, 0.122, 0.092], [0.71, 0.134, 0.095], [0.765, 0.132, 0.088], [0.8, 0.1, 0.07], [0.825, 0.055, 0.05]];
const span = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), { sin, cos, PI } = Math;

// The shapes go out in this picture's own layout: place, facing, colour, mat, limb, aux (for a skirt, how far down it is).
const matOf = byInk(MATS, 0), isSkin = byInk({ [SKIN]: true, [TAN]: true }, false);
function pack(m, face, low = 0.2, top = 0.53) {
  const v = m.v, n = v.length / 10, out = new Float32Array(n * 12);
  for (let i = 0, o = 0; i < v.length; i += 10, o += 12) {
    const limb = v[i + 9], r = v[i + 6], g = v[i + 7], b = v[i + 8], l = Math.sqrt(v[i + 3] ** 2 + v[i + 4] ** 2 + v[i + 5] ** 2) || 1;
    for (let k = 0; k < 9; k++) out[o + k] = k > 2 && k < 6 ? v[i + k] / l : v[i + k];
    out[o + 9] = limb === L.head && isSkin(r, g, b) ? face : matOf(r, g, b); out[o + 10] = limb; out[o + 11] = limb === L.skirt ? Math.max(0, (top - v[i + 1]) / (top - low)) : 0;
  }
  return { v: out, count: n };
}

function head(m, skin) {
  const J = L.head;
  m.round([[0, 0.8, 0.006, 0.036, 0.037], [0, 0.84, 0.004, 0.036, 0.04], [0, 0.854, -0.008, 0.036, 0.046], [0, 0.868, -0.008, 0.046, 0.058], [0, 0.888, -0.005, 0.054, 0.065], [0, 0.91, -0.002, 0.0585, 0.068], [0, 0.935, 0, 0.061, 0.069], [0, 0.965, 0, 0.061, 0.069]], 14, skin, J);
  const tip = [0, 0.902, -0.09], top = [0, 0.93, -0.067];
  for (const s of [-1, 1]) {
    m.tri(top, tip, [s * 0.013, 0.899, -0.066], [s * 0.8, 0.25, -0.6], skin, J).tri(tip, [0, 0.896, -0.066], [s * 0.013, 0.899, -0.066], [0, -1, -0.3], skin, J);
    m.round([[s * 0.062, 0.898, 0.008, 0.004, 0.006], [s * 0.066, 0.908, 0.01, 0.006, 0.011], [s * 0.067, 0.922, 0.012, 0.006, 0.013], [s * 0.063, 0.931, 0.012, 0.004, 0.008]], 6, skin, J, { cap: true });
  }
}
const HATS = {
  // White felt, stiff in front, folded over at the top and hanging to the shoulders; a gilt band and the holder for a plume or a spoon.
  felt(m) {
    m.pipe([[0, 0.94, 0.002, 0.066, 0.073], [0, 1.0, 0.002, 0.066, 0.071], [0, 1.09, 0.004, 0.064, 0.062], [0, 1.15, 0.018, 0.063, 0.05], [0, 1.172, 0.052, 0.064, 0.036], [0, 1.14, 0.094, 0.068, 0.024], [0, 1.05, 0.118, 0.073, 0.016], [0, 0.93, 0.128, 0.079, 0.012], [0, 0.82, 0.132, 0.084, 0.008]], 14, FELT, L.head, { cap: true });
    m.round([[0, 0.935, 0.001, 0.0675, 0.0745], [0, 0.945, 0.001, 0.0705, 0.0775], [0, 0.968, 0.001, 0.0705, 0.0775], [0, 0.978, 0.001, 0.0675, 0.0745]], 16, GOLD, L.head);
    m.pipe([[0, 0.93, -0.08, 0.009, 0.006], [0, 0.98, -0.082, 0.013, 0.008], [0, 1.045, -0.078, 0.017, 0.009]], 8, GOLD, L.head, { cap: true, foot: true });
  },
  // Cloth wound round a cap: each turn is a ridge, lying a little aslant.
  turban(m, wrap = CREAM, cap = RED, wide = 1) {
    const N = faces(20), ring = (r, y, lean) => Array.from({ length: N }, (_, k) => { const a = ((k + 0.5) / N) * PI * 2, q = r * (1 + 0.05 * cos(a * 2 + y * 60)); return [cos(a) * q * wide, y + lean * cos(a) - 0.012 * sin(a), sin(a) * q * 1.06 * wide]; });
    m.skin([ring(0.06, 0.94, 0), ring(0.077, 0.94, 0.006), ring(0.09, 0.952, 0.009), ring(0.085, 0.966, 0.009)], wrap, L.head).skin([ring(0.082, 0.96, -0.006), ring(0.1, 0.972, -0.011), ring(0.1, 0.988, -0.011), ring(0.084, 1.0, -0.009)], wrap, L.head).skin([ring(0.08, 0.994, 0.008), ring(0.091, 1.007, 0.01), ring(0.083, 1.024, 0.008), ring(0.05, 1.034, 0.003)], wrap, L.head);
    m.round([[0, 1.02, 0.002, 0.052, 0.055], [0, 1.05, 0.004, 0.044, 0.047], [0, 1.075, 0.008, 0.026, 0.028], [0, 1.084, 0.01, 0.006, 0.006]], 12, cap, L.head, { cap: true });
    m.pipe([[0.03, 0.985, 0.096, 0.016, 0.012], [0.034, 0.92, 0.112, 0.022, 0.008], [0.03, 0.85, 0.118, 0.026, 0.005]], 7, wrap, L.head, { cap: true }); // the loose end
  },
  // A pot of steel with a high comb and a brim that sweeps up to a point before and behind.
  morion(m) {
    const N = 20, brim = (r, k0) => Array.from({ length: N }, (_, k) => { const a = ((k + 0.5) / N) * PI * 2, c = cos(a), s = sin(a), long = Math.abs(s) ** 3; return [c * r * (0.92 + k0 * 0.2), 0.936 - k0 * 0.014 + k0 * 0.058 * long, s * r * (1.1 + k0 * 0.62 * long)]; });
    m.skin([brim(0.066, 0), brim(0.088, 0.5), brim(0.104, 1)], PLATE, L.head).skin([brim(0.104, 1).map(([x, y, z]) => [x, y - 0.004, z]), brim(0.07, 0.1).map(([x, y, z]) => [x, y - 0.006, z])], PLATE, L.head);
    m.round([[0, 0.93, 0, 0.0665, 0.075], [0, 0.96, 0, 0.066, 0.075], [0, 0.995, 0, 0.056, 0.066], [0, 1.02, 0, 0.038, 0.046], [0, 1.03, 0, 0.012, 0.018]], 16, PLATE, L.head, { cap: true });
    m.pipe(span(9, (u) => { const a = PI * (0.06 + 0.88 * u); return [0, 0.95 + sin(a) * 0.112, -cos(a) * 0.086, 0.005 + 0.002 * sin(a), 0.018 + 0.017 * sin(a)]; }), 6, PLATE, L.head, { cap: true, foot: true });
    for (let k = 0; k < 10; k++) { const a = (k / 10) * PI * 2; m.pipe([[cos(a) * 0.066, 0.948, sin(a) * 0.075, 0.0042], [cos(a) * 0.072, 0.948, sin(a) * 0.081, 0.003]], 5, GOLD, L.head, { cap: true }); }
  },
  helm(m) { // the Grand Master's: a burgonet with a red plume
    m.round([[0, 0.925, 0, 0.067, 0.075], [0, 0.965, 0, 0.068, 0.078], [0, 1.0, 0, 0.058, 0.069], [0, 1.025, 0, 0.038, 0.048], [0, 1.036, 0, 0.012, 0.018]], 16, BRIGHT, L.head, { cap: true }).pipe([[0, 0.955, -0.07, 0.05, 0.006], [0, 0.95, -0.1, 0.042, 0.005], [0, 0.945, -0.122, 0.02, 0.004]], 10, BRIGHT, L.head, { cap: true });
    for (const s of [-1, 1]) m.pipe([[s * 0.062, 0.94, 0.0, 0.008, 0.03], [s * 0.06, 0.9, -0.006, 0.007, 0.028], [s * 0.05, 0.865, -0.014, 0.006, 0.018]], 7, BRIGHT, L.head, { cap: true });
    m.pipe([[0, 1.0, 0.05, 0.012], [0, 1.09, 0.07, 0.028, 0.035], [0, 1.14, 0.12, 0.034, 0.042], [0, 1.11, 0.185, 0.032, 0.036], [0, 1.02, 0.22, 0.022, 0.024], [0, 0.95, 0.225, 0.006]], 9, RED, L.head, { cap: true });
  },
  cap(m, colour = RED) { m.round([[0, 0.94, 0.001, 0.0665, 0.074], [0, 0.962, 0.001, 0.0675, 0.0755], [0, 1.0, 0.004, 0.06, 0.067], [0, 1.035, 0.016, 0.044, 0.05], [0, 1.055, 0.034, 0.028, 0.032], [0, 1.05, 0.056, 0.012, 0.014]], 14, colour, L.head, { cap: true }).round([[0, 0.934, 0.001, 0.069, 0.0765], [0, 0.952, 0.001, 0.071, 0.0785], [0, 0.966, 0.001, 0.0685, 0.076]], 14, colour, L.head); },
  cloth(m) { m.round([[0, 0.94, 0, 0.066, 0.074], [0, 0.955, 0, 0.074, 0.082], [0, 0.985, 0.004, 0.068, 0.076], [0, 1.008, 0.008, 0.042, 0.05], [0, 1.014, 0.01, 0.01, 0.012]], 14, CREAM, L.head, { cap: true }).pipe([[0.012, 0.95, 0.08, 0.018, 0.014], [0.024, 0.9, 0.1, 0.02, 0.008], [0.02, 0.85, 0.108, 0.024, 0.004]], 7, CREAM, L.head, { cap: true }); },
  // A shawl over the head and round the shoulders.
  veil(m) {
    const hood = (y, w, d, z, open) => Array.from({ length: 17 }, (_, k) => { const a = -PI / 2 + open + (k / 16) * (PI * 2 - open * 2); return [cos(a) * w, y, z + sin(a) * d]; });
    const rows = [hood(0.7, 0.158, 0.126, 0.01, 0.3), hood(0.78, 0.14, 0.112, 0.012, 0.32), hood(0.84, 0.084, 0.088, 0.014, 0.62), hood(0.9, 0.078, 0.086, 0.012, 0.9), hood(0.96, 0.076, 0.086, 0.01, 0.75), hood(1.0, 0.052, 0.062, 0.012, 0.3), hood(1.012, 0.012, 0.016, 0.012, 0.1)];
    for (let r = 0; r < rows.length - 1; r++) for (let k = 0; k < 16; k++) { const a = rows[r][k], b = rows[r][k + 1], c = rows[r + 1][k + 1], d = rows[r + 1][k], n = (p) => [p[0] * 6, (p[1] - 0.86) * 4, (p[2] - 0.01) * 6]; m.face(a, b, c, n(a), n(b), n(c), CREAM, L.head).face(a, c, d, n(a), n(c), n(d), CREAM, L.head); }
  },
};

function musket(m) { // a matchlock: a long barrel, a curved stock, the serpent that holds the match
  const J = L.weapon;
  m.pipe([[0, -0.27, 0.05, 0.012, 0.04], [0, -0.255, 0.048, 0.015, 0.042], [0, -0.15, 0.024, 0.014, 0.03], [0, -0.06, 0.006, 0.013, 0.02], [0, 0.02, 0, 0.014, 0.019], [0, 0.2, 0, 0.012, 0.015], [0, 0.66, 0, 0.009, 0.011]], 7, WOOD, J, { cap: true, foot: true });
  m.pipe([[0, -0.02, -0.017, 0.013], [0, 0.3, -0.016, 0.0105], [0, 0.82, -0.014, 0.0085], [0, 0.835, -0.014, 0.012], [0, 0.86, -0.014, 0.012]], 7, STEEL, J, { cap: true });
  for (const y of [0.14, 0.34, 0.56]) m.pipe([[0, y, -0.005, 0.016, 0.021], [0, y + 0.016, -0.005, 0.0155, 0.0205]], 7, GOLD, J);
  m.pipe([[0.015, -0.01, -0.01, 0.004], [0.019, 0.03, -0.034, 0.004], [0.018, 0.06, -0.03, 0.004]], 5, STEEL, J, { cap: true }).pipe([[0.02, 0.055, -0.032, 0.0035], [0.034, 0.02, -0.02, 0.0035], [0.03, -0.06, 0.004, 0.0035]], 4, CREAM, J);
}
function sabre(m) {
  const J = L.weapon;
  m.pipe([[0, -0.065, 0.014, 0.012], [0, -0.05, 0.004, 0.011], [0, 0.03, 0, 0.0105]], 7, DARK, J, { cap: true, foot: true }).pipe([[0, 0.032, -0.055, 0.007], [0, 0.034, 0, 0.011], [0, 0.032, 0.055, 0.007]], 6, GOLD, J, { cap: true, foot: true });
  m.pipe([[0, 0.04, 0, 0.0045, 0.018], [0, 0.2, -0.012, 0.004, 0.018], [0, 0.34, -0.006, 0.004, 0.02], [0, 0.46, 0.028, 0.0035, 0.018], [0, 0.55, 0.076, 0.001, 0.003]], 6, BRIGHT, J);
}
function spear(m, up, down = 0.45) { m.pipe([[0, -down, 0, 0.011], [0, 0.2, 0, 0.0125], [0, up, 0, 0.01]], 7, WOOD, L.weapon, { cap: true, foot: true }).pipe([[0, up - 0.05, 0, 0.0145], [0, up + 0.02, 0, 0.013], [0, up + 0.05, 0, 0.03, 0.008], [0, up + 0.09, 0, 0.026, 0.007], [0, up + 0.19, 0, 0.001, 0.001]], 7, BRIGHT, L.weapon); }
// A round shield of wound cane and silk with a boss, on the left forearm.
function shield(m, r, colour) {
  const N = 22, x = -0.175, ring = (q, out) => Array.from({ length: N }, (_, k) => { const a = ((k + 0.5) / N) * PI * 2; return [x - out, 0.52 + cos(a) * q, sin(a) * q]; });
  m.skin([ring(r, 0), ring(r * 0.98, 0.012), ring(r * 0.78, 0.024), ring(r * 0.55, 0.036), ring(r * 0.3, 0.046)], colour, L.foreL).skin([ring(r * 1.0, -0.004), ring(r * 1.03, 0.004), ring(r * 0.97, 0.014)], GOLD, L.foreL).skin([ring(r * 0.34, 0.044), ring(r * 0.26, 0.06), ring(r * 0.12, 0.074), ring(0.002, 0.078)], GOLD, L.foreL);
  for (const q of [0.52, 0.74]) m.skin([ring(r * q, 0.055 - q * 0.036), ring(r * (q + 0.02), 0.064 - q * 0.036), ring(r * (q + 0.04), 0.053 - q * 0.036)], RED, L.foreL);
}

// The coat from the belt down. `front`: how far its corners are caught up in front, as a janissary tucks his to march.
function skirt(m, low, wide, colour, front = 0, sides = 24) {
  const ring = (u) => Array.from({ length: sides }, (_, k) => {
    const a = ((k + 0.5) / sides) * PI * 2, c = cos(a), s = sin(a), pleat = 1 + 0.045 * u * cos(a * 7), r = 0.112 + (wide - 0.112) * u ** 0.8, lift = front * Math.max(0, -s) ** 3 * u;
    return [c * r * pleat, 0.535 - (0.535 - low) * u + lift, s * r * 0.84 * pleat];
  });
  m.skin(span(4, ring), colour, L.skirt);
}

function person(o) {
  const { coat = COAT, low = 0.2, wide = 0.17, front = 0, legs = LINEN, shin = legs, boot = null, sleeve = coat, cuff = sleeve, belt = GOLD, skin = SKIN, chest = coat, baggy = 0, face = FACE.beard, hat, tool, bare = false } = o, m = carver(BODY);
  for (const [s, T, S, A, F] of [[-1, L.thighL, L.shinL, L.armL, L.foreL], [1, L.thighR, L.shinR, L.armR, L.foreR]]) {
    const x = s * 0.058, b = baggy;
    m.round([[x, 0.5, 0, 0.056, 0.062], [x, 0.42, 0, 0.058 + b, 0.066 + b], [x, 0.33, -0.002, 0.054 + b * 1.4, 0.06 + b * 1.4], [x, 0.272, -0.003, 0.049 + b, 0.053 + b], [x, 0.24, -0.002, 0.034, 0.04]], 12, legs, T);
    m.round([[x, 0.296, 0, 0.034, 0.04], [x, 0.268, -0.002, 0.045, 0.05], [x, 0.19, 0.01, 0.043, 0.051], [x, 0.1, 0.004, 0.032, 0.038], [x, 0.045, 0, 0.032, 0.04]], 11, shin, S);
    if (boot) m.round([[x, 0.225, 0.004, 0.047, 0.053], [x, 0.215, 0.004, 0.05, 0.057], [x, 0.17, 0.009, 0.048, 0.056], [x, 0.09, 0.003, 0.038, 0.045], [x, 0.045, 0, 0.041, 0.05]], 12, boot, S);
    m.pipe([[x, 0.026, 0.05, 0.022, 0.02], [x, 0.036, 0.032, 0.032, 0.032], [x, 0.036, -0.02, 0.034, 0.035], [x + s * 0.003, 0.026, -0.075, 0.034, 0.024], [x + s * 0.006, 0.022, -0.115, 0.02, 0.015], [x + s * 0.006, 0.034, -0.13, 0.006, 0.006]], 8, boot ?? (shin === SKIN || shin === TAN ? shin : DARK), S, { cap: true, foot: true });
    m.round([[s * 0.108, 0.81, 0, 0.018, 0.03], [s * 0.124, 0.8, 0, 0.038, 0.048], [s * 0.134, 0.77, 0, 0.046, 0.052], [s * 0.138, 0.7, 0, 0.041, 0.046], [s * 0.138, 0.62, 0.002, 0.037, 0.041], [s * 0.138, 0.585, 0.002, 0.026, 0.03]], 11, sleeve, A);
    m.round([[s * 0.137, 0.63, 0.002, 0.026, 0.03], [s * 0.137, 0.605, 0.002, 0.037, 0.041], [s * 0.135, 0.54, 0.002, 0.034, 0.037], [s * 0.132, 0.475, 0, 0.027, 0.03], [s * 0.132, 0.462, 0, 0.022, 0.025]], 10, cuff, F);
    m.round([[s * 0.132, 0.47, 0, 0.018, 0.021], [s * 0.132, 0.448, -0.003, 0.02, 0.028], [s * 0.13, 0.42, -0.006, 0.019, 0.029], [s * 0.128, 0.4, -0.008, 0.014, 0.022]], 8, skin, F, { cap: true }).pipe([[s * 0.126, 0.452, -0.024, 0.008], [s * 0.12, 0.43, -0.034, 0.0075], [s * 0.118, 0.415, -0.034, 0.005]], 5, skin, F, { cap: true });
  }
  if (low) skirt(m, low, wide, coat, front);
  m.round(BODY.map(([y, w, d]) => [0, y, 0, w, d]), 18, chest, L.body);
  if (!bare) m.round([[0, 0.812, 0.002, 0.056, 0.052], [0, 0.842, 0.002, 0.045, 0.049]], 12, chest === WAR ? PLATE : chest, L.body);
  if (belt) { // a sash wound twice, its end hanging
    m.round([[0, 0.5, 0, 0.112, 0.088], [0, 0.51, 0, 0.119, 0.095], [0, 0.528, 0, 0.116, 0.092], [0, 0.532, 0, 0.12, 0.096], [0, 0.553, 0, 0.117, 0.093], [0, 0.562, 0, 0.109, 0.086]], 18, belt, L.body);
    if (belt !== DARK) m.pipe([[-0.07, 0.53, -0.088, 0.016, 0.01], [-0.076, 0.46, -0.112, 0.02, 0.008], [-0.08, 0.39, -0.126, 0.025, 0.006]], 7, belt, L.body, { cap: true });
  }
  head(m, skin); HATS[hat]?.(m, ...(o.hatOf ?? []));
  tool?.(m); o.more?.(m);
  return pack(m, face, low || 0.2);
}
// A curved scabbard at the left hip and a pouch at the right.
const slung = (m) => { m.pipe([[-0.13, 0.5, -0.05, 0.011, 0.018], [-0.146, 0.44, 0.06, 0.01, 0.018], [-0.152, 0.39, 0.18, 0.01, 0.017], [-0.15, 0.39, 0.29, 0.007, 0.012]], 7, DARK, L.body, { cap: true, foot: true }).pipe([[-0.128, 0.505, -0.06, 0.012, 0.02], [-0.132, 0.49, -0.03, 0.012, 0.02]], 7, GOLD, L.body); };
const flask = (m) => { m.strap([-0.08, 0.8], [0.108, 0.55], 0.018, DARK, -1).strap([-0.08, 0.8], [0.108, 0.55], 0.018, DARK, 1, 0.004).pipe([[0.134, 0.54, 0.02, 0.014], [0.142, 0.5, 0.03, 0.03, 0.022], [0.14, 0.45, 0.03, 0.026, 0.02], [0.13, 0.42, 0.02, 0.01]], 8, WICKER, L.body, { cap: true, foot: true }); };
// Steel at the throat, on the shoulders and the knees.
const harness = (m) => {
  m.round([[0, 0.795, 0.001, 0.092, 0.078], [0, 0.815, 0.001, 0.074, 0.066], [0, 0.845, 0.001, 0.052, 0.056], [0, 0.862, 0.001, 0.05, 0.055]], 16, PLATE, L.body);
  for (const [s, A, S] of [[-1, L.armL, L.shinL], [1, L.armR, L.shinR]]) {
    m.round([[s * 0.142, 0.735, 0, 0.049, 0.055], [s * 0.142, 0.745, 0, 0.056, 0.062], [s * 0.136, 0.785, 0, 0.05, 0.056], [s * 0.12, 0.815, 0, 0.026, 0.036]], 12, PLATE, A, { cap: true }).round([[s * 0.142, 0.69, 0, 0.046, 0.051], [s * 0.142, 0.7, 0, 0.051, 0.057], [s * 0.142, 0.742, 0, 0.048, 0.054]], 12, PLATE, A);
    m.round([[s * 0.058, 0.225, 0, 0.048, 0.052], [s * 0.058, 0.25, -0.006, 0.054, 0.06], [s * 0.058, 0.28, -0.004, 0.047, 0.052]], 10, PLATE, S);
  }
};
const basket = (m) => { m.round([[0, 0.99, 0, 0.085, 0.085], [0, 1.03, 0, 0.115, 0.115], [0, 1.09, 0, 0.14, 0.14], [0, 1.1, 0, 0.146, 0.146], [0, 1.108, 0, 0.138, 0.138]], 16, WICKER, L.load, { foot: true }); for (const [x, y, z, r] of [[-0.06, 1.12, 0.03, 0.055], [0.05, 1.125, -0.045, 0.06], [0.06, 1.12, 0.055, 0.045], [-0.03, 1.13, -0.07, 0.042], [0, 1.16, 0.01, 0.05]]) m.box(x, y, z, r * 1.7, r * 1.3, r * 1.5, RUBBLE, L.load); };
const jar = (m) => { m.round([[0, 0.99, 0, 0.045, 0.045], [0, 1.05, 0, 0.09, 0.09], [0, 1.12, 0, 0.105, 0.105], [0, 1.2, 0, 0.08, 0.08], [0, 1.25, 0, 0.038, 0.038], [0, 1.285, 0, 0.036, 0.036], [0, 1.3, 0, 0.052, 0.052]], 16, CLAY, L.load, { foot: true }); for (const s of [-1, 1]) m.pipe([[s * 0.036, 1.27, 0, 0.008], [s * 0.1, 1.25, 0, 0.009], [s * 0.098, 1.16, 0, 0.008]], 6, CLAY, L.load); };
const spade = (m) => { m.pipe([[0, -0.15, 0, 0.012], [0, 0.55, 0, 0.012]], 7, WOOD, L.weapon, { cap: true, foot: true }).pipe([[0, 0.53, 0.1, 0.014, 0.014], [0, 0.545, 0, 0.018, 0.018], [0, 0.53, -0.1, 0.016, 0.01], [0, 0.5, -0.17, 0.004, 0.004]], 7, STEEL, L.weapon, { cap: true, foot: true }); };

const labourer = { coat: TAN, low: 0, legs: LINEN, shin: TAN, chest: TAN, sleeve: TAN, belt: RED, skin: TAN, baggy: 0.012, hat: 'cloth', bare: true };
const horseman = () => person({ coat: WAR, low: 0.3, wide: 0.165, belt: DARK, sleeve: PLATE, legs: PLATE, hat: 'morion', more: harness });
const MAKE = {
  janissary: () => person({ low: 0.24, wide: 0.185, front: 0.17, legs: LINEN, shin: LINEN, boot: OCHRE, cuff: RED, belt: GOLD, baggy: 0.016, face: FACE.moustache, hat: 'felt', tool: musket, more: (m) => { slung(m); flask(m); } }),
  swimmer: () => person({ low: 0.3, wide: 0.15, cuff: SKIN, belt: RED, hat: 'turban' }),
  sipahi: () => person({ low: 0.17, wide: 0.19, legs: RED, shin: OCHRE, boot: BOOT, belt: RED, baggy: 0.012, hat: 'turban', tool: (m) => spear(m, 1.0), more: (m) => { shield(m, 0.17, SECOND); slung(m); } }),
  volunteer: () => person({ low: 0.2, wide: 0.18, legs: LINEN, shin: SKIN, belt: RED, cuff: SKIN, baggy: 0.02, hat: 'turban', hatOf: [SECOND, CREAM], tool: sabre }),
  corsair: () => person({ low: 0.33, wide: 0.155, legs: CREAM, shin: SKIN, boot: BOOT, belt: OCHRE, sleeve: CREAM, baggy: 0.03, hat: 'turban', hatOf: [CREAM, RED, 1.06], tool: sabre, more: (m) => { shield(m, 0.13, WOOD); } }),
  garrison: () => person({ coat: WAR, low: 0.3, wide: 0.165, legs: PLATE, shin: PLATE, boot: DARK, sleeve: PLATE, belt: DARK, hat: 'morion', tool: (m) => spear(m, 1.35), more: harness }),
  shooter: () => person({ coat: WAR, low: 0.3, wide: 0.165, legs: BREECH, shin: LINEN, belt: DARK, sleeve: COAT, baggy: 0.022, hat: 'morion', tool: musket, more: flask }),
  knight: () => person({ coat: BLACK, low: 0.12, wide: 0.19, legs: BRIGHT, shin: BRIGHT, sleeve: BRIGHT, belt: GOLD, face: FACE.old, hat: 'helm', tool: (m) => spear(m, 0.95), more: (m) => { // the white cross of the Order on the black habit
    for (const s of [-1, 1]) { const z = s * 0.099; for (const [x0, y0, x1, y1] of [[0, 0.7, 0, 0.785], [0, 0.7, 0, 0.6], [0, 0.7, 0.085, 0.7], [0, 0.7, -0.085, 0.7]]) m.pipe([[x0, y0, z, 0.008, 0.004], [x1, y1, z * (x1 ? 0.8 : 0.96), 0.026, 0.004]], 6, CREAM, L.body, { cap: true }); }
  } }),
  militia: () => person({ low: 0.3, wide: 0.15, legs: BREECH, shin: SKIN, belt: SECOND, cuff: SKIN, baggy: 0.012, hat: 'cap', hatOf: [SECOND], tool: (m) => spear(m, 0.6, 0.35) }),
  hand: () => person(labourer), digger: () => person({ ...labourer, tool: spade }), mason: () => person({ ...labourer, tool: basket }),
  woman: () => person({ low: 0.04, wide: 0.19, legs: LINEN, shin: SKIN, belt: DARK, chest: SECOND, sleeve: CREAM, cuff: SKIN, face: FACE.bare, hat: 'veil' }),
  water: () => person({ low: 0.04, wide: 0.19, legs: LINEN, shin: SKIN, belt: DARK, chest: SECOND, sleeve: CREAM, cuff: SKIN, face: FACE.bare, hat: 'veil', tool: jar }),
  rider: () => mounted(horseman()), bearer: () => mounted(horseman(), true), ...BEASTS,
};
export const CARVED = Object.keys(MAKE);
/** One kind of man or beast drawn round. Made when he is first needed. `fine`: 1 for the nearest, less for the crowd. */
export const carve = (kind, fine = 1) => atGrain(fine, MAKE[kind]);
