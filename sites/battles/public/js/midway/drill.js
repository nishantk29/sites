// What the crews do, as plain functions of the clock: each job is a handful of drawn poses and the way it passes between them.
// Nothing here knows about the drawing, so tests can run it.
import { act, clamp, clear, falling, pose as p, posed, ramp } from '../engine/pace.js';
import { smooth } from '../engine/timeline.js';
import { TOOL } from './crew.js';

export const MAN = 0.0176; // metres for each of the hundred parts of a man: 1.76 metres tall
export const STRIDE = 78 * MAN; // ground covered by one full stride, left and right
const { sin, cos, PI, floor, abs, hypot, atan2 } = Math;
const list = {
  stand: p([9, 0, 2], [-9, 0, -2], [17, 45, 5], [-17, 45, 6], [0, 1, 0.05], 0.02), ease: p([12, 0, 4], [-9, 0, -4], [13, 52, 3], [-13, 52, 3], [0, 1, 0], 0.0, 1, 0.05, 0.12),
  fold: p([10, 0, 5], [-10, 0, -3], [-3, 66, 15], [4, 63, 16], [0, 1, 0], 0.0, 0, 0.05), run: p([9, 0, 3], [-9, 0, -2], [15, 60, 14], [-16, 62, 14], [0, 1, 0.3], 0.26, 2, -0.12),
  waveA: p([10, 0, 4], [-10, 0, -4], [17, 46, 5], [-26, 122, 8], [-0.3, 1, 0], 0.02, 0, -0.22, 0.15), waveB: p([10, 0, 4], [-10, 0, -4], [17, 48, 5], [-40, 108, 14], [-0.9, 0.5, 0.2], 0.05, 1, -0.2, -0.1),
  cheerA: p([11, 0, 3], [-11, 0, -3], [20, 122, 4], [-20, 122, 4], [0, 1, 0], -0.06, 0, -0.3), cheerB: p([11, 0, 3], [-11, 0, -3], [24, 98, 14], [-24, 98, 14], [0, 1, 0], 0.03, 2, -0.1),
  push: p([9, 0, 20], [-9, 0, -26], [11, 76, 40], [-11, 76, 40], [0, 1, 0], 0.55, 6, -0.45), pushB: p([9, 0, -24], [-9, 0, 20], [11, 74, 40], [-11, 74, 40], [0, 1, 0], 0.60, 7, -0.45),
  salute: p([7, 0, 1], [-7, 0, 0], [16, 44, 4], [-9, 91, 12], [0, 1, 0], -0.02, 0, 0.0), lookUp: p([11, 0, 5], [-11, 0, -5], [15, 48, 6], [-9, 93, 13], [0, 1, 0], -0.10, 0, -0.45, 0.1),
  pointUp: p([12, 0, 8], [-11, 0, -8], [15, 50, 8], [-16, 112, 34], [0, 0.7, 0.7], -0.05, 1, -0.4, 0.2), ordersA: p([11, 0, 5], [-11, 0, -4], [38, 88, 10], [-20, 118, 10], [0, 1, 0], 0.0, 0, -0.1), ordersB: p([11, 0, 5], [-11, 0, -4], [36, 74, 18], [-36, 92, 12], [-0.7, 0.7, 0], 0.05, 1, -0.05),
  kneel: p([9, 0, 18], [-9, 4, -20], [10, 34, 26], [-8, 32, 28], [0, 1, 0.4], 0.38, 23, 0.1), kneelB: p([9, 0, 18], [-9, 4, -20], [9, 26, 30], [-10, 40, 24], [0, 1, 0.4], 0.46, 23, 0.15),
  crouch: p([12, 0, 8], [-12, 0, -6], [12, 78, 14], [-12, 78, 14], [0, 1, 0], 0.55, 20, 0.2), aim: p([12, 0, 10], [-12, 0, -8], [8, 82, 30], [-8, 82, 30], [0, 0.4, 1], 0.0, 4, -0.25), aimB: p([12, 0, 10], [-12, 0, -8], [8, 80, 28], [-8, 80, 28], [0, 0.4, 1], -0.05, 5, -0.3),
  sitAim: p([13, 10, 32], [-13, 10, 32], [9, 60, 30], [-9, 60, 30], [0, 0.4, 1], -0.08, 24, -0.35), take: p([10, 0, 8], [-10, 0, -6], [9, 54, 24], [-9, 50, 22], [0.98, 0.1, 0.1], 0.25, 5, 0.2, -0.5), feed: p([10, 0, 12], [-10, 0, -8], [9, 88, 30], [-8, 82, 28], [0.6, 0.5, 0.5], 0.08, 2, -0.1, 0.35),
  hoseA: p([11, 0, 16], [-11, 0, -14], [6, 62, 30], [-10, 54, 8], [0.12, 0.12, 1], 0.22, 6, -0.05, -0.2), hoseB: p([11, 0, 16], [-11, 0, -14], [8, 64, 29], [-9, 56, 7], [0.3, 0.16, 1], 0.18, 7, -0.05, -0.1),
  haulA: p([10, 0, 20], [-10, 0, -10], [5, 62, 34], [-5, 58, 26], [0, 0.1, 1], 0.30, 6, 0), haulB: p([10, 0, 20], [-10, 0, -14], [5, 56, 12], [-7, 54, 6], [0, 0.1, 1], -0.22, 9, 0),
  rowA: p([7, 5, 30], [-7, 5, 28], [6, 50, 36], [-6, 50, 36], [0, 0.1, 1], 0.42, 28, -0.2), rowB: p([7, 5, 30], [-7, 5, 28], [7, 52, 14], [-7, 52, 14], [0, 0.1, 1], -0.22, 28, 0.1), sit: p([8, 3, 22], [-8, 3, 22], [9, 36, 20], [-9, 36, 20], [0, 1, 0], 0.16, 28, 0.1),
  carry: p([9, 0, 4], [-9, 0, -4], [9, 60, 20], [-10, 58, 18], [1, 0.05, 0], 0.02, 1), bear: p([9, 0, 4], [-9, 0, -4], [15, 42, 5], [-15, 42, 5], [0, 0, 1], 0.08), reachA: p([11, 0, 8], [-9, 0, -4], [9, 102, 28], [-12, 94, 30], [0.2, 0.6, 0.7], 0.04, 0, -0.35), reachB: p([11, 0, 8], [-9, 0, -4], [11, 94, 30], [-9, 104, 27], [-0.2, 0.6, 0.7], 0.08, 0, -0.3, 0.15),
  rail: p([10, 0, 8], [-10, 0, -8], [16, 60, 26], [-16, 60, 26], [0, 1, 0], 0.22, 1, 0.05), mourn: p([7, 0, 1], [-7, 0, 0], [5, 47, 17], [-4, 46, 17], [0.1, 0.2, 1], 0.05, 0, 0.32), climbA: p([8, 18, 12], [-8, 2, 10], [9, 112, 16], [-9, 84, 18], [0, 1, 0], 0.06, 0, -0.2), climbB: p([8, 2, 10], [-8, 18, 12], [9, 84, 18], [-9, 112, 16], [0, 1, 0], 0.06, 0, -0.2),
  swimA: p([9, 0, -8], [-9, 0, 6], [22, 74, 24], [-14, 90, 26], [0, 1, 0], 0.3, 0, -0.5), swimB: p([9, 0, 6], [-9, 0, -8], [14, 90, 26], [-22, 74, 24], [0, 1, 0], 0.3, 0, -0.5),
  sweepA: p([10, 0, 8], [-10, 0, -6], [-4, 72, 22], [-10, 52, 22], [0.35, 0.9, -0.3], 0.25, 2, 0.2, -0.3), sweepB: p([10, 0, 8], [-10, 0, -6], [6, 72, 22], [2, 52, 24], [-0.35, 0.9, -0.3], 0.25, 2, 0.2, 0.3), look: p([9, 0, 3], [-9, 0, -3], [7, 88, 18], [-7, 88, 18], [0, 0, 1], 0.0, 0, 0.0),
  lieA: p([16, 0, 5], [-8, 2, 2], [34, 74, 2], [-31, 92, -2], [0.5, 0.8, 0], 0, 0, 0, 0.1), lieB: p([13, 9, 12], [-13, 0, -2], [17, 54, 15], [-32, 56, 2], [0.7, 0.4, 0], 0.1, 6, 0.25, 0.3),
};
export const { POSES, POSE } = posed(list);

const P = POSE, wave = (x) => 0.5 + 0.5 * sin(x), swap = (m, a, b, beat, tool = 0, w = 1) => { act(m, a, b, wave(beat), w); m.tool = tool; };
/** Each job, given a figure's state, a clock that runs while the picture is alive, and the man's own number between 0 and 1. */
export const JOBS = {
  stand: (m, c, s) => { act(m, P.stand, P.ease, smooth(wave(c * 0.35 + s * 40)), 1); m.turn = 0.35 * sin(c * 0.23 + s * 50); }, fold: (m, c, s) => { act(m, P.fold, P.fold, 0, 1); m.turn = 0.4 * sin(c * 0.2 + s * 50); },
  wave: (m, c, s) => swap(m, P.waveA, P.waveB, c * (4.4 + s) + s * 30, TOOL.cap), cheer: (m, c, s) => swap(m, P.cheerA, P.cheerB, c * (3.2 + s) + s * 9), salute: (m) => act(m, P.salute, P.salute, 0, 1),
  push: (m, c, s) => { swap(m, P.push, P.pushB, c * 2.6 + s * 2); }, watch: (m, c, s) => { act(m, P.lookUp, P.stand, smooth(clamp(sin(c * 0.4 + s * 30) * 2 - 0.7)), 1); m.turn = 0.3 * sin(c * 0.5 + s * 20); }, point: (m, c, s) => { act(m, P.pointUp, P.lookUp, smooth(clamp(sin(c * 0.6 + s * 20) * 2 - 0.9)), 1); },
  orders: (m, c, s) => swap(m, P.ordersA, P.ordersB, c * 2.8 + s * 9, TOOL.flag), kneel: (m, c, s) => swap(m, P.kneel, P.kneelB, c * 3 + s * 20, s > 0.5 ? TOOL.spanner : 0), crouch: (m, c, s) => { act(m, P.crouch, P.crouch, 0, 1); m.turn = 0.3 * sin(c + s * 20); },
  gun: (m, c, s) => swap(m, P.aim, P.aimB, c * 21 + s * 9), sitGun: (m, c, s) => { act(m, P.sitAim, P.sitAim, 0, 1); m.turn = 0.12 * sin(c * 1.4 + s * 9); }, load: (m, c, s) => { const u = (c * 0.55 + s) % 1; act(m, P.take, P.feed, smooth(clamp(u < 0.5 ? u * 2.6 : (1 - u) * 2.6)), 1); m.tool = u < 0.55 ? TOOL.shell : 0; },
  hose: (m, c, s) => swap(m, P.hoseA, P.hoseB, c * 1.7 + s * 9, TOOL.hose), haul: (m, c, s) => swap(m, P.haulA, P.haulB, c * 2.2 + s * 1.2), row: (m, c, s) => swap(m, P.rowA, P.rowB, c * 1.5 + s * 100), sit: (m, c, s) => { act(m, P.sit, P.sit, 0, 1); m.turn = 0.45 * sin(c * 0.3 + s * 50); }, carry: (m) => { act(m, P.carry, P.carry, 0, 1); m.tool = TOOL.shell; }, bear: (m) => act(m, P.bear, P.bear, 0, 1), run: (m) => act(m, P.run, P.run, 0, 1),
  reach: (m, c, s) => swap(m, P.reachA, P.reachB, c * 1.9 + s * 9, s > 0.4 ? TOOL.spanner : 0), rail: (m, c, s) => { act(m, P.rail, P.rail, 0, 1); m.turn = 0.3 * sin(c * 0.3 + s * 40); }, mourn: (m, c, s) => { act(m, P.mourn, P.mourn, 0, 1); m.tool = s > 0.3 ? TOOL.cap : 0; }, climb: (m, c, s) => swap(m, P.climbA, P.climbB, c * 2 + s * 9), swim: (m, c, s) => swap(m, P.swimA, P.swimB, c * 2.6 + s * 9),
  sweep: (m, c, s) => swap(m, P.sweepA, P.sweepB, c * 2.4 + s * 9, TOOL.broom), glass: (m, c, s) => { act(m, P.look, P.look, 0, 1); m.tool = TOOL.glass; m.turn = 0.35 * sin(c * 0.3 + s * 9); }, lie: (m, c, s) => { act(m, s > 0.5 ? P.lieA : P.lieB, P.lieB, 0, 1); m.tilt = s > 0.3 ? 1.5 : -1.5; },
};
const STRIDES = new Set(['run', 'carry', 'bear', 'stand', 'push']);
/**
 * One man at battle second `t`. He has a place and a job, or a `path` of [second, x, z] that he walks, with his job at either
 * end of it. `falls` is when he is hit. The picture's idle clock moves those who stand, the battle's clock those who walk.
 */
export function moveMan(man, t, clock, m) {
  clear(m); const s = man.seed; let x = man.x, z = man.z, yaw = man.yaw, speed = 0, gone = 0, job = man.job; const now = man.falls === undefined ? t : Math.min(t, man.falls);
  if (man.path) {
    const q = man.path; let i = 0; while (i < q.length - 2 && q[i + 1][0] <= now) i++; const a = q[i], b = q[i + 1], long = hypot(b[1] - a[1], b[2] - a[2]), u = clamp((now - a[0]) / (b[0] - a[0])); x = a[1] + (b[1] - a[1]) * u; z = a[2] + (b[2] - a[2]) * u;
    for (let k = 0; k < i; k++) gone += hypot(q[k + 1][1] - q[k][1], q[k + 1][2] - q[k][2]); gone += long * u; speed = u > 0 && u < 1 ? long / (b[0] - a[0]) : 0;
    if (long > 0.05 && (speed > 0 || man.yaw === undefined)) { yaw = atan2(b[1] - a[1], -(b[2] - a[2])); if (man.back) yaw += PI; } if (speed > 0.2 && !STRIDES.has(job)) job = 'run';
  }
  JOBS[job](m, clock, s); m.x = x; m.z = z; m.yaw = yaw ?? 0; m.speed = speed;
  if (speed > 0.05) { m.phase = gone / STRIDE + s; m.stride = ramp(speed, 0.05, 1.2); }
  if (man.falls !== undefined && t > man.falls) { const f = falling(t - man.falls, s > 0.5 ? 1 : -1), lie = s > 0.5 ? P.lieA : P.lieB; m.b = lie; m.k = f.down; m.tilt = f.tilt; m.faded = f.faded; m.stride *= 1 - f.down; m.tool = 0; }
  return m;
}
export const facing = (dx, dz) => atan2(dx, -dz);
