// The carver's shop: the shapes every battle's near.js makes its people and beasts from. Limbs are carved along their own bone (y
// runs down it, z is the front of a leg and the outside of an elbow); trunks stand on the hips; heads are in head-heights with the
// face towards -z. engine/bones.js bends them. Colours here are not colours yet: each names a dye of that battle's figures.js and
// what the thing is made of.
import { atGrain, carver, faces } from './chisel.js';
import { BONE as B, HORSE } from './bones.js';

export const PIN = 10; // numbers a corner: place, facing, dye, matter, bone, spare
const { sin, cos, PI, abs, max, min, round } = Math, two = (n) => n.toString(16).padStart(2, '0');
export const span = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
export const TRUNK = [[-3, 10.5, 8.6], [3, 10.6, 8.6], [8, 10.8, 8.8], [14, 12.6, 10.4], [20, 14.2, 11.2], [26, 14.6, 10.6], [30, 12.6, 8.6], [33, 8.6, 6.8], [35.6, 5.6, 5.4]];
export const HY = 6.5; // a horse is carved in horse-heights, this far off the ground

/** A set of tools for one battle, whose dyes are called `slots` and whose matters `mats`. */
export function anatomy(slots, mats) {
  // A crowd's carving is plain: it leaves out what nobody could see. The furthest crowd's is bare as well, and leaves out nearly
  // everything. `hem` is how long the skirt being carved is.
  const is = { plain: false, bare: false, hem: 15 };
  const of = (slot, mat, spare = 0) => `#${two(slots.indexOf(slot) * 8)}${two(mats[mat] * 8)}${two(Math.round(spare * 200))}`;
  const small = (f) => { if (!is.plain) f(); };

  const SPARE = { [B.skirt]: (p) => max(0, -p[1] / is.hem), [B.string]: (p) => p[1], [B.tail]: (p) => p[1], [B.rein]: (p) => p[2], [B.trunk]: (p) => p[1] / 118, [B.drape]: (p) => min(1, max(0, (132 - p[1]) / 60)), [B.trapper]: (p) => min(1, max(0, (76 - p[1]) / 48)) };
  function pack(m) {
    const v = m.v, n = v.length / 10, out = new Float32Array(n * PIN), p = [0, 0, 0];
    for (let i = 0, o = 0; i < v.length; i += 10, o += PIN) {
      const bone = v[i + 9], l = Math.hypot(v[i + 3], v[i + 4], v[i + 5]) || 1, head = bone === B.head;
      p[0] = v[i]; p[1] = v[i + 1]; p[2] = v[i + 2];
      out[o] = head ? p[0] * 100 : p[0]; out[o + 1] = head ? p[1] * 100 - 82 : p[1]; out[o + 2] = head ? -p[2] * 100 : p[2];
      out[o + 3] = v[i + 3] / l; out[o + 4] = v[i + 4] / l; out[o + 5] = ((head ? -1 : 1) * v[i + 5]) / l;
      out[o + 6] = round((v[i + 6] * 255) / 8); out[o + 7] = round((v[i + 7] * 255) / 8); out[o + 8] = bone; out[o + 9] = SPARE[bone]?.(p) ?? (v[i + 8] * 255) / 200;
    }
    return { v: out, count: n };
  }
  // A crowd's carving keeps the ends of a shape and every other ring between them.
  const fewer = (rings) => (is.bare && rings.length > 3 ? [rings[0], rings[rings.length >> 1], rings[rings.length - 1]] : is.plain && rings.length > 3 ? rings.filter((_, i) => i === 0 || i === rings.length - 1 || i % 2 === 1) : rings);
  function tool(trunk) {
    const m = carver(trunk), { round: turn, pipe } = m;
    m.round = (rings, ...rest) => turn.call(m, fewer(rings), ...rest); m.pipe = (rings, ...rest) => pipe.call(m, fewer(rings), ...rest);
    return m;
  }
  const both = (f) => { f(1, 0); f(-1, 1); };

  const trunkRings = (grow = 0, from = -9) => TRUNK.filter(([y]) => y > from).map(([y, w, d]) => [0, y, y > 10 && y < 28 ? 0.8 : 0, w + grow, d + grow]);
  // Cloth from the belt down, in pleats that open towards the hem, which can be cut in tongues.
  function skirt(m, long, wide, colour, { cut = 0, pleats = 9, top = 11.4, up = 2 } = {}) {
    const n = is.plain ? 9 : faces(36), rows = is.plain ? 2 : 5; is.hem = long;
    m.skin(span(rows, (u) => Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) / n) * PI * 2, r = (top + (wide - top) * u ** 0.75) * (1 + 0.07 * u * cos(a * pleats)), tongue = cut && u === 1 ? cut * cos(a * 14) : 0; return [cos(a) * r, up - (long + up) * u + tongue, sin(a) * r * 0.82]; })), colour, B.skirt);
  }
  const hand = (m, F, colour, cuff = null) => {
    m.round([[0, 17.5, 0, 2.6, 2.8], [0, 20, 0.2, 3.0, 3.6], [0, 23, 0.4, 3.0, 3.9], [0, 25.6, 0.3, 2.3, 3.0]], 8, colour, F, { cap: true });
    small(() => { m.pipe([[1.2, 19, 2.6, 1.1], [2.8, 21.4, 3.6, 1.1], [2.6, 23.6, 3.0, 0.8]], 5, colour, F, { cap: true }); for (let k = 0; k < 4; k++) m.pipe([[-2.4, 20.6 + k * 1.35, 1.6, 0.8], [-3.4, 20.8 + k * 1.35, 0, 0.9], [-2.4, 20.9 + k * 1.35, -2.4, 0.8], [0.4, 20.9 + k * 1.35, -3.6, 0.75]], 5, colour, F, { cap: true, foot: true }); });
    if (cuff) m.round([[0, 10, 0, 4.4, 4.7], [0, 12, 0, 4.0, 4.4], [0, 16, 0, 3.1, 3.4], [0, 18.6, 0, 3.0, 3.4]], 10, cuff, F, { foot: true });
  };
  // What a man, a beast and their heads are made of, whichever battle they are in.
  const FACE = of('skin', 'face'), GOLD = of('gold', 'gold'), H = B.head;
  function face(m) {
    m.round([[0, 0.8, 0.006, 0.036, 0.037], [0, 0.84, 0.004, 0.036, 0.04], [0, 0.854, -0.008, 0.036, 0.046], [0, 0.868, -0.008, 0.046, 0.058], [0, 0.888, -0.005, 0.054, 0.065], [0, 0.91, -0.002, 0.0585, 0.068], [0, 0.935, 0, 0.061, 0.069], [0, 0.965, 0, 0.061, 0.069], [0, 0.99, 0.002, 0.046, 0.054]], 14, FACE, H, { cap: true });
    small(() => { const tip = [0, 0.902, -0.09], top = [0, 0.93, -0.067]; for (const s of [-1, 1]) { m.tri(top, tip, [s * 0.013, 0.899, -0.066], [s * 0.8, 0.25, -0.6], FACE, H).tri(tip, [0, 0.896, -0.066], [s * 0.013, 0.899, -0.066], [0, -1, -0.3], FACE, H); m.round([[s * 0.062, 0.898, 0.008, 0.004, 0.006], [s * 0.066, 0.91, 0.01, 0.006, 0.012], [s * 0.063, 0.931, 0.012, 0.004, 0.008]], 6, FACE, H, { cap: true }); } });
  }
  // Cloth or mail about a face: rows [height, half width, half depth, z, how far the opening reaches round from the front].
  function framed(m, rows, colour) {
    const n = is.plain ? 8 : faces(18), ring = ([y, w, d, z, open]) => Array.from({ length: n + 1 }, (_, k) => { const a = -PI / 2 + open + (k / n) * (PI * 2 - open * 2); return [cos(a) * w, y, z + sin(a) * d]; }), R = rows.map(ring);
    for (let r = 0; r < R.length - 1; r++) for (let k = 0; k < n; k++) { const a = R[r][k], b = R[r][k + 1], c = R[r + 1][k + 1], d = R[r + 1][k], f = (p) => [p[0] * 6, (p[1] - 0.86) * 3, (p[2] - 0.01) * 6]; m.face(a, b, c, f(a), f(b), f(c), colour, H).face(a, c, d, f(a), f(c), f(d), colour, H); }
  }
  // A horse, bare but for its bridle (or without one). `sock` is the dye of its legs below the knee.
  function horse({ sock = 'horse', bridle = true } = {}) {
    const m = tool(), hide = (y, z) => [y * 100 - HY, -z * 100], HIDE = of('horse', 'hide'), SOCK = of(sock, 'hide'), MANE = of('mane', 'hair'), HOOF = of('black', 'leather'), N = B.neck, P = B.poll, n = is.plain ? 8 : faces(20);
    const at = (o) => (p) => { const [y, z] = hide(p[0], p[1]); return [0, y - o[1], z - o[2], p[2] * 100, (p[3] ?? p[2]) * 100]; }, inNeck = at(HORSE.neck), top = [0, HORSE.neck[1] + HORSE.poll[1], HORSE.neck[2] + HORSE.poll[2]], inHead = at(top);
    const hull = fewer([[0.83, 0.6, 0.03, 0.04], [0.82, 0.57, 0.1, 0.11], [0.815, 0.48, 0.155, 0.165], [0.805, 0.34, 0.178, 0.18], [0.785, 0.16, 0.168, 0.168], [0.765, -0.04, 0.17, 0.182], [0.765, -0.22, 0.165, 0.2], [0.79, -0.36, 0.148, 0.195], [0.82, -0.46, 0.11, 0.155], [0.84, -0.52, 0.05, 0.08]]);
    m.skin(hull.map(([y, z, w, h]) => Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) / n) * PI * 2, s = sin(a), [Y, Z] = hide(y, z); return [cos(a) * w * 100 * (s < 0 ? 1 : 1 - 0.2 * s), Y + s * h * 100, Z]; })), HIDE, B.body, { cap: true, foot: true });
    m.pipe([[0.82, -0.3, 0.105, 0.18], [0.94, -0.44, 0.085, 0.155], [1.07, -0.545, 0.067, 0.125], [1.18, -0.61, 0.057, 0.1], [1.27, -0.655, 0.047, 0.076]].map(inNeck), 14, HIDE, N, { cap: true });
    m.pipe([[1.295, -0.625, 0.034, 0.04], [1.27, -0.685, 0.054, 0.077], [1.215, -0.76, 0.053, 0.08], [1.15, -0.835, 0.041, 0.06], [1.085, -0.905, 0.036, 0.046], [1.04, -0.95, 0.037, 0.043], [1.012, -0.976, 0.026, 0.028]].map(inHead), 14, HIDE, P, { foot: true, cap: true });
    small(() => { for (const s of [-1, 1]) {
      m.pipe([[1.29, -0.655, 0.018, 0.012], [1.335, -0.662, 0.02, 0.011], [1.39, -0.672, 0.002]].map(inHead).map(([, ...r], i) => [s * (3.4 + i * 1.1), ...r]), 6, HIDE, P);
      m.pipe([[s * 4.4, 0, 0, 1.4, 1.2], [s * 5.4, 0, 0, 0.9, 0.8]].map(([x, , , ...r]) => { const [, y, z] = inHead([1.235, -0.765, 0]); return [x, y, z, ...r]; }), 7, HOOF, P, { cap: true });
      if (!bridle) continue;
      const h = (y, z, x, r = 0.65) => { const [, Y, Z] = inHead([y, z, 0]); return [s * x, Y, Z, r]; }; // bridle
      m.pipe([h(1.31, -0.645, 5), h(1.23, -0.72, 5.9), h(1.085, -0.88, 4.5)], 5, HOOF, P).pipe([h(1.15, -0.885, 0.1), h(1.125, -0.86, 4.5), h(1.07, -0.835, 0.1)], 5, HOOF, P).pipe([h(1.09, -0.89, 4.2, 1.2), h(1.09, -0.89, 5.6, 0.9)], 7, GOLD, P, { cap: true });
      for (let i = 0; i < 6; i++) { const u = i / 6, q = (i + 1) / 6; m.quad([s, -0.45, u], [s, 0.45, u], [s, 0.45, q], [s, -0.45, q], [s, 0.3, 0], HOOF, B.rein); }
    } });
    m.pipe([[1.0, -0.3, 0.014, 0.04], [1.12, -0.42, 0.024, 0.058], [1.25, -0.525, 0.024, 0.052], [1.335, -0.61, 0.018, 0.036]].map(inNeck), 7, MANE, N, { cap: true, foot: true }); m.pipe([[1.335, -0.6, 0.018, 0.03], [1.31, -0.69, 0.018, 0.02], [1.22, -0.755, 0.004]].map(inHead), 6, MANE, P, { cap: true, foot: true });
    for (let i = 0; i < 4; i++) {
      const U = B.legA + i, L = B.lowA + i;
      if (i < 2) m.round([[0, -14, 0, 5.4, 9.6], [0, 0, 0, 6.6, 9.8], [0, 12, 0, 5.0, 6.8], [0, 24, 0, 3.7, 4.5], [0, 31, 0, 3.7, 4.4]], 12, HIDE, U); else m.round([[0, -16, 0, 6.0, 13], [0, -2, 0, 7.6, 14], [0, 10, 0, 5.8, 9.4], [0, 21, 0, 3.9, 5.8], [0, 31, -0.4, 3.6, 4.8]], 12, HIDE, U);
      m.round([[0, -3, 0, 3.5, 4.2], [0, 1, 0.3, 3.8, 4.7], [0, 5, 0, 3.0, 3.7], [0, 17, 0, 2.3, 2.8], [0, 24, 0, 2.9, 3.4], [0, 28, 0.6, 2.6, 3.2]], 10, SOCK, L); m.round([[0, 27, 0.8, 3.1, 3.7], [0, 29, 1.2, 3.6, 4.2], [0, 34, 2.2, 4.7, 5.6]], 10, HOOF, L, { cap: true });
      small(() => m.round([[0, 22.5, -0.6, 3.1, 3.7], [0, 25, -1.4, 3.9, 4.9], [0, 29, -1, 4.0, 4.6]], 8, MANE, L)); // feather at the heel
    }
    const N2 = is.plain ? 4 : 9; m.skin(span(N2, (u) => { const r = [1.6, 3.0, 4.4, 5.0, 5.2, 4.9, 4.2, 3.2, 2.0, 0.6][Math.round(u * 9)]; return Array.from({ length: is.plain ? 5 : 8 }, (_, k) => { const a = (k / (is.plain ? 5 : 8)) * PI * 2; return [cos(a) * r, u, sin(a) * r * 0.8]; }); }), MANE, B.tail);
    return m;
  }
  const shell = (m, rows, colour, bone, open) => { // cloth hung over a back: an arch of points in each row, from one hem to the other
    const n = is.plain ? 8 : 18, R = rows.map(([z, y, w, h, low, flare]) => Array.from({ length: n + 1 }, (_, k) => { const u = (k / n) * 2 - 1, q = abs(u), side = q > 0.45 ? (q - 0.45) / 0.55 : 0, a = min(1, q / 0.45) * PI * 0.5; return [Math.sign(u) * (sin(a) * w + side * flare), side ? y - (y - low) * side : y + cos(a) * h, z]; }));
    for (let r = 0; r < R.length - 1; r++) for (let k = 0; k < n; k++) {
      const nn = (i, j) => { const a = R[i][max(0, j - 1)], b = R[i][min(n, j + 1)], c = R[max(0, i - 1)][j], d = R[min(R.length - 1, i + 1)][j], u = [0, 1, 2].map((q) => b[q] - a[q]), v = [0, 1, 2].map((q) => d[q] - c[q]), t = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], p = R[i][j]; return t[0] * p[0] + t[1] * (p[1] - 60) < 0 ? t.map((x) => -x) : t; };
      const a = R[r][k], b = R[r][k + 1], c = R[r + 1][k + 1], d = R[r + 1][k]; m.face(a, b, c, nn(r, k), nn(r, k + 1), nn(r + 1, k + 1), colour, bone).face(a, c, d, nn(r, k), nn(r + 1, k + 1), nn(r + 1, k), colour, bone);
    }
  };
  /** What near.js hands to the drawing: the names of its parts, and carve(name, fine). `fine`: 1 for the nearest, less for a crowd. */
  const shop = (make) => ({ CARVED: Object.keys(make), carve(name, fine = 1) { is.plain = fine < 0.5; is.bare = fine < 0.25; try { return atGrain(fine, make[name]); } finally { is.plain = is.bare = false; } } });
  return { is, of, small, pack, tool, both, trunkRings, skirt, hand, face, framed, horse, shell, shop };
}
