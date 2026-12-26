// Where the reader stands: one camera path through the three days, down among the men, on one clear thing at a time and
// always gliding. The ground is hilly and the player's camera turns about a point at height 0, so most rows give the eye
// itself: ['e', seconds, eye x, eye z, height above the ground, the point looked toward (x, z), tip]. A few are given as
// the player wants them (['r', seconds, x, z, dist, yaw, tip]) or aimed at men on a hill (['o', ...]). A repeated time is a cut.
import { heightAt } from './land.js';
import { eyeOf, legs } from '../engine/glide.js';

const on = (x, z, dist, yaw, pitch) => { const y = heightAt(x, z), back = y / Math.tan(pitch); return { x: x - Math.sin(yaw) * back, z: z - Math.cos(yaw) * back, dist: dist + y / Math.sin(pitch), yaw, pitch }; };
const from = (ex, ez, h, lx, lz, pitch) => { const H = heightAt(ex, ez) + h, back = H / Math.tan(pitch), l = Math.hypot(lx - ex, lz - ez) || 1, dx = (lx - ex) / l, dz = (lz - ez) / l; return { x: ex + dx * back, z: ez + dz * back, dist: H / Math.sin(pitch), yaw: Math.atan2(-dx, -dz), pitch }; };

export const VIEWS = [
  // Dawn: behind the troopers at their rail fence, looking over their caps along the pike to the ridge and the column coming down it.
  ['e', 0, -19.6, -40.5, 1.95, -50, -50, 0.2], ['e', 13, -20.8, -41.3, 1.65, -50, -50, 0.175], ['e', 14, -20.8, -41.3, 1.65, -50, -50, 0.175],
  // The firing line from behind its southern shoulder, the smoke rolling east; the grey line across the hollow on the left.
  ['e', 14, -27, -29, 2.1, -29.8, -40, 0.13], ['e', 18.6, -26.2, -29.2, 2, -28, -41, 0.13], ['e', 22, -22.2, -27.2, 1.35, -20.6, -40, 0.13], ['e', 33, -21.9, -28.6, 1.25, -20.9, -40, 0.12],
  // North of the town, behind the Eleventh Corps's line as Early's men come down on it.
  ['e', 33, 4.2, -42.4, 2.1, 17, -51, 0.15], ['e', 44, 5.4, -41.9, 1.9, 17, -51, 0.15],
  // In the way of the beaten men as they run for the town, past us, with the first houses at our back; then behind them as they climb to the gatehouse and the guns.
  ['e', 44, 10.9, -33.4, 1.3, 11, -44, 0.13], ['e', 48.8, 10.4, -32.9, 1.35, 11.6, -44, 0.13],
  ['e', 48.8, 11.4, -16, 1.7, 13.4, -6.4, 0.11], ['e', 53, 10.2, -13.2, 1.7, 13.4, -6.4, 0.1], ['e', 54, 10.3, -13, 1.7, 13.4, -6.4, 0.1],
  // The fishhook, the one wide view.
  ['o', 54, 10, 6, 92, 0.45, 0.66], ['o', 63, 9, 8, 80, 0.2, 0.6], ['o', 70, 8, 8, 66, 0.12, 0.52],
  // The Peach Orchard from behind the Third Corps's line, the grey lines coming out of the woods beyond.
  ['e', 70, -8.2, 43.6, 1.45, -30, 41.6, 0.13], ['e', 78, -8.9, 43.2, 1.4, -30, 40, 0.13], ['e', 78, -7.3, 43.5, 2.0, -30, 41, 0.15], ['e', 87, -7.6, 43.2, 2.0, -30, 41, 0.15],
  // Little Round Top: above and behind Vincent's men, looking down the bare face at Hood's men among the boulders.
  ['r', 87, -10.1, 54.6, 21, 2.1, 0.46], ['r', 95.5, -10.1, 54.6, 20.7, 2.07, 0.47], ['r', 104, -10.6, 55.6, 21.5, 1.92, 0.5],
  // Dusk, both hills from the foot with the attackers, the defenders against the last of the light: behind Early's men as they
  // cross the stream and go up to the guns on Cemetery Hill; then below Culp's Hill, Johnson's men at Greene's log wall.
  ['e', 104, 25, -26, 1.9, 14, -7, 0.09], ['e', 109, 20.4, -19.8, 1.7, 14, -7, 0.09],
  ['e', 109, 34.7, -13.6, 1.9, 28.2, -4.2, 0.09], ['e', 117, 33.9, -12, 1.7, 28.2, -4.2, 0.09],
  // Morning, gliding along to the trenches Johnson's men took in the night; then along the row of Confederate guns as they open.
  ['e', 122, 34.4, -9.2, 1.6, 28, 0.6, 0.09],
  ['o', 122, -17.25, 11, 12, -0.42, 0.17], ['o', 131.6, -17.2, 12.4, 11, -0.52, 0.17],
  // Behind the stone wall at the Angle, looking west, as the close-up does.
  ['o', 131.6, -0.4, 10.5, 18, 1.5, 0.25], ['o', 133, -1, 10.5, 19, 1.5, 0.25], ['o', 150, -2, 10.5, 21, 1.5, 0.26], ['o', 157, -3.5, 10.5, 20, 1.5, 0.25], ['o', 160, -7, 7, 14, 1.45, 0.2],
  // 4 July, rain: back from the pike on Seminary Ridge, a gun left behind in front, as the wagons of wounded go west over the ridge.
  ['e', 160, -28.2, -37.8, 1.6, -36, -50, 0.14], ['e', 170, -26.6, -36.4, 1.9, -38, -50, 0.14],
].map(([kind, t, ...v]) => ({ t, ...(kind === 'e' ? from(...v) : kind === 'o' ? on(...v) : { x: v[0], z: v[1], dist: v[2], yaw: v[3], pitch: v[4] }) }));

const NAMES = ['x', 'z', 'dist', 'pitch'], smooth = (u) => u * u * (3 - 2 * u);
/** The view at a moment, before the camera's own easing. */
export function viewAt(t, out = {}) {
  let i = 0; while (i < VIEWS.length - 2 && VIEWS[i + 1].t <= t) i++;
  const a = VIEWS[i], b = VIEWS[i + 1], span = b.t - a.t, u = span > 0 ? smooth(Math.min(1, Math.max(0, (t - a.t) / span))) : 1;
  for (const n of NAMES) out[n] = a[n] + (b[n] - a[n]) * u;
  out.yaw = a.yaw + Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)) * u;
  return out;
}
const cam = {}, legAt = legs(VIEWS.map((v) => v.t));
/** The eye at a moment, for engine/glide.js, which keeps to the path and flies over the heads where it breaks. */
export function eyeAt(t, out = {}) { return Object.assign(out, eyeOf(viewAt(t, cam)), { leg: legAt(t) }); }
