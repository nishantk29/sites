// Where the reader stands. One camera path runs through the four months: near the ground, on one clear thing at a time, always
// gliding a little. A line that repeats a time marks a move to another part of the harbour; the camera then rises, crosses
// high enough to show the way, and comes down again.
import { heightAt } from './harbour.js';

export const VIEWS = [ // seconds, looking at x and z, how far off, turned, tipped
  [0, 32, -53, 28, -0.5, 0.34], [5.4, 46, -56, 27, -0.62, 0.33],
  [5.4, 41.5, 23, 20, 0.35, 0.38], [10.6, 40, 21.5, 19, 0.1, 0.38],
  [10.6, -46, 51, 32, -0.5, 0.44], [17, -43, 49.5, 25, -0.3, 0.4],
  [17, -2, -23.5, 19, -0.75, 0.35], [24, 6.5, -29.5, 20, -0.68, 0.35],
  [35, 23, -38, 40, -0.3, 0.5], [51, 21, -39, 36, -0.4, 0.46], [66, 19, -45.5, 32, -0.2, 0.42], [73, 9, -46.5, 29, 0.02, 0.4],
  [73, -42, -20, 20, 0.5, 0.38], [78, -39, 7, 22, 0.75, 0.38],
  [78, 50, -0.5, 19, 2.7, 0.38], [82.3, 40.5, 5.5, 19, 2.95, 0.4],
  [82.3, -31, 25, 24, -0.95, 0.4], [87, -20, 21.5, 24, -1.05, 0.38],
  [87, -14, 19.5, 23, -1.1, 0.36], [91.2, 5.5, 12.5, 21, -1.15, 0.36],
  [91.2, 25.5, 26.5, 22, 0.3, 0.4], [94.4, 25, 26, 20, 0.15, 0.4],
  [94.4, 14, -0.6, 19, -2.15, 0.36], [99.4, 20, 1.4, 17, -2.35, 0.38], [103, 19, 1.8, 20, -2.1, 0.38],
  [103, 26, 29.5, 24, 0.2, 0.38], [109.5, 25.5, 27.5, 22, 0.05, 0.39], [113, 25, 26, 20, -0.1, 0.39],
  [113, -53, 47.5, 24, -0.35, 0.4], [119, -46.5, 49.5, 21, -0.05, 0.37],
  [119, 48, 18, 22, 0.45, 0.38], [122.4, 46.8, 16.5, 21, 0.35, 0.38], [127, 47, 16.6, 19, 0.2, 0.36], [131.5, 45.8, 16.8, 19, 0.05, 0.36], [134, 45.8, 16, 21, -0.05, 0.38],
  [134, 29, 42.5, 28, 0.25, 0.41], [144, 24, 45, 27, -0.05, 0.4],
  [144, -39, 18, 27, 0.2, 0.4], [149, -36, 0, 29, 0.0, 0.4],
  [149, -26, -17, 26, -0.1, 0.38], [154, -19, -27, 25, -0.05, 0.38], [158, 12, -50, 32, -0.15, 0.38], [161.5, 27, -47, 28, -0.42, 0.34], [166, 32, -50, 26, -0.55, 0.3],
];
const NAMES = ['x', 'z', 'dist', 'yaw', 'pitch'], smooth = (u) => u * u * (3 - 2 * u);
/** The view at a moment, before the camera's own easing. */
export function viewAt(t, out = {}) {
  let i = 0; while (i < VIEWS.length - 2 && VIEWS[i + 1][0] <= t) i++;
  const a = VIEWS[i], b = VIEWS[i + 1], u = b[0] > a[0] ? smooth(Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])))) : 1;
  NAMES.forEach((n, k) => { out[n] = a[k + 1] + (b[k + 1] - a[k + 1]) * u; });
  // The player aims at sea level. On a hill that would leave the men at the top of the picture, so the aim is carried on
  // past them by as much as they stand above the sea: the same line of sight, meeting the water further off.
  const up = heightAt(out.x, out.z) + 0.7, past = up / Math.tan(out.pitch);
  out.x -= Math.sin(out.yaw) * past; out.z -= Math.cos(out.yaw) * past; out.dist += up / Math.sin(out.pitch);
  return out;
}
/** The view to steer for from where the camera is now: a far one is reached by rising first, and by the short way round. */
export function steer(t, cam, still, out = {}) {
  viewAt(t, out); if (!cam || still) return out;
  const far = Math.hypot(cam.x - out.x, cam.z - out.z);
  out.yaw = cam.yaw + Math.atan2(Math.sin(out.yaw - cam.yaw), Math.cos(out.yaw - cam.yaw));
  out.dist += Math.min(70, Math.max(0, far - 10) * 1.15); out.pitch += Math.min(0.24, Math.max(0, far - 10) * 0.006); return out;
}
