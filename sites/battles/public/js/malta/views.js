// Where the reader stands. One camera path runs through the four months, down among the men or at the level of the water, on one
// clear thing at a time and always gliding a little. A row is [seconds, eye x, how high above the ground or the water, eye z,
// the point looked toward (x, z), tip]. A line that repeats a time is a break: the eye then goes over the heads to its next place
// (engine/glide.js). A reader who presses Next lands one second before the next step begins, so those frames are chosen first.
import { ground, heightAt } from './harbour.js';
import { legs } from '../engine/glide.js';

/** What the reader would stand on here: the ground, or the sea. */
export const floorAt = (x, z) => (ground(x, z) > 0 ? heightAt(x, z) : 0);
export const VIEWS = [
  // The fleet: from a small boat ahead of it; the farm families at the gate of Birgu; the camp on the Marsa.
  [0, 28, 1.5, -48, 48, -61, 0.05], [5.4, 33, 1.7, -47, 56, -58, 0.05],
  [5.4, 48.5, 2.3, 37, 39, 19, 0.02], [10.6, 46, 2.3, 33, 38.6, 18, 0.02],
  [10.6, -47.5, 2.2, 55.5, -36, 45.5, 0.03], [17, -48.5, 2.0, 53, -38, 47, 0.03],
  // Guns dragged over the bare rock, and the batteries at work on St Elmo.
  [17, -8, 2.5, -17, 6, -31, 0.0], [23.4, -1, 2.5, -23, 12, -35.5, 0.0],
  [23.4, 9.2, 2.9, -24.6, 17.4, -38, 0.08], [35, 10.4, 2.7, -26, 18.2, -38.5, 0.08],
  // Dragut's battery across the water; the outwork stormed; the boats at night.
  [35, 3.6, 2.5, -67, 16, -52, 0.11], [38.6, 4.6, 2.4, -66.6, 16, -52, 0.12],
  [38.6, 12.6, 2.4, -34.6, 21.6, -42, 0.06], [41.4, 13.4, 2.3, -35.2, 21.8, -42.2, 0.06],
  [41.4, 30.6, 1.3, -10, 27.4, -40, 0.0], [51, 30.2, 1.4, -18, 26.6, -41, 0.02],
  // The assault of 16 June, Dragut struck down, and the last storm at dawn.
  [51, 12, 2.2, -36.2, 23.6, -41.8, 0.02], [55.4, 13, 2.2, -36.6, 24, -42, 0.03],
  [55.4, 4.2, 2.4, -66.8, 16, -52, 0.12], [60, 5, 2.3, -66.2, 16, -52, 0.14],
  [60, 13.4, 2.2, -36.4, 23.5, -41, 0.04], [69, 15, 2.2, -37, 23.6, -41.2, 0.05],
  // The fleet comes round into Marsamxett; seven hundred men slip in at night; boats go overland.
  [69, 7, 1.6, -45, -2, -56, 0.03], [77.4, 4, 1.6, -42.6, -10, -46, 0.03],
  [77.4, 54.5, 2.6, -6.4, 42, 6, 0.02], [82.2, 50, 2.6, -3.6, 39.6, 9, 0.02],
  [82.2, -27.6, 2.6, 19, -36.5, 9, 0.0], [87, -26.4, 2.0, 27, -34.6, 14, 0.0],
  // Senglea by land and water: with the boats, at the wall, and at the hidden battery.
  [87, -24, 1.7, 23.6, -6, 15, 0.02], [92, -5.6, 1.6, 16.6, 13, 10.5, 0.02],
  [92, 24.2, 2.3, 31.4, 24, 24, 0.06], [95, 24, 2.2, 31, 24, 24, 0.06],
  [95, 24.6, 1.5, -3.4, 14, 1.5, 0.02], [103, 25.4, 1.5, -2.6, 16, 1.8, 0.02],
  // The seventh of August: both walls stormed, then the burning camp.
  [103, 27, 2.3, 34, 24, 24, 0.05], [112.8, 25.5, 2.2, 31.6, 23, 24, 0.06],
  [112.8, -41.5, 2.1, 49.4, -54, 50, 0.04], [119, -43.4, 2.0, 50.4, -54, 50, 0.05],
  // The breach at Castile.
  [119, 40, 2.4, 27, 46, 18, 0.02], [122.6, 40.2, 2.5, 27.2, 46.4, 16, 0.03], [128, 38.6, 3, 28.4, 46.5, 17.4, 0.05],
  [134, 40, 2.7, 27, 46, 17, 0.05],
  // The army goes: guns off the hills, camps burning, and down to the ships.
  [134, 30, 2.4, 38, 16, 44, 0.02], [143.6, 22, 2.4, 41, 6, 50, 0.02],
  [143.6, -43.4, 2.2, 6, -40, 22, 0.02], [149, -42.6, 2.2, 3, -39, 20, 0.02],
  [149, -26, 2.5, -13, -18, -34, 0.0], [156, -21, 2.4, -19.6, -10, -40, 0.0],
  [156, 14, 1.8, -45, 32, -62, 0.03], [161.4, 16, 1.8, -46, 40, -64, 0.03],
  [161.4, 17.6, 4.6, -30.6, 32, -56, 0.12], [166, 18.4, 5.2, -31, 37, -60, 0.14],
].map(([t, x, h, z, lx, lz, tilt]) => ({ t, x, y: floorAt(x, z) + h, z, look: Math.atan2(lx - x, lz - z), tilt }));

const NAMES = ['x', 'y', 'z', 'tilt'], smooth = (u) => u * u * (3 - 2 * u), legAt = legs(VIEWS.map((v) => v.t));
/** The eye at a moment, for engine/glide.js, which keeps to the path and flies over the heads where it breaks. */
export function eyeAt(t, out = {}) {
  let i = 0; while (i < VIEWS.length - 2 && VIEWS[i + 1].t <= t) i++;
  const a = VIEWS[i], b = VIEWS[i + 1], span = b.t - a.t, u = span > 0 ? smooth(Math.min(1, Math.max(0, (t - a.t) / span))) : 1;
  for (const n of NAMES) out[n] = a[n] + (b[n] - a[n]) * u;
  out.look = a.look + Math.atan2(Math.sin(b.look - a.look), Math.cos(b.look - a.look)) * u; out.leg = legAt(t);
  return out;
}
