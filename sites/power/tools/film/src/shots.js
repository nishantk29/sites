// The film's plan: camera moves, how the machine wakes up, and where the labels hang. Times are in seconds.
export const DUR = 24, FPS = 30, STEP = 4; // six steps of four seconds
const cl = (x) => Math.max(0, Math.min(1, x)), ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// [time, eye, target, vertical field of view, focus distance or 0 for the target, lens radius]
const WIDE = [
  [0.0, [-19.5, 7.6, 21.5], [-5.4, 4.6, 0], 34, 0, 0.03],
  [2.7, [-12.6, 6.8, 17.4], [-5.0, 4.9, 0], 35, 0, 0.03],
  [3.9, [-7.2, 4.4, 12.2], [-2.6, 2.0, 0.1], 35, 0, 0.026],
  [5.3, [-2.5, 2.6, 5.9], [-0.9, 0.3, 0.35], 36, 0, 0.018],
  [7.7, [-0.7, 2.3, 4.9], [-0.25, 0.28, 0.45], 36, 0, 0.018],
  [9.1, [2.2, 3.1, 4.8], [2.45, 1.12, 0.9], 34, 0, 0.018],
  [11.6, [3.3, 2.9, 4.4], [2.9, 1.12, 0.95], 34, 0, 0.018],
  [12.9, [5.5, 2.4, 4.1], [4.9, 0.62, 0.55], 36, 0, 0.018],
  [14.9, [6.1, 2.8, 5.2], [4.6, 0.5, 0.4], 37, 0, 0.018],
  [16.3, [1.0, 4.4, 10.8], [-1.2, 0.7, 0], 38, 0, 0.022],
  [17.7, [-7.2, 3.9, 9.4], [-9.6, 0.7, -0.1], 38, 0, 0.022],
  [19.8, [-8.0, 3.9, 9.6], [-10.7, 0.9, -0.3], 39, 0, 0.022],
  [21.7, [4.6, 3.6, 19.0], [6.4, 5.0, 0], 43, 0, 0.03],
  [24.0, [1.5, 3.2, 27.0], [-1.6, 5.3, 0], 43, 0, 0.03],
];
const TALL = [
  [0.0, [-17.0, 8.6, 24.0], [-6.2, 4.4, 0], 42, 0, 0.03],
  [2.7, [-11.6, 7.4, 19.0], [-5.4, 4.2, 0], 42, 0, 0.03],
  [3.9, [-6.6, 5.0, 13.4], [-2.8, 1.8, 0.1], 42, 0, 0.026],
  [5.3, [-2.6, 3.4, 7.6], [-0.8, 0.2, 0.3], 44, 0, 0.018],
  [7.7, [-0.4, 3.2, 6.6], [-0.3, 0.2, 0.4], 44, 0, 0.018],
  [9.1, [2.0, 3.7, 5.6], [2.5, 1.0, 0.9], 42, 0, 0.018],
  [11.6, [3.1, 3.4, 5.0], [2.7, 1.0, 0.95], 42, 0, 0.018],
  [12.9, [5.6, 2.9, 5.0], [4.8, 0.55, 0.5], 43, 0, 0.018],
  [14.9, [6.0, 3.4, 6.2], [4.7, 0.4, 0.4], 44, 0, 0.018],
  [16.3, [0.6, 5.0, 12.8], [-1.6, 0.8, 0], 44, 0, 0.022],
  [17.7, [-6.4, 4.8, 12.4], [-10.4, 0.8, -0.2], 47, 0, 0.022],
  [19.8, [-5.6, 5.2, 13.8], [-12.0, 1.0, -0.4], 48, 0, 0.022],
  [21.7, [13.5, 4.6, 20.0], [9.4, 4.8, 0], 50, 0, 0.03],
  [24.0, [20.5, 5.4, 25.0], [3.2, 4.4, 0], 50, 0, 0.03],
];
function track(K, t) { // cubic through the keys, tangents limited so it never overshoots
  let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1], h = b[0] - a[0], u = cl((t - a[0]) / h), u2 = u * u, u3 = u2 * u;
  const val = (get) => { const d = (p, q) => (get(q) - get(p)) / (q[0] - p[0]), m = d(a, b); const tan = (l, r) => (l * r <= 0 ? 0 : 2 * l * r / (l + r));
    const m0 = i > 0 ? tan(d(K[i - 1], a), m) : m * 0.4, m1 = i < K.length - 2 ? tan(m, d(b, K[i + 2])) : m * 0.15;
    return (2 * u3 - 3 * u2 + 1) * get(a) + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * get(b) + (u3 - u2) * h * m1; };
  return { eye: [0, 1, 2].map((c) => val((k) => k[1][c])), tgt: [0, 1, 2].map((c) => val((k) => k[2][c])), fov: val((k) => k[3]), focus: 0, lens: val((k) => k[5]) };
}
export const camera = (t, view) => track(view === 'tall' ? TALL : WIDE, t);

export function state(t) {
  const lift = ss(2.4, 4.7, t); // the cover lifts away as the camera comes in
  return {
    cover: lift, open: ss(0.05, 0.5, lift),
    flame: ss(8.5, 9.6, t), heat: ss(9.4, 11.6, t), power: ss(15.6, 17.0, t),
    front: t < 4 ? 0.95 + 1.35 * ss(-0.4, 3.8, t) : t < 8 ? 2.3 + 0.85 * ss(4, 6.4, t) : t < 9.5 ? 3.15 + 1.6 * ss(8, 9.5, t) : 4.75 + 3.5 * ss(9.5, 12.5, t),
    flowAmp: 1,
  };
}
// shaft angle: slow at first, then a steady slow-motion turn. Never more than a third of a blade gap per frame.
const RATE = 1.45, SLOW = 0.5; // radians a second
export function angle(t) { const n = 200; let a = 0; for (let i = 0; i < n; i++) { const x = t * (i + 0.5) / n; a += (SLOW + (RATE - SLOW) * ss(3.5, 6, x)) * t / n; } return a; }

// label anchors in the machine's space, per step: [name, point, view if only one cut shows it]
export const LABELS = [
  [['Filter house', [-6.3, 8.9, 2.3]], ['Air duct', [-3.9, 4.6, 1.75]], ['Turbine', [5.0, 1.6, 1.4], 'wide']],
  [['Long blades', [-2.2, 0.95, 0.75]], ['Short blades', [1.05, 0.72, 0.7]], ['Shaft', [1.95, 0.25, 0.5], 'wide']],
  [['Gas in', [1.42, 0.98, 1.98]], ['Combustor', [2.75, 1.42, 0.98]], ['Turbine', [4.46, 1.1, 0.55]]],
  [['Hot gas', [3.7, 0.85, 0.8]], ['Turbine', [6.02, 1.4, 0.75]]],
  [['Generator', [-9.9, 0.75, 0.4]], ['Copper coils', [-7.7, 1.0, 0.95]], ['To the grid', [-15.2, 3.3, -1.35]]],
  [['Air in', [-9.0, 9.0, 2.3], 'wide'], ['Generator', [-9.9, 1.8, 1.2]], ['Turbine', [5.2, 1.6, 0.9]], ['Stack', [11.0, 8.4, 2.1]]],
];
