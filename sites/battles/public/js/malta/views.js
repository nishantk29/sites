// Where the reader stands. One camera path runs through the four months: near the ground, on one clear thing at a time, always
// gliding a little. A line that repeats a time marks a move to another part of the harbour; the camera then rises, crosses
// high enough to show the way, and comes down again.
export const VIEWS = [ // seconds, looking at x and z, how far off, turned, tipped
  [0, 34, -51, 33, -0.5, 0.35], [5.4, 45, -51, 35, -0.62, 0.35],
  [5.4, 37.5, 23, 27, 0.3, 0.42], [10.6, 38.5, 21.5, 24, 0.08, 0.42],
  [10.6, -42, 53, 36, -0.5, 0.45], [17, -43, 51, 29, -0.25, 0.41],
  [17, 4, -28.5, 25, -0.95, 0.35], [24, 13, -35, 25, -0.8, 0.38],
  [35, 23, -38, 40, -0.3, 0.5], [51, 21, -39, 36, -0.4, 0.46], [66, 19, -44.5, 34, -0.2, 0.42], [73, 10, -46, 33, 0.02, 0.42],
  [73, -42, -19, 25, 0.35, 0.4], [78, -39.5, 9, 26, 0.55, 0.4],
  [78, 47, 2.5, 26, 0.3, 0.44], [82.3, 41, 6.5, 24, 0.1, 0.44],
  [82.3, -1, 22, 48, -0.4, 0.46], [87, -5, 20.5, 46, -0.5, 0.42],
  [87, 3, 13.5, 32, -1.0, 0.38], [91.2, 9.5, 11.5, 25, -1.1, 0.37],
  [91.2, 25.5, 28, 25, 0.3, 0.41], [94.4, 25, 27, 22, 0.15, 0.41],
  [94.4, 17, 1, 25, -2.15, 0.36], [99.4, 20.5, 2, 23, -2.3, 0.38], [103, 13, 7.5, 34, -1.6, 0.42],
  [103, 26, 31.5, 27, 0.2, 0.39], [109.5, 25.5, 29.5, 25, 0.05, 0.4], [113, 25, 27.5, 22, -0.1, 0.4],
  [113, -50, 49, 31, -0.45, 0.42], [119, -47, 50.5, 25, -0.1, 0.38],
  [119, 49, 21.5, 26, 0.5, 0.39], [122.4, 47, 19, 24, 0.4, 0.4], [127, 47, 18.6, 22, 0.25, 0.37], [131.5, 45.5, 19, 21, 0.1, 0.37], [134, 45.5, 18, 25, -0.05, 0.4],
  [134, 32, 43.5, 36, 0.25, 0.43], [141.6, 28, 45, 31, 0, 0.42],
  [141.6, -31, 24, 40, 0.3, 0.43], [149, -31, -8, 40, -0.12, 0.42],
  [149, -20, -24, 31, -0.15, 0.4], [154, -14, -33, 31, 0, 0.4], [158, 12, -49, 35, -0.15, 0.4], [161.5, 25, -46, 32, -0.4, 0.36], [166, 30, -48, 30, -0.52, 0.32],
];
const NAMES = ['x', 'z', 'dist', 'yaw', 'pitch'], smooth = (u) => u * u * (3 - 2 * u);
/** The view at a moment, before the camera's own easing. */
export function viewAt(t, out = {}) {
  let i = 0; while (i < VIEWS.length - 2 && VIEWS[i + 1][0] <= t) i++;
  const a = VIEWS[i], b = VIEWS[i + 1], u = b[0] > a[0] ? smooth(Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])))) : 1;
  NAMES.forEach((n, k) => { out[n] = a[k + 1] + (b[k + 1] - a[k + 1]) * u; }); return out;
}
/** The view to steer for from where the camera is now: a far one is reached by rising first, and by the short way round. */
export function steer(t, cam, still, out = {}) {
  viewAt(t, out); if (!cam || still) return out;
  const far = Math.hypot(cam.x - out.x, cam.z - out.z);
  out.yaw = cam.yaw + Math.atan2(Math.sin(out.yaw - cam.yaw), Math.cos(out.yaw - cam.yaw));
  out.dist += Math.min(70, Math.max(0, far - 10) * 1.15); out.pitch += Math.min(0.24, Math.max(0, far - 10) * 0.006); return out;
}
