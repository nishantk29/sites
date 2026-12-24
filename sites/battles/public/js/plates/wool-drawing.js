// Agincourt, drawn to be sewn: flat shapes of dyed wool, each with the way its stitches run, and outlines to sew over
// them. Units are a hundredth of the picture's height.
export const HEIGHT = 100;
export const DYES = { madder: [0.70, 0.17, 0.10], rose: [0.80, 0.40, 0.29], weld: [0.90, 0.67, 0.22], woad: [0.17, 0.33, 0.55], sky: [0.42, 0.60, 0.68], green: [0.27, 0.42, 0.22], moss: [0.45, 0.53, 0.25], cream: [0.93, 0.87, 0.72], skin: [0.90, 0.70, 0.52], brown: [0.38, 0.22, 0.12], tan: [0.62, 0.42, 0.24], grey: [0.62, 0.65, 0.66], steel: [0.76, 0.81, 0.83], ink: [0.09, 0.075, 0.085] };

/** A smooth line through points; closed for a shape, open for a line. */
export function smooth(points, closed = false, per = 7) {
  const n = points.length, out = [], at = (i) => (closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < per; k++) { const t = k / per, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); }
  }
  if (!closed) out.push(points[n - 1]);
  return out;
}

/** Collects shapes and lines, placed and scaled; `when` is their turn to be sewn. */
export function sampler() {
  const shapes = [], lines = [];
  const pen = (x, y, s = 1, flip = 1, when = 0) => {
    const put = ([u, v]) => [x + u * s * flip, y + v * s];
    return {
      fill(points, dye, angle = 0, { straight = false, edge = 'ink', weight = 0.62 } = {}) {
        const outline = (straight ? points : smooth(points, true)).map(put);
        shapes.push({ outline, dye, angle: flip < 0 ? Math.PI - angle : angle, when });
        if (edge) lines.push({ points: outline.concat([outline[0]]), dye: edge, weight, when: when + 0.35, over: shapes.length });
      },
      line(points, dye = 'ink', weight = 0.62, { straight = false, late = 0.4 } = {}) { lines.push({ points: (straight ? points : smooth(points)).map(put), dye, weight, when: when + late, over: shapes.length }); },
    };
  };
  return { shapes, lines, pen };
}

const HORSE = [[3, 23], [5, 17], [11, 10.5], [15, 7], [16.5, 1.5], [20, 6.5], [28, 10], [37, 18], [46, 22.5], [58, 23], [69, 19.5], [78, 23], [82, 31], [80.5, 40], [84, 46.5], [91, 52.5], [95, 60.5], [100, 64], [95, 67.5], [90, 63.5], [84, 56], [75, 50], [69, 43.5], [57, 43], [46, 41.5], [39, 41], [31, 45], [21, 46.5], [14, 51], [9, 58], [4.5, 56], [9, 47.5], [16, 41], [26, 38], [30, 32], [26.5, 24.5], [20, 21], [13, 25], [7, 27.5]];
const FAR_FORE = [[33, 36], [38, 42], [30, 50], [26, 58], [22, 66], [17, 67], [19, 61], [21, 53], [25, 45]];
const FAR_HIND = [[68, 38], [76, 42], [75, 51], [80, 59], [86, 66], [80, 68], [74, 62], [68, 53], [62, 44]];

/** A knight at the charge, facing left (flip to face right). */
export function knight(sew, x, y, s, { coat, trim, horse, when, flip = 1 }) {
  const p = sew.pen(x, y, s, flip, when);
  p.fill(FAR_FORE, 'brown', 1.2); p.fill(FAR_HIND, 'brown', 1.2);
  p.line([[78, 24], [88, 21], [95, 26], [103, 24]], 'ink', 1.5); p.line([[79, 26], [88, 24.5], [94, 30], [101, 30]], horse === 'cream' ? 'tan' : 'cream', 0.9);
  p.fill(HORSE, horse, 0.35);
  // Mane, eye, mouth and harness.
  for (let i = 0; i < 6; i++) p.line([[20 + i * 3.4, 6.8 + i * 1.9], [24 + i * 3.3, 8.5 + i * 2.2], [23.5 + i * 3, 14 + i * 2]], 'ink', 0.7);
  p.line([[11.6, 14.6], [12.8, 13.8], [14, 14.8]], 'ink', 0.8); p.line([[4.5, 23.4], [8, 23.6], [10, 22]], 'ink', 0.55);
  p.line([[9, 13], [10.5, 19], [12.5, 24.5]], 'madder', 1); p.line([[16, 7], [18, 14], [18.6, 21]], 'madder', 1); p.line([[10.5, 19], [24, 20], [42, 18]], 'madder', 0.9);
  // The painted cloth over the horse, cut in tongues along its hem.
  p.fill([[38, 18], [50, 21], [62, 21.5], [72, 19], [79, 25], [81, 34], [80, 45], [76, 40.5], [73, 48.5], [69, 41.5], [65, 49], [61, 42], [57, 49.5], [53, 42.5], [49, 49], [45, 41], [41, 46], [38, 38], [34, 41], [32, 32], [34, 24]], coat, 1.35);
  for (const [u, v] of [[42, 28], [53, 31], [64, 31], [74, 30], [47.5, 37.5], [58.5, 38], [69.5, 37]]) p.fill([[u, v - 3], [u + 2, v], [u, v + 3], [u - 2, v]], trim, 0, { straight: true, edge: null });
  // Leg and stirrup, then the body, arm and shield.
  p.fill([[47, 21], [53, 22], [50, 33], [45, 42], [39, 46.5], [37, 44], [42, 39], [44, 30]], 'steel', 1.8); p.line([[36.5, 47.5], [43, 47]], 'ink', 1, { straight: true });
  p.fill([[43, 23.5], [41.5, 14], [43, 4], [49, -0.5], [56, 2], [59, 10], [58, 19], [61, 26], [52, 25]], coat, 1.5);
  p.line([[43, 17], [50, 18.4], [58.4, 17.4]], 'weld', 1.1);
  p.line([[-31, 11.6], [20, 11], [72, 10.2]], 'cream', 1.5); p.line([[-31, 12.7], [20, 12.1], [72, 11.3]], 'ink', 0.6);
  p.fill([[-40, 11.6], [-31, 9.4], [-29, 11.6], [-31, 13.8]], 'steel', 0, { straight: true });
  p.fill([[-28, 12.4], [-14, 12.4], [-15.5, 16.5], [-13.5, 20], [-21, 18.4], [-28, 21]], trim, 0.1, { straight: true });
  p.fill([[51, 4], [55, 7], [53, 13], [46, 15], [40, 13], [39.4, 9.4], [45, 10]], 'steel', 0.3); p.fill([[37, 8.6], [41, 8], [41.6, 13], [37.6, 13.8]], 'steel', 1.2);
  p.fill([[29.5, 5], [39.5, 4.5], [41.5, 13], [38.5, 21.5], [34.5, 25.5], [30, 20], [28.4, 12]], trim, 1.45); p.line([[35, 5], [35, 24]], coat, 1.7); p.line([[29, 12.6], [41.2, 12.2]], coat, 1.7);
  // A bascinet with its pointed face.
  p.fill([[44, 1], [42, -4], [37.5, -5.6], [42.5, -9.6], [46, -15.5], [51.5, -14], [55, -7], [55, 0], [49, 2.6]], 'steel', 0.9); p.line([[42.4, -7.6], [47, -7.4]], 'ink', 0.95); p.line([[41, -4.6], [43, -4.3]], 'ink', 0.5); p.line([[48.6, -14.6], [49, -6], [47, 1.4]], 'ink', 0.5);
}

/** An English archer at full draw, facing right. */
export function archer(sew, x, y, s, { coat, hose, hood, when, lift = 0 }) {
  const p = sew.pen(x, y, s, 1, when);
  p.fill([[-1, 1], [5.5, 2], [9.5, 12], [12, 22], [16.5, 24.6], [15, 26.6], [8.6, 26], [4.6, 13]], hose, 1.3); p.fill([[-5, 0], [2.5, 1], [1.2, 12], [-3, 21], [0.6, 25], [-0.6, 26.8], [-8, 26.2], [-7, 20], [-5, 11]], hose, 1.6);
  p.fill([[-5.6, -18], [0.5, -20], [5, -17], [5.6, -7], [8.2, 4], [3, 6.2], [-2, 5], [-7.6, 5.6], [-6, -6]], coat, 1.5); p.line([[-6, -4], [0, -2.6], [5.8, -4]], 'ink', 1.05);
  // Arrows through the belt.
  for (let i = 0; i < 4; i++) p.line([[-3.6 + i * 1.3, 2.4], [-6.4 + i * 1.1, -8]], i % 2 ? 'cream' : 'weld', 0.55, { straight: true });
  const up = lift, q = sew.pen(x + 0.5 * s, y - 15 * s, s, 1, when), turn = ([u, v]) => [u * Math.cos(up) - v * Math.sin(up), u * Math.sin(up) + v * Math.cos(up)];
  // The bow is taller than the man; the string comes back to his ear.
  const bow = [[7, -23], [11.4, -17], [15, -8], [16, 0], [15, 8], [11.4, 17], [7, 23]].map(turn);
  q.line([[7, -23], [-4.6, -0.4], [7, 23]].map(turn), 'cream', 0.42, { straight: true }); q.line(bow, 'tan', 1.75); q.line(bow, 'ink', 0.45);
  q.line([[-4.6, -0.4], [20.5, -0.4]].map(turn), 'cream', 0.8, { straight: true }); q.fill([[20, -1.7], [24, -0.4], [20, 0.9]].map(turn), 'steel', 0, { straight: true, weight: 0.4 });
  q.fill([[0, -3.4], [8, -2.6], [15.4, -1.6], [16.6, 0.8], [8, 1.5], [0, 1.8]].map(turn), coat, up + 0.1); q.fill([[14.6, -2], [17.4, -1.8], [17.8, 1.2], [14.8, 1.4]].map(turn), 'skin', 0, { weight: 0.45 });
  q.fill([[-1.4, -3.4], [-7, -5.8], [-12.4, -4.6], [-11, -2], [-6.4, -2.2], [-5.4, 0.8], [-3, 1], [-1.6, 0]].map(turn), coat, up + 0.3); q.fill([[-5.8, -2], [-3.6, -1.8], [-3.4, 0.9], [-5.8, 0.8]].map(turn), 'skin', 0, { weight: 0.45 });
  p.fill([[-2.6, -18], [-3.4, -23.6], [-0.4, -27.4], [4, -26.4], [5.4, -22.6], [6.4, -20.8], [5, -19.8], [4.4, -17.4], [1, -16.6]], 'skin', 0.4);
  p.fill([[-4.8, -15.6], [-5.2, -23.6], [-1.4, -29], [4, -28.6], [5, -25.8], [1.2, -25], [0.2, -20.6], [2.4, -17], [1, -14.6]], hood, 1.1); p.line([[3.2, -23], [4.4, -23]], 'ink', 0.65, { straight: true });
}

/** A tree with its branches plaited, the way needlewomen of the time drew a wood. */
export function tree(sew, x, y, s, { leaf, when, flip = 1 }) {
  const p = sew.pen(x, y, s, flip, when);
  p.fill([[-4, 0], [-2.4, -14], [-3, -30], [-1, -44], [2, -44], [2.6, -30], [2.4, -14], [5, 0]], 'tan', 1.5);
  const limbs = [[[-1, -26], [-8, -34], [-17, -34], [-22, -43]], [[1, -22], [9, -30], [17, -29], [24, -37]], [[-1, -36], [-6, -48], [-14, -52], [-14, -62]], [[1, -34], [8, -44], [15, -48], [15, -58]], [[0, -42], [2, -54], [-3, -64], [1, -74]]];
  for (const limb of limbs) { p.line(limb, 'tan', 2.1); p.line(limb.map(([u, v]) => [u + 0.9, v + 0.7]), 'ink', 0.5); }
  for (const limb of limbs) { const [u, v] = limb[3], [a, b] = limb[2]; for (const [du, dv, r] of [[0, 0, 1], [(a - u) * 0.55 - 4, (b - v) * 0.4 - 3, 0.8], [(a - u) * 0.4 + 5, (b - v) * 0.45, 0.78]]) leafAt(p, u + du, v + dv, 6.4 * r, leaf); }
}
function leafAt(p, u, v, r, dye) {
  p.fill([[0, 6], [-5, 4], [-9, -1], [-5.5, -2.6], [-6, -8], [-1.6, -6.6], [0.4, -12], [2.8, -6.6], [7, -8], [5.8, -2.4], [9.4, -0.6], [5, 4.2]].map(([a, b]) => [u + a * r / 8, v + b * r / 8]), dye, 1.2, { weight: 0.5 });
  p.line([[u, v + r * 0.7], [u + 0.3, v - r * 0.8]], 'ink', 0.4, { straight: true });
}

/** A banner on a pole: George's cross for the English, lilies for the French. */
export function banner(sew, x, y, s, { field, sign, when, flip = 1 }) {
  const p = sew.pen(x, y, s, flip, when);
  p.line([[0, 0], [0, -58]], 'tan', 1.3, { straight: true });
  p.fill([[0.6, -57], [9, -58.5], [17, -56], [26, -57.5], [25, -49], [26, -40], [17, -38.4], [9, -40.6], [0.6, -39]], field, 0.05);
  if (sign === 'cross') { p.line([[2.4, -48.3], [9, -49.4], [17, -47.2], [24.4, -48.6]], 'madder', 2); p.line([[12.6, -56.4], [12.8, -48], [12.4, -41.2]], 'madder', 2); }
  else for (const [u, v] of [[6.5, -52], [18.5, -51], [12.5, -44]]) { p.line([[u, v - 3.4], [u, v + 3]], 'weld', 1.6); p.line([[u - 2.8, v - 1.2], [u - 1.8, v + 0.8], [u, v + 0.6], [u + 1.8, v + 0.8], [u + 2.8, v - 1.2]], 'weld', 0.95); }
}

/** The whole cloth for a picture this wide. */
export function cloth(W) {
  const sew = sampler(), wide = W > 200, low = 90;
  // The churned field: long wavering bands of brown and green.
  const land = sew.pen(0, 0, 1, 1, 0);
  for (const [k, [dye, top, wave]] of [['green', 80, 1.2], ['moss', 85, 1.5], ['tan', 89.5, 1.3], ['brown', 94.5, 1.2]].entries()) {
    const edge = Array.from({ length: Math.ceil(W / 9) + 3 }, (_, i) => [i * 9 - 9, top + Math.sin(i * 1.7 + k) * wave + Math.sin(i * 0.6 + k * 2) * wave]);
    land.fill([...smooth(edge), [W + 12, 112], [-12, 112]], dye, 0.04, { straight: true, edge: null }); land.line(edge, 'ink', 0.5, { late: 0.1 });
  }
  if (wide) {
    tree(sew, 13, 86, 0.98, { leaf: 'green', when: 0.3 }); tree(sew, W - 12, 86, 1, { leaf: 'moss', when: 1.2, flip: -1 });
    banner(sew, 38, 85, 1.15, { field: 'cream', sign: 'cross', when: 0.7 });
    [[34, 'madder', 'sky', 'weld'], [59, 'moss', 'madder', 'madder'], [84, 'woad', 'weld', 'cream'], [109, 'rose', 'woad', 'green']].forEach(([x, coat, hose, hood], i) => archer(sew, x + 6, low - 31 + (i % 2) * 3, 1.12, { coat, hose, hood, lift: -0.42 - (i % 2) * 0.07, when: 1 + i * 0.35 }));
    banner(sew, W - 40, 82, 1.1, { field: 'woad', sign: 'lily', when: 2.4, flip: -1 });
    knight(sew, W - 84, low - 57, 0.74, { coat: 'woad', trim: 'weld', horse: 'cream', when: 2.6 });
    knight(sew, W - 139, low - 51, 0.8, { coat: 'madder', trim: 'cream', horse: 'tan', when: 2.2 });
  } else {
    banner(sew, 7, 83, 1, { field: 'cream', sign: 'cross', when: 0.7 });
    archer(sew, 19, low - 29, 1.02, { coat: 'madder', hose: 'sky', hood: 'weld', lift: -0.45, when: 1 }); archer(sew, 38, low - 26, 1.02, { coat: 'woad', hose: 'weld', hood: 'cream', lift: -0.5, when: 1.4 });
    knight(sew, W - 58, low - 40.5, 0.54, { coat: 'madder', trim: 'cream', horse: 'cream', when: 2.2 });
  }
  // Sharpened stakes in front of the archers.
  const front = wide ? 133 : 56;
  for (let i = 0; i < (wide ? 6 : 3); i++) sew.pen(front + i * 5 - (i % 2) * 2, low + 1.5 + (i % 2) * 2.5, wide ? 1 : 0.8, 1, 1.8 + i * 0.08).fill([[-1.3, 0], [8.6, -17], [12.4, -21.4], [11, -15.4], [1.4, 1.2]], 'tan', -1.05, { straight: true });
  return sew;
}

/** The arrows: loosed together and flying side by side, so their threads lie in even arcs. */
export function volley(W, rand) {
  const wide = W > 200, rows = wide ? [[66, 9], [92, 9], [116, 9]] : [[42, 8]], reach = wide ? 118 : 44;
  return rows.flatMap(([x, n], r) => Array.from({ length: n }, (_, i) => {
    const k = i / (n - 1), x0 = x + k * 7, y0 = 34 - k * 9 - r * 1.5, x1 = x0 + reach + k * (wide ? 30 : 14) + rand() * 3;
    return { x0, y0, x1, y1: 24 + (1 - k) * (wide ? 24 : 22) + rand() * 4, top: 7 + r * 3.2 + (1 - k) * 9, when: 4.6 + r * 0.9 + i * 0.07 + rand() * 0.08 };
  }));
}
