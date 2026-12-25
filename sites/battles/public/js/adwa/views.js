// Where the reader stands. One camera path runs through the day, down among the men and always gliding a little. Each row
// is where the eye is, how high above the ground, and the point it looks toward: standing low, the crowd fills the picture
// and the painted sky is behind it. A line that repeats a time is a break to another part of the field; engine/glide.js
// takes the eye there over the heads.
import { heightAt } from './land.js';

export const VIEWS = [ // seconds, eye x and z, height above the ground, looking toward x and z, tipped
  // The night march: beside Albertone's brigade as it goes west toward the fires, then on ahead of it into the dawn.
  [0, 44, 39, 4, 22, 21, 0.09], [6, 24, 39, 4, 2, 23, 0.09], [12, 8, 35, 4, -18, 23, 0.09],
  // Behind Turitto's battalion as it runs into the camps, then back with it to the brigade's line on the saddle.
  [12, -14, 21, 3.8, -44, 9, 0.09], [21, -18, 23, 3.8, -44, 10, 0.09],
  [21, 7, 34, 4, -26, 22, 0.09],
  // The guns on the saddle, and the charges that come up to them.
  [26, 4, 32.5, 4, -25, 22, 0.09], [34, 1, 30, 3.8, -26, 23, 0.09], [42, 1, 31, 3.8, -28, 20, 0.09],
  // Menelik and Taytu, going back before the reserve as it runs in past them; then behind Albertone's men with the enemy
  // on three sides.
  [42, -27, 34, 3.8, -47, 28, 0.09], [45.6, -19, 34, 3.8, -47, 28, 0.09],
  [45.6, 9, 31, 4, -16, 26, 0.09], [56, 12, 35, 4, -12, 28, 0.09],
  // After the basket: the centre on Mount Belah, then the horsemen among the men streaming back.
  [68, 46, 3, 4, 12, -8, 0.09], [77, 44, -3, 4, 12, -8, 0.09], [84, 48, -8, 4, 22, -10, 0.09],
  // Dabormida's brigade in its valley, with nobody left to help it.
  [84, 11, -38, 4, -16, -33, 0.09], [93, 8, -41, 4, -18, -33, 0.09], [100, 20, -47, 4, -10, -38, 0.09],
  // Evening on the saddle where it began: the court among the fallen.
  [100, -15, 27, 4, -40, 23, 0.09], [112, -18.5, 26.2, 3.6, -41, 23.6, 0.07],
];
const smooth = (u) => u * u * (3 - 2 * u);
/** Where the eye stands and looks at a moment, on the path. */
export function eyeAt(t, out = {}) {
  let i = 0; while (i < VIEWS.length - 2 && VIEWS[i + 1][0] <= t) i++;
  const a = VIEWS[i], b = VIEWS[i + 1], u = b[0] > a[0] ? smooth(Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])))) : 1, m = (k) => a[k] + (b[k] - a[k]) * u;
  out.x = m(1); out.z = m(2); out.y = heightAt(out.x, out.z) + m(3); out.tilt = m(6);
  out.look = Math.atan2(m(4) - out.x, m(5) - out.z);
  return out;
}
