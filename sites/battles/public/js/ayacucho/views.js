// Where the reader stands: one camera path across the pampa at the height of a man on horseback, near the men and
// always gliding. A row is seconds, the unit ridden with (or none), where the eye is (from that unit's middle, or on
// the field), the way it looks (0 north, 1.57 east), how far above the ground it rides, and how far it tips down.
// A repeated time is a cut to another part of the field.
import { poseAt } from '../engine/timeline.js';
import { height } from './ground.js';

export const VIEWS = [
  // Morning: beside Sucre and his staff, looking along the blue lines to the royal left on the face of Condorcunca
  // (from straight behind him four names stood on one spot of a phone's picture).
  [0, null, -23, -7, 0.95, 3.2, 0.085], [4, null, -26, -4, 1.15, 3.3, 0.09], [5.2, null, -72, 0, 1.57, 46, 0.42], [7, null, -70, 0, 1.57, 44, 0.42],
  [8.4, null, -30, 5, 1.66, 3.5, 0.09], [10, null, -28.5, 5.5, 1.68, 3.3, 0.085],
  // Valdés: from the end of La Mar's line, his column coming over the lip of the gully past the small house; then
  // from behind the Peruvians as the two lines fire.
  [10, null, 7, -3.5, 2.28, 3.3, 0.1], [17, null, 9.2, -5.6, 2.36, 3.2, 0.09], [23, null, 9.7, -6.6, 2.34, 3.2, 0.09],
  [26, null, -4, -3, 2.3, 3.4, 0.1], [30, null, -5.2, -2, 2.4, 3.3, 0.095],
  // Rubín de Celis: in his battalion's path as it runs in alone, then over the shoulders of Córdova's front rank.
  [30, 'celis', -17, -3, 1.4, 3.1, 0.09], [36, 'celis', -13, -2.5, 1.4, 3, 0.085], [39, null, -14, 23.5, 1.8, 3.3, 0.1], [44, null, -12.5, 22.5, 1.86, 3.2, 0.09],
  // Córdova: in front of the line as it comes on, the lancers on its flank.
  [44, 'voltigeros', 14, 0, -1.6, 3.1, 0.08], [50, 'voltigeros', 13.5, 1.5, -1.75, 3.1, 0.08], [56.6, 'voltigeros', 12, 3, -2.07, 3.2, 0.085],
  // After the cloth: behind Lara's reserve as it goes in, then by the house as Valdés's men run for the mountain.
  [68, 'vargas', -17, 6, 1.95, 3.3, 0.09], [75, 'vargas', -15, 7, 1.9, 3.2, 0.085], [80, null, 2, -7, 1.84, 3.3, 0.09], [84, null, 5, -9, 1.86, 3.3, 0.085],
  // The end: across the fallen, then round behind Sucre as Canterac and his officers ride down to him.
  [84, null, 38, 23, 3.1, 3.5, 0.08], [90, null, 30.5, 15, 2.5, 3.3, 0.08], [95, null, 27, 6.4, 1.87, 3, 0.075], [100, null, 26.9, 5.9, 1.84, 3, 0.075],
];
const smooth = (u) => u * u * (3 - 2 * u), a = [0, 0, 0, 0, 0], b = [0, 0, 0, 0, 0];
function row(v, t, army, out) {
  for (let i = 0; i < 5; i++) out[i] = v[i + 2];
  if (v[1]) { const pose = poseAt(army.find((u) => u.id === v[1]).keys, t); out[0] += pose.x; out[1] += pose.z; }
  return out;
}
/** The eye at a moment: where it is, how high, and the way it looks. */
export function eyeAt(t, army, out = {}) {
  let i = 0; while (i < VIEWS.length - 2 && VIEWS[i + 1][0] <= t) i++;
  row(VIEWS[i], t, army, a); row(VIEWS[i + 1], t, army, b);
  const span = VIEWS[i + 1][0] - VIEWS[i][0], u = span > 0 ? smooth(Math.min(1, Math.max(0, (t - VIEWS[i][0]) / span))) : 1;
  const at = (k) => a[k] + (b[k] - a[k]) * u;
  out.x = at(0); out.z = at(1); out.look = at(2); out.up = at(3); out.tilt = at(4);
  out.y = Math.max(0.8, height(out.x, out.z) + out.up);
  return out;
}
const eye = {};
/** The same view as the player's camera wants it: a point on the ground looked at, how far off, turned, tipped. */
export function viewAt(t, army, first, out = {}) {
  eyeAt(t, army, eye);
  out.pitch = eye.tilt; out.dist = eye.y / Math.sin(eye.tilt); out.yaw = eye.look + Math.PI;
  const reach = out.dist * Math.cos(eye.tilt);
  out.x = eye.x + Math.sin(eye.look) * reach; out.z = eye.z + Math.cos(eye.look) * reach;
  return out;
}
/** The view to steer for from where the camera is now, by the short way round. */
export function steer(t, army, first, cam, still, out = {}) {
  viewAt(t, army, first, out); if (!cam || still) return out;
  out.yaw = cam.yaw + Math.atan2(Math.sin(out.yaw - cam.yaw), Math.cos(out.yaw - cam.yaw)); return out;
}
