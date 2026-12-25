// Arrows and stakes. Every arrow is worked out once, when the page loads: which archer looses it, when, and where it comes
// down. The graphics card then draws the whole storm from the battle's clock alone, so the slider can run it backwards, and an
// arrow that finds the ground stays standing in it.
import { poseAt, rng } from '../engine/timeline.js';
import { VOLLEY, STAKES, looseTime, standing } from './moves.js';

export const SHAFT = 12;
const SHOWN = 57; // once the lines meet nobody is left to look up at the arrows, so only what they leave in the ground is kept

// [from x y z, launch] [to x y z, flight] [stays, seed, kind, unused]; kind 0 is an arrow, 1 a stake.
export function flights(army) {
  const rand = rng(1346), out = [], unit = (id) => army.find((u) => u.id === id);
  for (const u of army.filter((q) => q.kind === 'archer')) {
    const s = u.id.endsWith('West') ? -1 : 1, horse = unit(s < 0 ? 'horseWest' : 'horseEast');
    for (const f of u.figures) for (let n = 0; looseTime(u, f, n) < VOLLEY.to; n++) {
      const at = looseTime(u, f, n), late = at > SHOWN;
      if (rand() > (late ? 0.06 : at > 44 ? 0.6 : 1)) continue; // the sheaves run low as the French come near
      const [x, z] = standing(poseAt(u.keys, at), f, u.kind), lands = at + 1.75;
      const charge = lands > 29.5 && lands < 41 && u.id.startsWith('archers') && rand() < 0.7, aim = charge ? horse : unit(Math.abs(x) < 14 ? 'vanCentre' : s < 0 ? 'vanWest' : 'vanEast');
      const q = poseAt(aim.keys, lands), tx = q.x + (rand() - 0.5) * (q.w + 7), tz = Math.min(z - 5, q.z + (rand() - 0.5) * (q.d + 7) + (charge ? 1 : 3.5 * rand()));
      const far = Math.hypot(tx - x, tz - z);
      out.push(x - 0.2 * s, 3.3, z - 0.8, at, tx, 0, tz, 0.75 + far * 0.022, late || rand() < 0.15 ? 1 : 0, rand(), 0, late ? 1 : 0);
    }
  }
  return out;
}

// Three ragged rows of stakes before each body of archers, points towards the enemy and breast high to a horse.
export function stakes() {
  const rand = rng(9), out = [];
  const plant = (x, z) => out.push(x, 0, z, STAKES.from + 0.5 + rand() * 0.7, x + (rand() - 0.5) * 0.9, 2.3 + rand() * 0.4, z - 1.7 - rand() * 0.4, 1.5, 1, rand(), 1, 0);
  for (const s of [-1, 1]) for (let row = 0; row < 3; row++) {
    for (let k = 0; k < 13; k++) plant(s * (24.6 + k * 1.28 + (row % 2) * 0.6 + rand() * 0.4), 11.4 + row * 1.5 + rand() * 0.5);
    if (row < 2) for (let k = 0; k < 5; k++) plant(s * (6.2 + k * 1.3 + row * 0.6), 14.2 + row * 1.5 + rand() * 0.4);
  }
  return out;
}
