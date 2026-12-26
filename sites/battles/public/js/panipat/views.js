// Where the reader stands. One camera path runs through the morning, at the height of a rider's eyes, on one clear thing at a time
// and always gliding a little. A row is [seconds, eye x, how high, eye z, the point looked toward (x, z), tip]. A line that repeats
// a time is a break: the eye then goes over the heads to its next place (engine/glide.js). A reader who presses Next lands one
// second before the next step begins, so those frames are chosen first.
import { legs } from '../engine/glide.js';

export const VIEWS = [
  // Sunrise along the wall of carts, the matchlock men waiting behind it.
  [0, -17, 2.7, -17.6, 0, -12.4, -0.02], [12, -11, 2.6, -17.2, 4, -12.4, -0.02],
  // Babur under his parasol, pointing; then over the carts, as the Sultan's elephants come on.
  [12, 5.2, 3.6, -28.6, -0.6, -34, 0.0], [20, 4.6, 3.6, -28.3, -0.6, -34.2, 0.0],
  [20, -11, 4.0, -19.4, -6, 6, 0.0], [28, -9, 3.7, -18.2, -6, 6, 0.0],
  // The halt, seen along the open ground between the wall and the crowd.
  [28, 24, 3.4, -6.8, -6, -3, 0.0], [42, 19, 3.2, -6.4, -6, -2.4, 0.0],
  // Under the walls of the town as the flanking party of the right rides by, then as it comes in behind the Sultan's army.
  [42, -59, 3.2, 9, -45, -9, 0.0], [50, -58, 3.2, 8, -47, -6, 0.0],
  [50, -58, 3.5, 27, -49, 4, 0.0], [58, -58, 3.6, 38, -42, 25, 0.0],
  // The guns from beside their muzzles, their crews and the wall of carts beyond. The close-up in enamel lies over the end of it.
  [58, -8.8, 2.8, -6.0, -0.5, -11.4, 0.04], [68, -7.2, 2.7, -7.2, 0, -11.6, 0.04], [76, -7.0, 2.7, -7.4, 0, -11.6, 0.04],
  // The Sultan goes down among his men.
  [76, -11, 4.3, 36, -3, 24, 0.0], [83, -11.4, 4.2, 34.4, -3, 24, 0.02], [90, -10.4, 4.0, 32.4, -3, 24, 0.08],
  // Noon, from behind Babur.
  [90, 5, 5.0, -40, -2, 0, 0.04], [100, 3.4, 4.6, -38.4, -2, 0, 0.04],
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
