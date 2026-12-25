// How Panipat's figures move, as plain functions of the battle's clock, so the picture at a moment is always the
// same picture and a test can check it without a browser. The figures are flat paintings, so "moving" means
// which of a few painted poses a figure wears, chosen by the ground its unit has covered.
import { poseAt, place } from '../engine/timeline.js';
import { pathTable, pathAt } from '../ayacucho/drill.js';

export { pathTable, pathAt };
// Ground covered between one painted pose and the next, in field units.
export const PACE = { walk: 1.1, gallop: 2.2, beast: 1.7, foot: 0.8 };
const STILL = 0.1, FAST = 0.9;

// Field units a second, from the distance table. Zero while a unit's keys hold it in place.
export const speedAt = (table, t) => (pathAt(table, t + 0.2) - pathAt(table, t - 0.2)) / 0.4;

// A horse: standing, or one of two walking steps, or one of two moments of the gallop. `beat` (0 to 1) is the
// figure's own, so a rank is never in step.
export function horsePose(speed, dist, beat) {
  if (speed < STILL) return 'stand';
  const fast = speed > FAST;
  return (fast ? 'gallop' : 'walk') + (Math.floor(dist / (fast ? PACE.gallop : PACE.walk) + beat * 2) & 1);
}
// A man or an elephant: 0 standing, or -1 and 1 for the two steps.
export const stepPose = (speed, dist, beat, pace) => (speed < STILL ? 0 : (Math.floor(dist / pace + beat * 2) & 1) ? 1 : -1);

// The matchlock men. Before the enemy is close they wait, some blowing on their matches; while he is, each man
// loads, blows and fires in his own turn. `turn` is 0 at the shot.
export const VOLLEY = { from: 33, to: 78, every: 5.5 };
export function matchlockPose(t, i) {
  if (t < VOLLEY.from - 5 || t >= VOLLEY.to) return { does: i % 3 === 1 ? 'blow' : 'load', turn: -1 };
  if (t < VOLLEY.from) return { does: 'matchlock', turn: -1 };
  const u = ((t - VOLLEY.from) / VOLLEY.every + i * 0.37) % 1;
  return { does: u < 0.12 || u > 0.82 ? 'matchlock' : u < 0.56 ? 'load' : 'blow', turn: u * VOLLEY.every };
}

// Where a fallen figure lies: where it stood at the moment it fell. It does not depend on the clock after that.
export function lieAt(keys, f, out = [0, 0], base = 0.5) {
  const p = poseAt(keys, f.falls);
  place(p, f.u, f.v, out);
  const loose = base + p.wild * 2.2;
  out[0] += f.jx * loose; out[1] += f.jz * loose;
  return out;
}

// The light: early morning at the start, hard noon by the time the army breaks. A tint the whole page is washed with.
export function lightAt(t) {
  const k = Math.min(1, Math.max(0, t / 76)), e = k * k * (3 - 2 * k);
  return [0.97 + 0.07 * e, 0.93 + 0.11 * e, 0.87 + 0.15 * e];
}
