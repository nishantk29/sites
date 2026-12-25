// Where the reader stands: one camera path through the three days, down among the men, on one clear thing at a time and
// always gliding. The ground is hilly and the player's camera turns about a point at height 0, so most rows give the eye
// itself: ['e', seconds, eye x, eye z, height above the ground, the point looked toward (x, z), tip]. A few are given as
// the player wants them (['r', seconds, x, z, dist, yaw, tip]) or aimed at men on a hill (['o', ...]). A repeated time is a cut.
import { heightAt } from './land.js';

const on = (x, z, dist, yaw, pitch) => { const y = heightAt(x, z), back = y / Math.tan(pitch); return { x: x - Math.sin(yaw) * back, z: z - Math.cos(yaw) * back, dist: dist + y / Math.sin(pitch), yaw, pitch }; };
const from = (ex, ez, h, lx, lz, pitch) => { const H = heightAt(ex, ez) + h, back = H / Math.tan(pitch), l = Math.hypot(lx - ex, lz - ez) || 1, dx = (lx - ex) / l, dz = (lz - ez) / l; return { x: ex + dx * back, z: ez + dz * back, dist: H / Math.sin(pitch), yaw: Math.atan2(-dx, -dz), pitch }; };

export const VIEWS = [
  // Dawn: behind the troopers at their rail fence, looking over their caps along the pike to the ridge and the column coming down it.
  ['e', 0, -22.3, -37.1, 1.3, -50, -49, 0.12], ['e', 13, -22.7, -38.0, 1.25, -50, -48.5, 0.12], ['e', 14, -22.7, -38.0, 1.25, -50, -48.5, 0.12],
  // The firing line from behind its southern shoulder, the smoke rolling east; the grey line across the hollow on the left.
  ['e', 14, -25.2, -27.6, 1.5, -24.5, -41, 0.14], ['e', 22, -22.2, -27.2, 1.35, -20.6, -40, 0.13], ['e', 33, -21.9, -28.6, 1.25, -20.9, -40, 0.12],
  // North of the town, behind the Eleventh Corps's line as Early's men come down on it.
  ['e', 33, 12.4, -43.8, 2.0, 19, -55, 0.17], ['e', 44, 13.2, -43.2, 1.8, 16.5, -52, 0.17],
  // In the way of the beaten men as they run for the town, past us; then behind them as they climb to the gatehouse and the guns.
  ['e', 44, 10.6, -30.6, 1.3, 11, -42, 0.13], ['e', 50, 10.8, -29, 1.2, 11, -42, 0.13],
  ['e', 50, 11.4, -16, 1.7, 13.4, -6.4, 0.11], ['e', 53, 10.2, -13.2, 1.7, 13.4, -6.4, 0.1], ['e', 54, 10.3, -13, 1.7, 13.4, -6.4, 0.1],
  // The fishhook, the one wide view.
  ['o', 54, 10, 6, 92, 0.45, 0.66], ['o', 63, 9, 8, 80, 0.2, 0.6], ['o', 70, 8, 8, 66, 0.12, 0.52],
  // The Peach Orchard from behind the Third Corps's line, the grey lines coming out of the woods beyond.
  ['e', 70, -8.2, 43.6, 1.45, -30, 41.6, 0.13], ['e', 78, -8.9, 43.2, 1.4, -30, 40, 0.13], ['e', 78, -9.9, 42.5, 1.5, -30, 37, 0.14], ['e', 87, -10.3, 42.7, 1.5, -30, 37, 0.14],
  // Little Round Top: above and behind Vincent's men, looking down the bare face at Hood's men among the boulders.
  ['r', 87, -10.1, 54.6, 21, 2.1, 0.46], ['r', 95.5, -10.1, 54.6, 20.7, 2.07, 0.47], ['r', 104, -10.6, 55.6, 21.5, 1.92, 0.5],
  // Dusk: the guns on Cemetery Hill as Early's men reach them; then Culp's Hill from its north foot, level with Greene's log walls on the steep face.
  ['o', 104, 15.2, -9.4, 18, -0.6, 0.27], ['o', 109, 15.2, -9.4, 17, -0.45, 0.26],
  ['e', 109, 28.4, -9.8, 4.4, 26.5, -4.2, 0.16], ['e', 117, 28.0, -8.9, 4.3, 26.5, -4.2, 0.16],
  // Morning, the same walls; then along the row of Confederate guns as they open.
  ['e', 122, 29.6, -8.2, 4.1, 27, -3, 0.16],
  ['o', 122, -17.25, 11, 12, -0.42, 0.17], ['o', 131.6, -17.2, 12.4, 11, -0.52, 0.17],
  // Behind the stone wall at the Angle, looking west, as the close-up does.
  ['o', 131.6, -0.4, 10.5, 18, 1.5, 0.25], ['o', 133, -1, 10.5, 19, 1.5, 0.25], ['o', 150, -2, 10.5, 21, 1.5, 0.26], ['o', 157, -3.5, 10.5, 20, 1.5, 0.25], ['o', 160, -7, 7, 14, 1.45, 0.2],
  // 4 July, rain: back from the pike on Seminary Ridge, a gun left behind in front, as the wagons of wounded go west over the ridge.
  ['e', 160, -28.2, -37.8, 1.6, -36, -50, 0.14], ['e', 170, -27.6, -38.4, 1.3, -40, -52, 0.13],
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
/** The same view with its turn given the short way round from where the camera is now. */
export function steer(t, cam, out = {}) {
  viewAt(t, out); if (cam) out.yaw = cam.yaw + Math.atan2(Math.sin(out.yaw - cam.yaw), Math.cos(out.yaw - cam.yaw));
  return out;
}
