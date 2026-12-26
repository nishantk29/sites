// Where the reader stands: one camera path through the day, down among the men, on one clear thing at a time and always
// gliding. It looks into the low sun wherever the ground allows. A row is [seconds, eye x, eye height, eye z, the point
// looked toward (x, z), tip]. The heights count from 0, like the ground's own: most are the ground there plus a man's height
// and a little more. A repeated time is a cut. The deciding moment covers the picture from 41 to 62 seconds.
import { legs } from '../engine/glide.js';

export const VIEWS = [
  // Seven o'clock: beside the road as the first Russian column comes down off the heights with the sunrise behind it.
  [0, -15, 0.6, 37.2, -2, 33.2, 0.05], [11, -23.4, 0.38, 37.4, -9, 36.6, 0.075],
  // In front of Saint-Hilaire's men, who stand hidden in the mist below the heights.
  [11, -12.8, 2.24, -3.6, -22, -9.6, 0.12], [20, -14, 1.91, -4.4, -22, -9.6, 0.11],
  // Telnitz, from behind the few French who hold it, as Dokhturov's column comes at the houses.
  [20, -52.8, 0.75, 45.4, -39, 41.2, 0.11], [42, -51.4, 0.6, 45.2, -38, 41, 0.1],
  // Up the slope behind Saint-Hilaire; the close-up in glass covers most of this.
  [42, -23, 1.94, 0, -8, 9, 0.02], [62, -15.4, 2.9, 5.6, -4, 14, 0.1],
  // The heights: along the firing line from its right, Kamensky's Russians in front of it.
  [62, -12.4, 5.37, 20.6, -5.6, 12, 0.1], [74, -11.2, 5.36, 19.6, -5.6, 11.6, 0.1],
  // On the Pratzeberg with its colours, the fourth column going away east below.
  [74, -12.8, 3.76, 2.2, 9, 12.6, 0.06], [84, -10, 3.72, 4, 11, 15.4, 0.05],
  // The north: behind the cuirassiers as Murat and Lannes push Bagration back.
  [84, -0.4, 4.29, -45.4, 20, -42, 0.1], [94, 3.4, 4.48, -45, 22, -41.6, 0.1],
  // The Guards: behind the battalion that is ridden down, then beside the French Guard's horse as it goes in.
  [94, -1.6, 4.39, -2.6, 9, -9, 0.09], [100, -0.6, 4.33, -3, 9, -9, 0.08],
  [100, 9.6, 4.45, 1.8, 12.6, -7, 0.11], [106.4, 11, 4.42, 2.2, 14.6, -6, 0.1],
  // The one wide view: from the summit over the heads of the men going down, to the three columns in the valley and the ponds.
  [106.4, -8.4, 8.02, 12.6, -31, 40, 0.13], [118, -9.4, 7.59, 13.6, -32, 42, 0.12],
  // Przybyszewski's column with Legrand's men in front of it and Saint-Hilaire's behind.
  [118, -29, 1.43, 28.4, -34.4, 19, 0.1], [128.2, -29.6, 0.77, 27.4, -33.8, 18, 0.09],
  // The French guns above the ponds, then the shore of the ice, both into the evening sun.
  [128.2, -13.4, 0.47, 42.8, -28, 50, 0.1], [136, -14.6, 0.26, 43.2, -29, 51.4, 0.1],
  [136, -20.6, 0.45, 43.6, -29, 52.5, 0.12], [146, -21.6, 0.05, 44.6, -30, 53, 0.11],
  // Dark: with Napoleon and his staff, the fires along the French line and the last light on the ponds.
  [146, -4.6, 0.96, 35.2, -20, 37.6, 0.04], [160, -5.3, 1.21, 34.5, -21, 37.7, 0.03],
].map(([t, x, y, z, lx, lz, tilt]) => ({ t, x, y, z, look: Math.atan2(lx - x, lz - z), tilt }));

const NAMES = ['x', 'y', 'z', 'tilt'], smooth = (u) => u * u * (3 - 2 * u), legAt = legs(VIEWS.map((v) => v.t));
/** The eye at a moment, for engine/glide.js, which keeps to the path and flies over the heads where it breaks. */
export function eyeAt(t, out = {}) {
  let i = 0; while (i < VIEWS.length - 2 && VIEWS[i + 1].t <= t) i++;
  const a = VIEWS[i], b = VIEWS[i + 1], span = b.t - a.t, u = span > 0 ? smooth(Math.min(1, Math.max(0, (t - a.t) / span))) : 1;
  for (const n of NAMES) out[n] = a[n] + (b[n] - a[n]) * u;
  out.look = a.look + Math.atan2(Math.sin(b.look - a.look), Math.cos(b.look - a.look)) * u; out.leg = legAt(t);
  return out;
}
