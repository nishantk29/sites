// How far a unit has gone and what its men are doing. Pure, so the tests can hold it to two rules: a unit that stands
// does not walk, and the dead stay where they fell.
import { poseAt } from '../engine/timeline.js';

const STEP = 0.5;
/** The ground a unit's middle has covered by each half second. */
export function distanceTable(keys, duration) {
  const out = new Float32Array(Math.ceil(duration / STEP) + 2);
  let last = poseAt(keys, 0);
  for (let i = 1; i < out.length; i++) { const now = poseAt(keys, i * STEP); out[i] = out[i - 1] + Math.hypot(now.x - last.x, now.z - last.z); last = now; }
  return out;
}
export function walkedAt(table, t) {
  const u = Math.min(table.length - 1.001, Math.max(0, t / STEP)), i = Math.floor(u);
  return table[i] + (table[i + 1] - table[i]) * (u - i);
}
export const STAND = 0, WALK = 1, ROW = 2, DRUM = 3, CARRY = 4, LIE = 5, SWIM = 6, RUN = 7, AIM = 8, HAUL = 9, FIGHT = 10, WADE = 11;
/** What a soldier on land is doing, from how fast his unit moves and how broken it is. */
export const poseFor = (pace, wild) => (wild > 0.4 ? RUN : pace > 0.05 ? WALK : STAND);
/** Where a figure is drawn once it has fallen: the time is frozen at its fall, so the place is too. */
export const clockFor = (t, falls, lag) => (t >= falls ? falls : Math.max(0, t - lag));

/** The unit's pose at a moment, written into `out`: the same sums as the timeline's own, without making a new object
 *  for every figure in every frame. */
export function poseInto(keys, t, out) {
  let i = 0; const last = keys.length - 1;
  while (i < last && keys[i + 1].t <= t) i++;
  const a = keys[i], b = keys[i < last ? i + 1 : last], span = b.t - a.t, v = span > 0 ? Math.min(1, Math.max(0, (t - a.t) / span)) : 0, u = v * v * (3 - 2 * v);
  out.x = a.x + (b.x - a.x) * u; out.z = a.z + (b.z - a.z) * u; out.w = a.w + (b.w - a.w) * u; out.d = a.d + (b.d - a.d) * u;
  out.a = a.a + (b.a - a.a) * u; out.b = a.b + (b.b - a.b) * u; out.wild = a.wild + (b.wild - a.wild) * u; out.alive = a.alive + (b.alive - a.alive) * u;
  return out;
}
