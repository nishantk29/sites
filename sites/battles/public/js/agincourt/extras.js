// People and creatures who are on the field but in neither army, so they are kept out of UNITS: the priests at prayer and the
// baggage behind the English (a priest who sat there wrote the account), a boy with the pack-horses, the heralds who
// walk among the dead at the end, and the crows.
import { rng, smooth } from '../engine/timeline.js';
import { TOOL } from './figures.js';
import { POSE as P, STRIDE, MAN, clear, gait, fresh } from './moves.js';

const clamp = (v) => Math.min(1, Math.max(0, v)), ramp = (t, a, b) => smooth(clamp((t - a) / (b - a)));

// A walk through [time, x, z] points. The steps come from the ground covered, as they do for the armies.
export function walk(path, t, beat = 0) {
  let far = 0, i = 0;
  const leg = (a, b) => Math.hypot(b[1] - a[1], b[2] - a[2]);
  while (i < path.length - 2 && path[i + 1][0] <= t) { far += leg(path[i], path[i + 1]); i++; }
  const a = path[i], b = path[i + 1], span = b[0] - a[0], u = clamp((t - a[0]) / span), e = smooth(u), long = leg(a, b), speed = u > 0 && u < 1 ? (long * 6 * u * (1 - u)) / span : 0;
  let from = a, to = b; // face the way of the last leg that went anywhere
  for (let k = i; k > 0 && leg(from, to) < 0.1; k--) { from = path[k - 1]; to = path[k]; }
  return { x: a[1] + (b[1] - a[1]) * e, z: a[2] + (b[2] - a[2]) * e, yaw: (Math.atan2(to[1] - from[1], -(to[2] - from[2])) * 180) / Math.PI, stride: gait(speed), phase: (far + long * e) / STRIDE.foot + beat };
}

const HERALDS = [[0, [[97, -41, 6], [110, -9, 3], [120, -7, 2.5]]], [1, [[98, -42, 8], [111, -12.5, 5.5], [120, -11, 5]]], [0, [[99, 40, 0], [111, 13, 1], [120, 12, 1]]], [1, [[97.5, 41, 3], [111, 16.5, 4], [120, 15, 4]]]];
const PRIESTS = [[-6.5, 57, 70], [-3, 58.4, 30], [0.5, 57.4, -24], [4, 58, -66]]; // x, z, which way they kneel

export function company(add, t, clock) {
  const m = fresh(), put = (kind, look, x, z, yaw, more) => add(kind, look, Object.assign(clear(m), { x, z, yaw, c: P.stand, a: P.stand, b: P.stand }, more));
  PRIESTS.forEach(([x, z, yaw], i) => put('priest', i % 2, x, z, yaw, { a: P.kneel, b: P.bow, k: 0, w: 1, turn: Math.sin(clock * 0.5 + i * 2) * 0.12, neck: 0 }));
  put('priest', 0, -9.5, 55.6, 24, { c: P.stand, tool: TOOL.cross, turn: Math.sin(clock * 0.4) * 0.2 });
  // The boy leads a horse up and down with loads until the raid; then he gets down behind the carts.
  const round = [[0, 13, 55], [9, 26, 53], [11, 26, 53], [21, 12, 56], [23, 12, 56], [34, 27, 53], [37, 27, 53], [48, 13, 56], [82, 13, 56], [87, 20, 60.5], [106, 20, 60.5], [116, 12, 55], [120, 11, 55]], boy = walk(round, t), hide = ramp(t, 87, 88) * (1 - ramp(t, 104, 106));
  put('boy', 0, boy.x, boy.z, boy.yaw, { ...boy, tool: TOOL.sack, a: P.sit, b: P.sit, w: hide, small: 0.8 });
  const horse = walk(round.map(([a, x, z]) => [a + 0.7, x - (a < 80 ? 0 : 1), z]), t);
  put('beast', 0, horse.x - 2.8 * Math.sin((horse.yaw * Math.PI) / 180), horse.z + 0.7, horse.yaw, { ...horse, c: P.ride, phase: horse.phase * (STRIDE.foot / STRIDE.horse), stride: horse.stride, rider: 0, neck: 0.15 });
  [[-17.5, 60.5, 80, 1], [-20, 54, 110, 2], [31, 58, -70, 1], [24, 61.5, 95, 2]].forEach(([x, z, yaw, look], i) => put('beast', look, x, z, yaw, { rider: 0, c: P.ride, neck: 0.62 + 0.3 * smooth(clamp(Math.sin(clock * 0.45 + i * 2.1) * 2)), phase: i * 0.3 }));
  if (t > 97) for (const [i, [look, path]] of HERALDS.entries()) {
    const w = walk(path, t, i * 0.37), stood = ramp(t, 109.5, 111.5);
    put('herald', look, w.x, w.z, w.yaw + (i % 2 ? 25 : -20) * stood, { ...w, tool: TOOL.staff, a: P.bow, b: P.bow, w: stood * (i === 1 ? 0.4 : 1), shown: ramp(t, path[0][0], path[0][0] + 1.5), mud: 0.25, sunk: 0.3 });
  }
}

const rand = rng(66), CROWS = Array.from({ length: 20 }, (_, i) => ({ x: (rand() - 0.5) * 44, z: 2 + rand() * 27, away: 11.5 + rand() * 6, back: 99 + rand() * 8, x2: (rand() - 0.5) * 38, z2: -3 + rand() * 14, s: rand(), r: 9 + rand() * 13, i }));
// Crows feed on the new-sown field, go up when the lines move, wheel over the woods, and come down again when it is over.
export function crows(put, t, clock) {
  for (const c of CROWS) {
    const up = ramp(t, c.away, c.away + 4) * (1 - ramp(t, c.back, c.back + 4.5)), home = t > 60, a = clock * (0.22 + c.s * 0.12) + c.s * 40;
    const gx = home ? c.x2 : c.x, gz = home ? c.z2 : c.z, ax = (c.i % 2 ? 50 : -50) + Math.cos(a) * (4 + c.r * 0.5), az = -12 + Math.sin(a) * c.r * 0.8, x = gx + (ax - gx) * up, z = gz + (az - gz) * up, y = (11 + 9 * c.s) * up;
    const beat = (clock * (1.9 + c.s) + c.s * 9) % 1, peck = Math.sin(clock * 1.1 + c.s * 50) > 0.35;
    const frame = up > 0.02 ? (beat < 0.3 ? 0 : beat < 0.5 ? 1 : beat < 0.8 ? 2 : 1) : peck ? 4 : 3;
    put(`crow/${frame}`, x, y, z, 0.024 + 0.007 * c.s, { flip: up > 0.02 ? Math.sin(a) > 0 : c.s > 0.5 });
  }
}
