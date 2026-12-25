// A left hand and forearm as measured pieces, in centimetres: the wrist joint is at 0, the fingers run along +x and the
// thumb is on the +y side. Everything the picture shows is worked out from this file.
const RAD = Math.PI / 180;
const along = ([x, y], angle, length) => [x + Math.cos(angle * RAD) * length, y + Math.sin(angle * RAD) * length];

/** A long bone: where it starts and ends, how wide at the start, the middle and the end, and how much of it is hard wall. */
const bone = (from, to, start, middle, end, wall = 0.42) => ({ from, to, start, middle, end, wall });

// Each finger: where its first bone starts, then angle, length, and half-widths for each bone out to the tip.
const FINGERS = [
  { base: [2.75, 2.75], parts: [[46, 4.4, 0.78, 0.46, 0.72], [33, 3.1, 0.7, 0.4, 0.55], [27, 2.3, 0.62, 0.3, 0.36]] },
  { base: [3.55, 1.55], parts: [[9, 6.5, 0.78, 0.4, 0.74], [9, 3.9, 0.7, 0.4, 0.54], [6, 2.3, 0.56, 0.32, 0.42], [4, 1.7, 0.46, 0.22, 0.32]] },
  { base: [3.5, 0.35], parts: [[2.5, 6.3, 0.72, 0.4, 0.74], [2.5, 4.3, 0.7, 0.42, 0.56], [1.5, 2.7, 0.58, 0.34, 0.44], [1, 1.8, 0.48, 0.24, 0.34]] },
  { base: [3.4, -0.75], parts: [[-4.5, 5.6, 0.62, 0.34, 0.66], [-4.5, 4.0, 0.64, 0.38, 0.52], [-4, 2.5, 0.54, 0.31, 0.42], [-3, 1.75, 0.46, 0.23, 0.33]] },
  { base: [3.05, -1.75], parts: [[-13.5, 5.2, 0.62, 0.33, 0.62], [-15, 3.2, 0.58, 0.33, 0.44], [-13, 1.8, 0.45, 0.27, 0.36], [-11, 1.55, 0.38, 0.19, 0.28]] },
];
const GAP = 0.22;

/** The bones of each finger, joined end to end with the small dark gap where the cartilage is. */
export const fingers = FINGERS.map(({ base, parts }) => { let at = base; return parts.map(([angle, length, start, middle, end]) => { const from = at, to = along(from, angle, length); at = along(to, angle, GAP); return bone(from, to, start, middle, end); }); });

/** The eight small bones of the wrist: centre, half-length, half-width, turn. */
export const WRIST = [
  [0.95, 1.55, 1.15, 0.72, 35], [0.55, 0.15, 0.78, 0.8, 0], [0.95, -1.15, 0.66, 0.72, -20], [1.15, -1.62, 0.44, 0.42, 0],
  [2.05, 2.35, 0.68, 0.74, 30], [2.7, 1.5, 0.52, 0.58, 10], [2.15, 0.4, 1.22, 0.66, 4], [2.25, -0.85, 0.92, 0.76, -12],
];

/** The two bones of the forearm. The first is the one that is broken, just above the wrist. */
export const RADIUS = bone([-16, 1.25], [-0.55, 1.0], 0.8, 0.72, 1.5, 0.36), ULNA = bone([-16, -1.35], [-0.75, -1.75], 0.8, 0.6, 0.82, 0.36);
export const BREAK = -2.35;
export const bones = [RADIUS, ULNA, ...fingers.flat()];

/** The flesh: fat lines that melt into one another. Each is from, to, and the two half-widths. */
export const flesh = [
  [[-16, 0], [-3, -0.1], 3.5, 2.95], [[-3, -0.1], [1.2, 0.2], 2.85, 2.85], [[1, 0.2], [8.4, 0.1], 3.0, 3.5], [[1.5, 1.6], [5.2, 4.6], 1.9, 1.35],
  ...fingers.map((f, i) => { const tip = f[f.length - 1].to, angle = [27, 4, 1, -3, -11][i]; return [f[1].from, along(tip, angle, 0.02), i ? [0, 1.08, 1.12, 1.05, 0.95][i] : 1.2, i ? [0, 0.74, 0.78, 0.74, 0.66][i] : 0.9]; }),
];

const bend = (points, steps = 10) => { const out = [], p = [points[0], ...points, points[points.length - 1]]; for (let i = 1; i < p.length - 2; i++) for (let k = 0; k < steps; k++) { const t = k / steps, c = (j) => 0.5 * (2 * p[i][j] + (p[i + 1][j] - p[i - 1][j]) * t + (2 * p[i - 1][j] - 5 * p[i][j] + 4 * p[i + 1][j] - p[i + 2][j]) * t * t + (3 * p[i][j] - p[i - 1][j] - 3 * p[i + 1][j] + p[i + 2][j]) * t ** 3); out.push([c(0), c(1)]); } out.push(points[points.length - 1]); return out; };

/** No artery is a ruled line: each one sways a little on its way. */
const wander = (points, seed) => { let gone = 0; return points.map(([x, y], i) => { const [u, v] = points[Math.min(points.length - 1, i + 1)], [a, b] = points[Math.max(0, i - 1)], l = Math.hypot(u - a, v - b) || 1; if (i) gone += Math.hypot(x - points[i - 1][0], y - points[i - 1][1]); const edge = Math.min(1, gone, (points.length - 1 - i) * 0.3), off = (Math.sin(gone * 1.9 + seed * 90) * 0.05 + Math.sin(gone * 4.3 + seed * 50) * 0.022) * edge; return [x - ((v - b) / l) * off, y + ((u - a) / l) * off]; }); };

/**
 * The arteries: two come down the forearm, meet in an arch across the palm, and send a pair up the sides of each finger.
 * Each is { points, start, end (half-widths), from } where `from` is how far the blood has come when it reaches it.
 */
export function arteries() {
  const out = [], length = (p) => p.slice(1).reduce((s, [x, y], i) => s + Math.hypot(x - p[i][0], y - p[i][1]), 0);
  const add = (points, start, end, from) => { const b = wander(bend(points), start), l = length(b); out.push({ points: b, start, end, from, length: l }); return from + l; };
  const radial = add([[-16, 2.2], [-9, 2.45], [-3.5, 2.55], [-0.4, 2.45], [1.5, 1.35]], 0.125, 0.1, 0), ulnar = add([[-16, -2.3], [-9, -2.55], [-3, -2.75], [0.6, -2.5], [3.6, -2.35], [5.9, -1.5]], 0.13, 0.105, 0);
  const arch = add([[5.9, -1.5], [6.7, -0.5], [6.8, 0.7], [6.2, 1.8], [5.2, 2.5], [4.2, 2.75], [2.9, 2.3], [1.5, 1.35]], 0.105, 0.05, ulnar), deep = add([[1.5, 1.35], [3.7, 1.15], [4.9, 0.2], [4.95, -0.9], [4.4, -1.9], [3.3, -2.37]], 0.075, 0.03, radial);
  void deep; const spread = arch - ulnar;
  fingers.forEach((f, i) => {
    const first = f[1], tip = f[f.length - 1].to, angle = Math.atan2(tip[1] - first.from[1], tip[0] - first.from[0]), side = (p, w) => [p[0] - Math.sin(angle) * w, p[1] + Math.cos(angle) * w];
    const root = [[5.2, 2.5], [6.6, 1.25], [6.8, 0.3], [6.6, -0.7], [5.9, -1.5]][i], when = ulnar + spread * [0.9, 0.62, 0.42, 0.2, 0.0][i];
    for (const s of [-1, 1]) add([root, side([(root[0] + first.from[0]) / 2 + 0.2, (root[1] + first.from[1]) / 2], s * 0.62), side(first.from, s * 0.86), side(first.to, s * 0.68), ...(f[2] && f[3] ? [side(f[2].to, s * 0.56)] : []), side(tip, s * 0.3), side([tip[0] + Math.cos(angle) * 0.18, tip[1] + Math.sin(angle) * 0.18], 0)], 0.058, 0.026, when);
  });
  // Small branches off the forearm and the palm.
  const twig = (at, angle, reach, w, from, depth) => { const p = [at]; let a = angle; for (let i = 1; i <= 3; i++) { a += Math.sin(at[0] * 7 + i * 2.3 + angle) * 0.32; p.push([p[i - 1][0] + (Math.cos(a) * reach) / 3, p[i - 1][1] + (Math.sin(a) * reach) / 3]); } const when = add(p, w, w * 0.45, from); if (depth) for (const s of [-0.5, 0.55]) twig(p[2 + (s > 0 ? 1 : 0)], a + s, reach * 0.55, w * 0.55, when, depth - 1); };
  for (const [x, y, angle, reach, from] of [[-12.6, 2.42, -0.5, 2.6, 3.4], [-9.4, 2.45, -0.55, 2.4, 6.6], [-6.2, 2.52, -0.6, 2.3, 9.8], [-3.2, 2.55, -0.7, 1.9, 12.8], [-13.6, -2.4, 0.5, 2.4, 2.4], [-10.2, -2.52, 0.55, 2.5, 5.8], [-7, -2.65, 0.6, 2.3, 9], [-3.8, -2.72, 0.6, 2.1, 12.2], [-0.8, -2.6, 0.7, 1.8, 15.2], [0.9, 1.75, -0.5, 1.6, 17], [4.95, 0.1, -0.1, 1.5, 21], [4.9, -0.9, 0.1, 1.3, 22]]) twig([x, y], angle, reach, 0.042, from, 2);
  return out;
}
export const REACH = Math.max(...arteries().map((a) => a.from + a.length));
