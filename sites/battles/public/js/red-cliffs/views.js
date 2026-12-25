// Where the reader stands: one camera path through the night, close to the water, on one clear thing at a time and
// always gliding. A row is seconds, the unit ridden with (or none), the point looked at (from that unit's middle, or on
// the field), how far off, turned, tipped. A repeated time is a cut to another part of the river.
import { poseAt } from '../engine/timeline.js';

export const VIEWS = [
  [2.4, null, -6, -3, 150, 0.02, 0.3],
  [6, 'caoFleet', 8, 0, 15, -0.5, 0.13], [9.5, 'caoFleet', 11, 1, 15, -0.72, 0.115],
  [9.5, 'zhouFleet', -4, -1, 17, 0.95, 0.13], [14, 'zhouFleet', -7, -2, 13, 0.62, 0.115],
  [19, null, 3, -3, 14, 0.3, 0.125], [24, null, -4, -4, 14, -0.34, 0.115], [30, 'caoFleet', 9, 3, 24, -0.9, 0.14],
  [33, null, 12, -9, 15, 1.36, 0.115], [39, null, -4, -8.6, 13, 1.02, 0.105],
  [39, 'fireShips', 1, -1.4, 13, 3.5, 0.125], [46, 'fireShips', 2, -1, 11.5, 2.75, 0.115],
  [52, 'fireShips', 0, -1, 10, -0.42, 0.115], [57, 'fireShips', 2, -1, 11.5, -0.92, 0.105], [60, 'fireShips', 0, -2, 17, -0.25, 0.2],
  [63, 'fireShips', 0, -1, 15, 0.5, 0.125], [67, null, -6, -8.4, 15, 1.1, 0.115], [71, null, -11, -8.6, 17, 0.6, 0.125], [74, null, -8, -8, 19, 0.12, 0.2],
  [77.5, null, -15, -8.6, 12.5, 1.24, 0.1], [81, 'zhouFleet', 0, 2.5, 14, -0.36, 0.115], [85, null, -12, -21, 19, 0.42, 0.15],
  [87, 'caoArmy', 0, 2, 20, 1.0, 0.16], [93, 'caoArmy', -2, 0, 12.5, 0.2, 0.115], [100, 'caoArmy', 4, 2, 15, -1.0, 0.125],
];
const NAMES = ['x', 'z', 'dist', 'yaw', 'pitch'], smooth = (u) => u * u * (3 - 2 * u), spot = {};
function row(v, t, army, out) {
  out.x = v[2]; out.z = v[3]; out.dist = v[4]; out.yaw = v[5]; out.pitch = v[6];
  if (v[1]) { const pose = poseAt(army.find((u) => u.id === v[1]).keys, t); out.x += pose.x; out.z += pose.z; }
  return out;
}
/** The view at a moment, before the camera's own easing. `first` is the opening wide shot. */
export function viewAt(t, army, first, out = {}) {
  const rows = [[0, null, first.x, first.z, first.dist, first.yaw, first.pitch], ...VIEWS];
  let i = 0; while (i < rows.length - 2 && rows[i + 1][0] <= t) i++;
  const a = row(rows[i], t, army, spot), b = row(rows[i + 1], t, army, {});
  const span = rows[i + 1][0] - rows[i][0], u = span > 0 ? smooth(Math.min(1, Math.max(0, (t - rows[i][0]) / span))) : 1;
  for (const n of NAMES) out[n] = a[n] + (b[n] - a[n]) * u;
  return out;
}
/** The view to steer for from where the camera is now: a far one is reached by rising first, and by the short way round. */
export function steer(t, army, first, cam, still, out = {}) {
  viewAt(t, army, first, out); if (!cam || still) return out;
  const far = Math.hypot(cam.x - out.x, cam.z - out.z);
  out.yaw = cam.yaw + Math.atan2(Math.sin(out.yaw - cam.yaw), Math.cos(out.yaw - cam.yaw));
  out.dist += Math.min(60, Math.max(0, far - 8) * 1.1); out.pitch += Math.min(0.2, Math.max(0, far - 8) * 0.006); return out;
}
