// How Ayacucho's figures move, as plain functions of time, so that the picture depends only on the battle's clock and
// tests can check it with no browser. Angles are radians; a weapon pitch of 0 is the musket on the shoulder,
// -PI/2 is it levelled forwards.
import { poseAt, smooth } from '../engine/timeline.js';

export const STEP = 0.1;
// One full stride (two paces) covers this much ground, in field units. Feet land where the ground has moved
// on by exactly that, so a unit that moves is walking and a unit that stands still is not.
export const CYCLE = { foot: 1.6, horse: 2.4, beast: 1.7 };

// The distance a unit's middle has travelled, sampled every STEP seconds, so that a figure's stride follows its ground.
export function pathTable(keys, duration) {
  const n = Math.ceil(duration / STEP) + 1, out = new Float32Array(n);
  let last = poseAt(keys, 0);
  for (let i = 1; i < n; i++) {
    const p = poseAt(keys, i * STEP);
    out[i] = out[i - 1] + Math.hypot(p.x - last.x, p.z - last.z);
    last = p;
  }
  return out;
}
export function pathAt(table, t) {
  const x = Math.min(table.length - 1, Math.max(0, t / STEP)), i = Math.floor(x);
  return table[i] + (table[Math.min(table.length - 1, i + 1)] - table[i]) * (x - i);
}

// How hard the legs work at a speed (field units a second): none when standing, a full swing from a brisk walk up.
export const gait = (speed) => Math.min(1, Math.sqrt(Math.max(0, speed - 0.04) / 0.9));

// Loading and firing, one cycle: raise the musket, hold, fire, lower it, reload, again. `c` is seconds into the cycle.
export const FIRE = { cycle: 4.8, raise: 0.9, shot: 1.05 };
const LEVEL = -Math.PI / 2, ORDERED = 0.25;
export function drill(c) {
  const lerp = (a, b, u) => a + (b - a) * smooth(Math.min(1, Math.max(0, u)));
  let wp, flash = 0;
  if (c < FIRE.raise) wp = lerp(ORDERED, LEVEL, c / FIRE.raise);
  else if (c < FIRE.shot) wp = LEVEL;
  else if (c < 1.4) { wp = LEVEL + 0.5 * Math.sin(((c - FIRE.shot) / 0.35) * Math.PI); flash = c < FIRE.shot + 0.14 ? 1 - (c - FIRE.shot) / 0.14 : 0; }
  else if (c < 2.1) wp = lerp(LEVEL, ORDERED, (c - 1.4) / 0.7);
  else wp = ORDERED + 0.07 * Math.sin(c * 17);
  // How much the weapon is up at the shoulder, which lifts the arms to meet it.
  return { wp, flash, recoil: c >= FIRE.shot && c < 1.4 ? Math.sin(((c - FIRE.shot) / 0.35) * Math.PI) : 0 };
}

// A man who is hit. `since` is seconds since he was hit: he is thrown, buckles and goes down, and lies still.
export const HIT = { jerk: 0.28, down: 1.1 };
export function fall(since) {
  if (since < 0) return { tilt: 0, bend: 0, arms: 0, drop: 0 };
  const jerk = Math.sin(Math.min(1, since / HIT.jerk) * Math.PI) * 0.22;
  const down = smooth(Math.min(1, Math.max(0, (since - HIT.jerk * 0.6) / HIT.down)));
  return { tilt: down * 1.5 + jerk, bend: Math.min(1, since / 0.5), arms: Math.sin(Math.min(1, since / 0.8) * Math.PI), drop: down };
}
