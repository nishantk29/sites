// How Panipat's people and beasts move, as plain functions of the battle's clock, so the slider can run them backwards and tests
// can check them with no browser. Every figure's own path is worked out once, from its unit's place (battle.js) and its own place
// in the ranks; its steps and the way it faces come from that path, so nobody slides and nobody walks on the spot.
import { poseAt, smooth } from '../engine/timeline.js';
import { act, clamp, clear, falling, fresh, gait, holding, lagOf, onwards, pose as p, posed, ramp } from '../engine/pace.js';
import { TOOL } from './figures.js';
import { CARTS } from './battle.js';
import { cartLine } from './carts.js';
import { eyeAt } from './views.js';

export { fresh } from '../engine/pace.js';
export const MAN = 0.024; // field units per body unit: a man of about 100 stands 2.4 units tall, a horse is a little under 4 long
const { atan2, hypot, round, floor, max, min, sin, cos, abs, PI } = Math, TAU = PI * 2, DEG = 180 / PI;
// Ground covered by one full stride. A foot on the ground goes back as fast as the body goes on.
export const STRIDE = { foot: 68 * MAN, horse: 150 * MAN, elephant: 136 * MAN };
export const rides = (kind) => kind === 'archer' || kind === 'afghan' || kind === 'babur' || kind === 'drummer';
export const towers = (kind) => kind === 'elephant' || kind === 'sultan';

// --- the drawn poses ------------------------------------------------------------------------------------------------
// An archer looses forwards, over his horse's shoulder, or behind him: the same pose turned about at the waist.
const turned = (q, a) => { const c = cos(a), s = sin(a), r = ([x, y, z]) => [x * c + z * s, y, z * c - x * s]; return { ...q, hL: r(q.hL), hR: r(q.hR), w: r(q.w), twist: q.twist + a * 0.92 }; };
export const AIMS = { ahead: 0, left: 1.3, right: -0.75, behind: 2.35 };
const full = p([19, 5, 12], [-19, 5, 12], [5, 86, 40], [-15, 84, -2], [0.12, 0.98, -0.08], -0.04, 0, 0, -0.95), loosed = p([19, 5, 12], [-19, 5, 12], [5, 83, 42], [-22, 90, -13], [0.05, 0.98, 0.15], -0.02, 0, 0, -1);
const list = {
  stand: p([9, 0, 3], [-9, 0, -2], [17, 46, 7], [-17, 46, 8], [0, 1, 0.05], 0.02),
  ease: p([12, 0, 5], [-8, 0, -4], [12, 60, 17], [-17, 60, 13], [0.04, 1, 0], 0.03, 1, 0.1, 0.12),
  ride: p([19, 5, 12], [-19, 5, 12], [5, 56, 21], [-17, 58, 13], [0, 1, 0.12], 0.05),
  rest: p([19, 5, 12], [-19, 5, 12], [5, 56, 21], [-20, 54, 5], [-0.3, 0.75, 0.55], 0.06, 0, 0.05, 0.08),
  spur: p([19, 5, 12], [-19, 5, 12], [4, 66, 30], [-18, 60, 16], [-0.1, 0.85, 0.5], 0.34, -3, -0.25),
  nock: p([19, 5, 12], [-19, 5, 12], [7, 64, 27], [0, 64, 18], [0.55, 0.8, 0.1], 0.10, 0, 0.3, -0.45),
  fullA: turned(full, AIMS.ahead), loosedA: turned(loosed, AIMS.ahead), fullL: turned(full, AIMS.left), loosedL: turned(loosed, AIMS.left),
  fullR: turned(full, AIMS.right), loosedR: turned(loosed, AIMS.right), fullB: turned(full, AIMS.behind), loosedB: turned(loosed, AIMS.behind),
  level: p([19, 5, 12], [-19, 5, 12], [9, 62, 24], [-17, 56, 4], [0.14, -0.03, 1], 0.2, 0, 0, -0.1),
  thrust: p([19, 5, 12], [-19, 5, 12], [12, 66, 22], [-13, 60, 30], [0.12, -0.14, 1], 0.36, -2, 0, 0.35),
  sabreUp: p([19, 5, 12], [-19, 5, 12], [12, 68, 22], [-20, 112, -4], [0.1, 0.55, -0.75], -0.02, -3, 0, -0.25),
  sabreCut: p([19, 5, 12], [-19, 5, 12], [10, 64, 18], [-15, 62, 31], [-0.15, -0.1, 1], 0.42, -2, 0.1, 0.4),
  shelter: p([19, 5, 12], [-19, 5, 12], [6, 103, 20], [-15, 62, 16], [-0.2, 0.9, 0.3], 0.28, 0, 0.35, 0.1),
  point: p([19, 5, 12], [-19, 5, 12], [5, 56, 21], [-14, 82, 40], [0, 0.2, 1], 0.04, 0, 0, 0.2),
  shade: p([19, 5, 12], [-19, 5, 12], [5, 56, 21], [-13, 72, 17], [0.42, 0.86, 0.24], 0.02),
  drumA: p([19, 5, 12], [-19, 5, 12], [15, 58, 26], [-15, 84, 22], [0, 0.5, 1], 0.1, 0, 0.1, 0.1), drumB: p([19, 5, 12], [-19, 5, 12], [15, 80, 22], [-16, 58, 28], [0, -0.35, 1], 0.12, 0, 0.1, -0.1),
  goad: p([19, 5, 12], [-19, 5, 12], [9, 54, 24], [-15, 74, 24], [0.1, 0.65, 0.75], 0.05, 0, 0.1), goadHit: p([19, 5, 12], [-19, 5, 12], [8, 54, 26], [-10, 66, 36], [0.15, -0.55, 0.8], 0.24, 0, 0.3, 0.15),
  // On foot.
  ready: p([9, 0, 16], [-9, 0, -12], [12, 60, 24], [-15, 54, 4], [0.12, 0.1, 1], 0.12, 4, 0, -0.2), stab: p([9, 0, 24], [-9, 0, -16], [12, 64, 24], [-10, 62, 32], [0.1, 0.05, 1], 0.32, 7, 0, 0.3),
  run: p([9, 0, 3], [-9, 0, -2], [15, 58, 16], [-17, 58, 14], [-0.1, 0.8, 0.6], 0.28, 2, -0.15),
  load: p([10, 0, 7], [-9, 0, -3], [7, 100, 24], [-3, 52, 25], [0.12, 0.98, 0.02], 0.12, 1, 0.25, -0.1), ram: p([10, 0, 7], [-9, 0, -3], [6, 82, 25], [-3, 52, 25], [0.12, 0.98, 0.02], 0.2, 1, 0.3, -0.1),
  blow: p([10, 0, 5], [-9, 0, -4], [5, 78, 24], [-9, 70, 16], [0.55, 0.45, 0.7], 0.06, 0, 0.35, -0.1),
  aim: p([8, 0, 18], [-9, 0, -12], [2, 84, 34], [-9, 81, 13], [0.06, 0.0, 1], 0.06, 3, 0.08, -0.45), kick: p([8, 0, 18], [-9, 0, -14], [2, 90, 28], [-10, 86, 5], [0.06, 0.16, 1], -0.12, 2, -0.1, -0.5),
  touch: p([12, 0, 14], [-10, 0, -10], [14, 60, 6], [-8, 62, 32], [0.05, -0.12, 1], 0.24, 4, 0.1, 0.35), flinch: p([10, 0, 4], [-10, 0, -6], [10, 92, 4], [-10, 92, 4], [0, 1, 0], 0.22, 7, 0.4, 0.3),
  deadA: p([16, 0, 5], [-8, 2, 2], [34, 74, 2], [-31, 92, -2], [0.5, 0.8, 0], 0, 0, 0, 0.1), deadB: p([13, 9, 12], [-13, 0, -2], [17, 54, 15], [-32, 56, 2], [0.7, 0.4, 0], 0.1, 6, 0.25, 0.3), deadC: p([8, 0, 0], [-15, 10, 8], [28, 104, 5], [-12, 52, 12], [0.2, 1, 0], -0.05, 3, -0.2, -0.3),
};
export const { POSES, POSE } = posed(list);

// --- where each stands in his unit ----------------------------------------------------------------------------------------
// Horses need room: how many ride abreast, and when. Between two times they pass from one order to the other as they ride.
const ORDER = {
  vanguard: [[0, 8]], centre: [[0, 15]], right: [[0, 8], [43, 8], [48, 4], [56, 4], [60, 9]], left: [[0, 8], [41, 8], [46, 4], [54, 4], [58, 9]], reserve: [[0, 4], [15, 4], [18, 2], [52, 2], [64, 4]],
  flankRight: [[0, 3], [60, 3], [66, 6]], flankLeft: [[0, 3], [60, 3], [66, 6]], elephants: [[0, 8]],
  lodiVan: [[0, 34], [44, 33], [74, 26]], lodiCentre: [[0, 30], [44, 29], [74, 22]], lodiLeft: [[0, 11]], lodiRight: [[0, 11]],
};
const DEEP = { horse: 3.6, crowd: 2.7, elephant: 5.4 };
const inRank = (i, files, count) => { const r = floor(i / files), here = min(files, count - r * files); return [(i % files) - (here - 1) / 2, r - (Math.ceil(count / files) - 1) / 2 + ((i % files) % 2) * 0.34]; };
/** Where a figure stands from the middle of its unit: how far to the right, how far back. */
export function berth(unit, i, pose, t, out = [0, 0]) {
  const order = ORDER[unit.id], f = unit.figures[i];
  if (!order) { out[0] = (f.u - 0.5) * pose.w; out[1] = (f.v - 0.5) * pose.d; return out; }
  let k = 0; while (k < order.length - 1 && order[k + 1][0] <= t) k++;
  const a = order[k], b = order[min(order.length - 1, k + 1)], u = b[0] > a[0] ? smooth(clamp((t - a[0]) / (b[0] - a[0]))) : 0, n = unit.figures.length, own = unit.side === 'lodi';
  // The unit's breadth from the front is its width, or its depth once it has wheeled to face the flank.
  const wide = pose.w * (1 - pose.side) + pose.d * pose.side, deep = pose.d * (1 - pose.side) + pose.w * pose.side, at = (files) => { const [x, y] = inRank(i, files, n), ranks = Math.ceil(n / files); return [x * max(wide / files, own ? 1.06 : 1.35), y * (towers(unit.kind) ? DEEP.elephant : max(DEEP[own ? 'crowd' : 'horse'], own ? deep / ranks : 0))]; };
  const p0 = at(a[1]), p1 = u > 0 ? at(b[1]) : p0; out[0] = p0[0] + (p1[0] - p0[0]) * u; out[1] = p0[1] + (p1[1] - p0[1]) * u;
  return out;
}
// Which way a unit's front looks, in degrees: 0 north, 90 east. Babur's wings and flanking parties wheel in on the Sultan's army.
const WHEEL = { right: [[0, 180], [44, 180], [48, 215], [54, 170], [60, 92]], left: [[0, 180], [42, 180], [46, 145], [52, 190], [58, 268]], reserve: [[0, 180], [14, 180], [17, 285], [22, 285], [26, 180], [44, 180], [50, 200], [62, 175], [72, 95]],
  flankRight: [[0, 180], [47, 185], [52, 200], [57, 165], [61, 110], [66, 5]], flankLeft: [[0, 180], [47, 175], [52, 160], [57, 195], [61, 250], [66, 355]] };
const front = (unit, t) => { const w = WHEEL[unit.id]; if (!w) return unit.side === 'babur' ? 180 : 0; let k = 0; while (k < w.length - 2 && w[k + 1][0] <= t) k++; return w[k][1] + (w[k + 1][1] - w[k][1]) * smooth(clamp((t - w[k][0]) / (w[k + 1][0] - w[k][0]))); };
const LOOSE = { matchlock: 0.25, gun: 0, sultan: 0, babur: 0, foot: 1.4, elephant: 1.5 };
const screens = cartLine(CARTS).filter((c) => c.kind === 'mantlet').map((c) => c.x);

export const TICK = 0.25;
// The way ridden through a unit's places: it passes each at its time without stopping there, unless it really does stand.
function flow(keys, t, axis) {
  let i = 0; while (i < keys.length - 2 && keys[i + 1].t <= t) i++;
  const rise = (k) => (k < 0 || k > keys.length - 2 ? 0 : (keys[k + 1][axis] - keys[k][axis]) / (keys[k + 1].t - keys[k].t)), pace = (k) => { const a = rise(k - 1), b = rise(k); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
  const a = keys[i], b = keys[i + 1], long = b.t - a.t, u = clamp((t - a.t) / long), w = u * u * (3 - 2 * u); return a[axis] + (b[axis] - a[axis]) * w + long * u * (1 - u) * (pace(i) * (1 - u) - pace(i + 1) * u);
}
// Nobody rides or runs through the reader. Whoever would come too near the place the picture is seen from goes round it: he keeps to
// the side he would have passed on, and starts to turn aside two seconds before.
function goRound(kind, x, z, eyes) {
  const room = kind === 'foot' ? 3 : 4, n = x.length, off = (k) => hypot(x[k] - eyes[k].x, z[k] - eyes[k].z), near = (k) => { const e = eyes[k], side = atan2(x[k] - e.x, z[k] - e.z) - e.look; return off(k) < room && abs(atan2(sin(side), cos(side))) < 0.8; };
  for (let pass = 0; pass < 4; pass++) for (let k = 0; k < n; k++) {
    if (!near(k)) continue;
    let to = k, c = k; while (to + 1 < n && eyes[to + 1].leg === eyes[k].leg && near(to + 1)) { to++; if (off(to) < off(c)) c = to; }
    const e = eyes[c], d = off(c), [nx, nz] = d > 0.05 ? [(x[c] - e.x) / d, (z[c] - e.z) / d] : [cos(e.look), -sin(e.look)], more = room - d + 0.1;
    for (let q = max(0, k - 8); q <= min(n - 1, to + 8); q++) { const w = smooth(clamp(1 - max(k - q, q - to, 0) / 8)); x[q] += nx * more * w; z[q] += nz * more * w; }
    k = to;
  }
}
/** The path of every figure of a unit, once and for all: place, heading, ground covered and speed, four times a second. */
export function pathsOf(unit, duration) {
  const n = round(duration / TICK) + 1, count = unit.figures.length, spots = [], b = [0, 0], crowd = unit.side === 'lodi', eyes = Array.from({ length: n }, (_, k) => eyeAt(k * TICK));
  for (let i = 0; i < n; i++) { const t = i * TICK, q = poseAt(unit.keys, t), a = front(unit, t); if (rides(unit.kind)) { q.x = flow(unit.keys, t, 'x'); q.z = flow(unit.keys, t, 'z'); } q.side = abs(sin(a / DEG)) ** 2; q.t = t; q.c = cos((a) / DEG); q.s = sin((a) / DEG); q.front = a; spots.push(q); }
  return unit.figures.map((f, i) => {
    const x = new Float32Array(n), z = new Float32Array(n), yaw = new Float32Array(n), dist = new Float32Array(n), speed = new Float32Array(n), loose = LOOSE[unit.kind] ?? (crowd ? 0.5 : 0.6), lag = lagOf(f) * 0.2;
    for (let k = 0; k < n; k++) {
      const q = spots[max(0, k - round(lag / TICK))]; berth(unit, i, q, q.t, b); const r = loose * (1 + q.wild * 0.6), X = b[0] + f.jx * r, Z = b[1] + f.jz * r;
      x[k] = q.x + X * q.c - Z * q.s; z[k] = q.z + X * q.s + Z * q.c;
      if (unit.kind === 'matchlock') { x[k] = screens[round((i / (count - 1)) * (screens.length - 1))] + (i % 2 ? 0.55 : -0.5); z[k] = CARTS.z - 2.35 - (i % 3) * 0.18; }
    }
    if (unit.kind === 'afghan') { // the living draw away from where the Sultan fell, until they leave the field
      const k = round(87 / TICK), dx = x[k] + 3, dz = z[k] - 24, d = hypot(dx, dz) + 0.01, more = (Math.sqrt(d * d + 72) - d) / d; for (let q = round(79 / TICK); q < n; q++) { const w = ramp(q * TICK, 79, 87) * (1 - ramp(q * TICK, 91, 99)); x[q] += dx * more * w; z[q] += dz * more * w; }
    }
    if (crowd && !towers(unit.kind)) goRound(unit.kind, x, z, eyes);
    let now = spots[0].front;
    for (let k = 0; k < n; k++) {
      const a = max(0, k - 1), c = min(n - 1, k + 1), dx = x[c] - x[a], dz = z[c] - z[a], v = hypot(dx, dz) / ((c - a) * TICK); speed[k] = v; if (k) dist[k] = dist[k - 1] + hypot(x[k] - x[k - 1], z[k] - z[k - 1]);
      // A man on the move faces where he goes; standing, he faces the enemy, and in a crowd shot at from all sides, outwards.
      const q = spots[k]; let want = q.front; if (crowd && q.wild > 0.45 && unit.kind !== 'elephant') { const out = atan2(x[k] + 3, -(z[k] - 20)) * DEG, near = clamp(hypot((x[k] + 3) / 20, (z[k] - 20) / 12)); want = out * near * near + f.jx * 60 * (1 - near); }
      if (unit.kind === 'elephant' && k * TICK > 47 + f.luck * 9 && i % 3 === 1) want = f.jx > 0 ? 165 : -165;
      const go = smooth(clamp((v - 0.45) / 0.6)), way = atan2(dx, -dz) * DEG; let turn = (((go > 0.5 ? way : want) - now) % 360 + 540) % 360 - 180;
      now += max(-1, min(1, turn / 40)) * (towers(unit.kind) ? 55 : 150) * TICK; yaw[k] = now;
    }
    // How long he has stood and will stand, over three quarters of a second either way, so that a horse has its head up before it goes.
    const calm = speed.map((_, k) => { let sum = 0; for (let q = -3; q <= 3; q++) sum += speed[min(n - 1, max(0, k + q))] < 0.12 ? 1 : 0; return sum / 7; });
    const steady = speed.map((_, k) => { let sum = 0; for (let q = -3; q <= 3; q++) sum += speed[min(n - 1, max(0, k + q))]; return sum / 7; }); // his pace without its jolts
    return { x, z, yaw, dist, speed, calm, steady };
  });
}
export const along = (table, t) => { const x = min(table.length - 1, max(0, t / TICK)), i = floor(x), j = min(table.length - 1, i + 1); return table[i] + (table[j] - table[i]) * (x - i); };
export const pathsFor = (army, duration) => army.map((u) => pathsOf(u, duration));

// --- the archers ------------------------------------------------------------------------------------------------------------
// When each unit shoots, and how long a man takes from one arrow to the next.
export const SHOOTING = { vanguard: [31, 78], centre: [60, 79], right: [43, 86], left: [41, 86], reserve: [56, 82], flankRight: [47, 90], flankLeft: [47, 90], lodiVan: [30, 66], lodiCentre: [44, 70], lodiLeft: [36, 70], lodiRight: [36, 70] };
export const CYCLE = 2.8, LOOSE_AT = 1.75;
export const isArcher = (unit, i) => unit.kind === 'archer' || (unit.kind === 'afghan' && i % 4 === 0);
export function shot(unit, f, t) { const w = SHOOTING[unit.id]; if (!w) return null; const since = t - w[0] - f.luck * CYCLE; return since < 0 || t > w[1] - f.luck * 2 ? null : { c: since % CYCLE, n: floor(since / CYCLE) }; }
export const looseTime = (unit, f, n) => SHOOTING[unit.id][0] + f.luck * CYCLE + n * CYCLE + LOOSE_AT;
/** Where an archer's arrows go: into the Sultan's crowd for Babur's men, at the carts or the riders outside it for his. */
export const markFor = (unit, x, z) => (unit.side === 'babur' ? [-3 + clamp((x + 30) / 60) * 14 - 7, z < 0 ? 4 : z > 34 ? 32 : max(8, min(28, z))] : hypot((x + 3) / 20, (z - 18) / 13) > 0.8 && z > 0 ? [x * 1.7, z + (z - 18) * 0.8] : [x, -12]);
const aimFor = (off) => { const a = ((off % 360) + 540) % 360 - 180; return a > -150 && a < -55 ? 'L' : a <= -150 || a > 125 ? 'B' : a > 40 ? 'R' : 'A'; }; // off: how far to the right of the way he faces
const LOOKING = { A: 0, L: 1.0, R: -0.55, B: 1.7 };
// Which way arrow n goes is settled once, from where the man is when he lets go: nobody changes his mind with the bow half drawn.
function wayOf(unit, f, w, n) {
  const ways = (w.ways ??= []); if (ways[n]) return ways[n];
  const at = min(looseTime(unit, f, n), SHOOTING[unit.id][1], f.falls), x = along(w.x, at), z = along(w.z, at), mark = markFor(unit, x, z);
  return (ways[n] = aimFor(atan2(mark[0] - x, -(mark[1] - z)) * DEG - along(w.yaw, at) - f.jx * 12));
}
function shooting(m, c, way) {
  const P = POSE, F = P[`full${way}`], L = P[`loosed${way}`]; m.tool = c < LOOSE_AT ? TOOL.drawn : TOOL.bow; m.state = 'shooting';
  m.turn = LOOKING[way] * ramp(c, 0.45, 0.95) * (1 - ramp(c, 2.3, CYCLE));
  if (c < 0.6) return act(m, P.nock, P.nock, 0);
  if (c < 1.35) return act(m, P.nock, F, smooth((c - 0.6) / 0.75));
  if (c < LOOSE_AT) return act(m, F, F, 0);
  if (c < 1.87) return act(m, F, L, (c - LOOSE_AT) / 0.12);
  return act(m, L, P.nock, ramp(c, 2.1, CYCLE));
}

// The matchlock men. Before the enemy is close they wait, some blowing on their matches; while he is, each man loads, blows and
// fires in his own turn. `turn` is 0 at the shot.
export const VOLLEY = { from: 33, to: 78, every: 5.5 };
export function matchlock(t, i) {
  if (t < VOLLEY.from - 5 || t >= VOLLEY.to) return { does: i % 3 === 1 ? 'blow' : 'load', turn: -1 };
  if (t < VOLLEY.from) return { does: 'aim', turn: -1 };
  const u = ((t - VOLLEY.from) / VOLLEY.every + i * 0.37) % 1;
  return { does: u < 0.14 || u > 0.8 ? 'aim' : u < 0.56 ? 'load' : 'blow', turn: u * VOLLEY.every };
}
// When he began what he is doing at t, and when he will be done with it.
function spell(t, i) {
  const { from, to, every } = VOLLEY; if (t < from - 5) return [-9, from - 5]; if (t >= to) return [to, 1e6]; if (t < from) return [from - 5, from];
  const u = ((t - from) / every + i * 0.37) % 1, [a, b] = u < 0.14 ? [-0.2, 0.14] : u < 0.56 ? [0.14, 0.56] : u < 0.8 ? [0.56, 0.8] : [0.8, 1.14]; return [max(from, t - (u - a) * every), min(to, t + (b - u) * every)];
}
/** The last moment before t at which man i fired, or null. */
export const lastShot = (t, i) => { const m = matchlock(t, i); return m.turn >= 0 && t - m.turn >= VOLLEY.from ? t - m.turn : null; };

// The light: early morning at the start, hard noon by the time the army breaks. 0 to 1.
export const morningTo = (t) => smooth(clamp(t / 76));

/** Where one figure is and what it does at time t. `clock` runs even while the battle is paused, for small idle movements. */
export function figureMove(unit, i, path, t, clock, m = fresh()) {
  const f = unit.figures[i]; doing(unit, i, path, t, clock, m);
  if (t < f.falls) { const k = holding(f, t); m.w *= k; m.turn *= k; m.neck *= k; m.rear *= k; }
  return m;
}
// How hard a unit is pressed is asked once for all its men.
function wildness(unit, path, t) { if (path.at !== t) { path.at = t; path.wild = poseAt(unit.keys, t).wild; } return path.wild; }
function doing(unit, i, path, t, clock, m) {
  clear(m); const P = POSE, f = unit.figures[i], w = path[i], kind = unit.kind, up = rides(kind), big = towers(kind), dead = t >= f.falls, at = dead ? f.falls : t, idle = sin(clock * (0.5 + f.luck * 0.4) + f.phase), slow = smooth(clamp(idle * 1.5 + 0.5));
  m.x = along(w.x, at); m.z = along(w.z, at); m.yaw = along(w.yaw, at) + f.jx * (up ? 12 : 20); const speed = along(w.speed, at), go = gait(speed), wild = dead ? 0 : wildness(unit, path, t);
  m.phase = along(w.dist, at) / (big ? STRIDE.elephant : up ? STRIDE.horse : STRIDE.foot) + f.phase / TAU; m.stride = go; m.state = go > 0.02 ? 'walking' : 'standing'; m.c = up || big ? P.ride : P.stand; m.wild = wild; m.aboard = 1;
  if (up) m.gallop = smooth(clamp((speed - 1.15) / 1.5));
  if (dead) return fallen(unit, f, i, m, t - f.falls, up, big, w);
  m.turn = idle * 0.3 * (1 - go);
  if (big) return beast(unit, f, i, m, t, clock, wild, go);
  if (up) return rider(unit, f, i, m, t, clock, wild, go, slow, w);
  if (kind === 'matchlock') return gunman(f, i, m, t, slow);
  // Foot soldiers with spears: they stand easy, come on at a run, and close up when the riders are behind them.
  m.tool = TOOL.spear; if (go > 0.3) return act(m, P.run, P.run, 0, ramp(go, 0.3, 0.8)); const still = 1 - ramp(go, 0.12, 0.3);
  const c = (t * 0.6 + f.phase) % 1, k = c < 0.5 ? smooth(c * 2) : 1 - smooth((c - 0.5) * 2); return wild > 0.35 ? act(m, P.ready, P.stab, k * clamp(wild * 1.2), still * ramp(wild, 0.35, 0.6)) : act(m, P.ease, P.ease, 0, still * (1 - ramp(wild, 0.15, 0.35)) * (0.6 + 0.4 * slow));
}
function fallen(unit, f, i, m, since, up, big, w) {
  const P = POSE, way = i % 3 ? -1 : 1, down = falling(since, way), side = i % 2 ? 1 : -1, at = f.falls, on = onwards(since) / TICK, dx = along(w.x, at) - along(w.x, at - TICK), dz = along(w.z, at) - along(w.z, at - TICK);
  m.went = [m.x, m.z, m.yaw, hypot(dx, dz) / TICK, m.stride, m.gallop, m.phase]; m.x += dx * on; m.z += dz * on; m.phase += (hypot(dx, dz) * on) / (big ? STRIDE.elephant : up ? STRIDE.horse : STRIDE.foot);
  m.state = 'dead'; m.stride *= 1 - down.down; m.gallop *= 1 - down.down; m.faded = down.faded; m.wild = 0; m.w = down.down;
  if (big) { m.roll = smooth(clamp(since / 2.4)) * 1.42 * side; m.a = m.b = P.deadA; m.aboard = 1 - ramp(since, 1.95, 2.15); m.rider = m.aboard > 0 ? 1 : 0; m.neck = 0.6 * smooth(clamp(since / 0.4)) * (1 - down.down); m.drop = 20 * smooth(clamp(since / 1.2)); return m; }
  m.yaw += ((i % 2 ? 90 : -90) + f.jx * 80) * (up ? 0.35 : 1) * down.down; m.a = m.b = [P.deadA, P.deadB, P.deadC][i % 3]; m.turn = f.jz * down.down; m.sunk = 0.25 * down.down; m.tilt = down.tilt;
  // One horse in three goes down with its rider. The others throw him and run off out of the picture.
  if (up) { m.horse = i % 3 === 0 ? 'down' : since < 5 ? 'loose' : 'gone'; m.thrown = side; m.since = since; m.down = down; }
  return m;
}
/** The horse of a fallen rider: on its side by him, or running off without him until it fades. `n` is filled in like a figure. */
export function horseOf(m, f, n) {
  clear(n); if (m.horse === 'gone') return null; const [x, z, yaw, speed, stride, gallop, phase] = m.went; Object.assign(n, { x: m.x, z: m.z, yaw: m.yaw, phase: m.phase, a: POSE.ride, b: POSE.ride, c: POSE.ride, rider: 0, state: 'horse' });
  if (m.horse === 'down') { n.roll = m.down.down * 1.5 * -m.thrown; n.neck = 0.5 * m.down.down; n.faded = m.faded; n.x += m.thrown * -0.9 * m.down.down; n.stride = m.stride; n.gallop = m.gallop; return n; }
  // It keeps the pace it had, swings away and is at a gallop a second later.
  const s = m.since, at = (q) => (yaw + f.jx * 200 * smooth(clamp(q / 1.6))) / DEG; let far = 0; n.x = x; n.z = z;
  for (let q = 0; q < s; q += 0.1) { const long = min(0.1, s - q), mid = q + long / 2, d = (speed + (max(2.6, speed) - speed) * clamp(mid / 1.2)) * long, a = at(mid); n.x += sin(a) * d; n.z -= cos(a) * d; far += d; }
  n.yaw = at(s) * DEG; n.phase = phase + far / STRIDE.horse; n.stride = max(stride, clamp(s * 2)); n.gallop = max(gallop, clamp(s)); n.neck = -0.25 * clamp(s * 3); n.shown = 1 - ramp(s, 3.2, 5); return n;
}
function beast(unit, f, i, m, t, clock, wild, go) {
  // The driver steers with his knees and his goad; the beast throws up its trunk as the noise and the arrows come on.
  const P = POSE, c = (t * 0.45 + f.phase) % 1, rage = smooth(clamp(wild * 1.5 - 0.35)) * smooth(clamp(sin(t * 0.7 + f.phase * 3) * 1.4 + 0.75)), sultan = unit.kind === 'sultan';
  m.neck = sultan ? 0 : max(0.72 * go * smooth(clamp(sin(t * 0.8 + f.phase) * 2)) * (i % 2), rage); m.rear = 0; m.rider = sultan ? 4 : 1; m.turn = sin(clock * 0.45 + f.phase) * 0.22 + rage * 0.2 * sin(clock * 2.4 + i); m.tool = TOOL.goad; m.gallop = 0;
  return act(m, P.goad, P.goadHit, c < 0.3 ? smooth(c / 0.3) : 1 - smooth(clamp((c - 0.3) / 0.3)), 0.3 + 0.7 * max(go, wild));
}
function rider(unit, f, i, m, t, clock, wild, go, slow, w) {
  const P = POSE; if (m.gallop > 0.3) m.state = 'galloping'; m.c = P.ride;
  m.neck = 0.1 * sin(clock * 0.8 + f.phase) + (i % 4 === 0 ? 0.45 * slow * ramp(along(w.calm, t), 0.4, 1) : 0) - 0.12 * m.gallop;
  if (unit.kind === 'babur') { m.tool = TOOL.none; m.turn = idleLook(clock, f); return act(m, P.ride, P.point, 1, 0.0 + ramp(t, 13, 14.2) * (1 - ramp(t, 19, 20.5)) + ramp(t, 40.5, 41.6) * (1 - ramp(t, 47, 48))); }
  // In the crush horses throw up their heads, and some rear.
  const press = ramp(wild, 0.5, 0.65) * (1 - ramp(along(w.steady, t), 0.3, 0.7));
  if (press > 0) { const c = (t * 0.23 + f.luck) % 1, k = i % 5 === 2 ? press * ramp(c, 0.52, 0.62) * (1 - ramp(c, 0.74, 0.86)) : 0; m.rear = k * 0.62 * clamp(wild * 1.2); m.neck -= k * 0.3 + press * 0.12 * wild * sin(t * 2 + f.phase); m.stride *= 1 - k; }
  if (isArcher(unit, i)) {
    const span = SHOOTING[unit.id], from = span ? span[0] + f.luck * CYCLE : 1e6, to = span ? span[1] - f.luck * 2 : 1e6, s = shot(unit, f, t), look = m.turn;
    if (s) { const on = ramp(t, from, from + 0.5) * (1 - ramp(t, to - 0.6, to)); shooting(m, s.c, wayOf(unit, f, w, s.n)); m.w = on; m.turn = look * (1 - on) + m.turn * on; return m; }
    m.tool = TOOL.bow; return act(m, P.rest, P.spur, m.gallop, (t < from ? 1 - ramp(t, from - 0.5, from) : ramp(t, to, to + 0.6)) * (0.55 + 0.45 * max(slow, m.gallop)));
  }
  const lance = i % 4 !== 3, c = (t * 0.62 + f.phase) % 1, k = c < 0.5 ? smooth(c * 2) : 1 - smooth((c - 0.5) * 2); m.tool = lance ? TOOL.lance : TOOL.sabre;
  // Under the arrows every man holds his shield over his head for three seconds of nine. `over` rises and falls round that time.
  const beat = t / 3.1 + f.luck * 7, turn = (floor(beat) + i) % 3, q = beat - floor(beat), over = turn === 0 ? 1 : turn === 1 ? 1 - ramp(q, 0, 0.12) : ramp(q, 0.88, 1);
  if (turn === 0 && wild > 0.45) return act(m, P.shelter, P.shelter, 0, ramp(wild, 0.45, 0.55) * ramp(q, 0, 0.12) * (1 - ramp(q, 0.88, 1)));
  if (wild > 0.2) return act(m, lance ? P.level : P.sabreUp, lance ? P.thrust : P.sabreCut, k, ramp(wild, 0.2, 0.5) * (1 - over * ramp(wild, 0.35, 0.45)));
  return act(m, lance ? P.ride : P.rest, P.spur, lance ? 0 : m.gallop, max(slow * 0.6, m.gallop) * (1 - ramp(wild, 0.08, 0.2)));
}
const idleLook = (clock, f) => 0.35 * sin(clock * 0.35 + f.phase);
// Nobody begins anything new in the last half second of the shooting.
const doingAt = (t, i) => { const [began] = spell(t, i); return matchlock(t < VOLLEY.to && began > VOLLEY.to - 0.5 ? began - 0.01 : t, i); };
function gunman(f, i, m, t, slow) {
  const P = POSE, g = doingAt(t, i), [began, done] = spell(t, i), before = doingAt(began - 0.01, i).does; m.tool = TOOL.matchlock; m.turn = 0; m.does = g.does; m.fired = g.turn;
  m.c = P[before]; const w = before === g.does || t < 1 ? 1 : ramp(t, began, began + 0.45);
  if (g.does === 'aim') { const kick = g.turn >= 0 && g.turn < 0.9 ? (1 - smooth(clamp((g.turn - 0.06) / 0.8))) * (1 - ramp(t, VOLLEY.to - 0.3, VOLLEY.to)) : 0; return act(m, P.aim, P.kick, kick, w); }
  if (g.does === 'blow') return act(m, P.blow, P.blow, 0, w);
  const c = (t * 1.1 + f.phase) % 1; return act(m, P.load, P.ram, (g.turn < 0 ? slow : c < 0.5 ? smooth(c * 2) : 1 - smooth(c * 2 - 1)) * ramp(t, began, began + 0.4) * (1 - ramp(t, done - 0.4, done)), w);
}
