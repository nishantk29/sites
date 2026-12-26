// Where the reader stands. One camera path runs through the day, at the height of a man's eyes, on one clear thing at a time and
// always gliding a little. A row is [seconds, eye x, how high, eye z, the point looked toward (x, z), tip]. A line that repeats a
// time is a break: the eye then goes over the heads to its next place (engine/glide.js). A reader who presses Next lands one
// second before the next step begins, so those frames are chosen first.
import { legs } from '../engine/glide.js';

export const VIEWS = [
  // Henry speaks to his men, with the French across the furrows; then along the front rank of the French, waiting.
  [0, -4.6, 4.7, 55.2, 0.4, 30, 0.03], [5.5, -4.0, 4.5, 54.2, 0.6, 30, 0.03],
  [5.5, -13, 3.3, -13.6, 1, -24, 0.0], [12, -10.4, 3.3, -14.2, 3, -24, 0.0],
  // The English walk forward; the archers hammer in their stakes and begin to shoot.
  [12, -8, 3.4, 29, 1, 47, 0.0], [20.4, -6, 3.4, 13.6, 1, 34, 0.0],
  [20.4, -19, 3.4, 10, -31, 18, 0.02], [28, -20.5, 3.5, 14, -30, 17.5, 0.0],
  // The horsemen come on, meet the stakes, and bolt.
  [28, -28, 3.4, 9.4, -44, -20, 0.0], [34, -26, 3.3, 9.4, -40, -7, 0.0], [42, -21, 3.3, 10, -33, 1.2, 0.0],
  // The walk through the mud, towards the reader; then the shock, along the line where they meet.
  [42, 4.5, 3.0, 2, -2, -20, -0.01], [54.6, 6.5, 3.1, 19.6, -2, 2, 0.0],
  [54.6, 10.6, 4.8, 22.0, -3, 20.6, 0.09], [64, 9.2, 4.6, 21.2, -3, 21.6, 0.08],
  // The crush. The close-up in wool lies over it.
  [64, 11, 4.4, 20, 0, 10, 0.05], [86, 13, 4.6, 14, 0, 9, 0.06],
  // The raid on the baggage, then the prisoners.
  [86, -2.6, 3.7, 52.4, -15, 57.4, 0.02], [91.6, -4.2, 3.6, 51.6, -15.6, 57.2, 0.02],
  [91.6, -13, 3.5, 40, 3, 33, 0.03], [105, -10, 3.5, 41, 4, 33, 0.03],
  // Dusk: the heralds of both kings go among the dead, against the low sun.
  [105, 8, 3.7, -4.4, -10, 6, -0.05], [120, 2.6, 3.3, -6.8, -12, 3.6, -0.06],
].map(([t, x, h, z, lx, lz, tilt]) => ({ t, x, y: h, z, look: Math.atan2(lx - x, lz - z), tilt }));

export const floorAt = () => 0;
const NAMES = ['x', 'y', 'z', 'tilt'], smooth = (u) => u * u * (3 - 2 * u), legAt = legs(VIEWS.map((v) => v.t));
/** The eye at a moment, for engine/glide.js, which keeps to the path and flies over the heads where it breaks. */
export function eyeAt(t, out = {}) {
  let i = 0; while (i < VIEWS.length - 2 && VIEWS[i + 1].t <= t) i++;
  const a = VIEWS[i], b = VIEWS[i + 1], span = b.t - a.t, u = span > 0 ? smooth(Math.min(1, Math.max(0, (t - a.t) / span))) : 1;
  for (const n of NAMES) out[n] = a[n] + (b[n] - a[n]) * u;
  out.look = a.look + Math.atan2(Math.sin(b.look - a.look), Math.cos(b.look - a.look)) * u; out.leg = legAt(t);
  return out;
}
