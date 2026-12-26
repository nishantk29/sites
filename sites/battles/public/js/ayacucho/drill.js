// How Ayacucho's figures move, as plain functions of time, so that the picture depends only on the battle's clock and
// tests can check it with no browser. Angles are radians; a weapon pitch of 0 is the musket on the shoulder,
// -PI/2 is it levelled forwards.
import { place, poseAt, smooth } from '../engine/timeline.js';
import { VOLLEYS } from './battle.js';
import { FARM, sideOf, roundFarm } from './country.js';
import { height } from './ground.js';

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

const clamp = (x) => Math.min(1, Math.max(0, x)), RAD = Math.PI / 180, STRIDE = Math.PI * 2;
/** Whether a unit stands where a volley is being fired, for muskets or for guns. */
export const volleyAt = (pose, t, guns) => VOLLEYS.some((v) => !v.gun === !guns && t >= v.t0 && t <= v.t1 && Math.abs(pose.x - v.x) < 12 && Math.abs(pose.z - v.z) < v.len / 2 + 7);

// What a whole unit is doing, worked out once for the battle: how hard its legs work, how much it runs away, charges and fires
// (each from 0 to 1), and the way it faces. A formation faces its front, and one that runs faces the way it runs. Each answer is
// spread over a second or so, because a line that changed its mind in one frame would change its pose in one frame.
const DOES = 5, SPREAD = 0.55, TURNING = 0.7;
export function manners(unit, duration) {
  const n = Math.ceil(duration / STEP) + 1, raw = Array.from({ length: DOES }, () => new Float32Array(n)), out = new Float32Array(n * DOES);
  let way = null;
  for (let i = 0; i < n; i++) {
    const t = i * STEP, p = poseAt(unit.keys, t), a = poseAt(unit.keys, Math.max(0, t - 0.25)), b = poseAt(unit.keys, Math.min(duration, t + 0.25));
    const vx = (b.x - a.x) * 2, vz = (b.z - a.z) * 2, speed = Math.hypot(vx, vz), flees = speed > 0.5 && p.wild >= 0.5, r = p.a * RAD;
    raw[0][i] = gait(speed); raw[1][i] = flees ? 1 : 0; raw[2][i] = speed > 1.1 && !flees ? 1 : 0;
    raw[3][i] = unit.kind === 'foot' && speed < 0.7 && p.wild < 0.85 && volleyAt(p, t, false) ? 1 : 0;
    const run = smooth(clamp((speed - 0.6) / 0.5)), fx = Math.sin(r) + (run && (vx / speed - Math.sin(r)) * run), fz = -Math.cos(r) + (run && (vz / speed + Math.cos(r)) * run);
    const next = Math.atan2(-fx, -fz); way = way === null ? next : way + Math.atan2(Math.sin(next - way), Math.cos(next - way)); raw[4][i] = way;
  }
  // Two passes of a running mean: it starts and ends gently.
  raw.forEach((line, k) => {
    let from = line; const half = Math.round((k === 4 ? TURNING : SPREAD) / STEP);
    for (let pass = 0; pass < 2; pass++) { const to = new Float32Array(n); for (let i = 0; i < n; i++) { let sum = 0; for (let j = -half; j <= half; j++) sum += from[Math.min(n - 1, Math.max(0, i + j))]; to[i] = sum / (half * 2 + 1); } from = to; }
    for (let i = 0; i < n; i++) out[i * DOES + k] = from[i];
  });
  return out;
}

// Ragged lines: nobody sets off or stops at the same instant. A man follows his unit's middle by one of four delays, and takes up
// what it does a little after that.
const LAG = 0.083, slotOf = (f) => Math.min(3, Math.floor((f.luck % 0.37) * 10.8)), BY = 0.45;
const CARRY = 0.3; // seconds of his march that a man who is hit still covers
const SIZE = { foot: 0.96, general: 1.3, gun: 1.4 };
/** Makes a unit ready: its path, its manners, and what it keeps from one man to the next within a frame. */
export function ready(unit, duration) {
  unit.path = pathTable(unit.keys, duration); unit.does = manners(unit, duration);
  unit.mounted = unit.kind === 'lancer' || unit.kind === 'horse' || unit.kind === 'general'; unit.on = unit.kind === 'foot'; unit.tall = SIZE[unit.kind] ?? 1.05;
  unit.frame = { t: NaN, pose: [null, null, null, null], walk: [0, 0, 0, 0] };
}
const does = new Float64Array(DOES);
const doing = (unit, t) => { const d = unit.does, last = d.length / DOES - 1, x = Math.min(last, Math.max(0, t / STEP)), i = Math.floor(x), u = x - i, a = i * DOES, b = Math.min(last, i + 1) * DOES; for (let k = 0; k < DOES; k++) does[k] = d[a + k] + (d[b + k] - d[a + k]) * u; return does; };

const at = [0, 0];
/** Where a man is on the field: x, z and the ground under him. `m` is written over; stance() reads it. */
export function spot(unit, f, t, clock, m) {
  const slot = slotOf(f), lag = slot * LAG, down = t >= f.falls, since = down ? t - f.falls : 0; let p, wx = 0, wz = 0;
  if (down) {
    if (!f.fell) { const then = Math.max(0, f.falls - lag), a = poseAt(unit.keys, Math.max(0, then - 0.1)); f.fell = { ...poseAt(unit.keys, then) }; f.goes = [(f.fell.x - a.x) * 10, (f.fell.z - a.z) * 10]; }
    p = f.fell; const on = CARRY * (1 - Math.exp(-since / CARRY)); wx = f.goes[0] * on; wz = f.goes[1] * on;
  } else {
    const now = unit.frame; if (now.t !== t) { now.t = t; now.pose.fill(null); }
    if (!now.pose[slot]) { now.pose[slot] = poseAt(unit.keys, Math.max(0, t - lag)); now.walk[slot] = pathAt(unit.path, Math.max(0, t - lag)); }
    p = now.pose[slot];
  }
  place(p, f.u, f.v, at);
  const spread = unit.kind === 'gun' ? 0 : 0.16 + p.wild * 1.9; let x = at[0] + f.jx * spread + wx, z = at[1] + f.jz * spread + wz;
  if (Math.abs(x - FARM[0]) < 12 && Math.abs(z - FARM[1]) < 9) { roundFarm(x, z, f.end ?? (f.end = sideOf(unit, f)), at); x = at[0]; z = at[1]; }
  const restless = p.wild * 0.12 * (down ? 1 - smooth(clamp(since / 0.8)) : 1);
  if (restless) { x += Math.sin(clock * 2.3 + f.phase) * restless; z += Math.cos(clock * 2 + f.phase * 2) * restless; }
  m.x = x; m.z = z; m.pose = p; m.down = down; m.since = since; m.slot = slot;
  m.ground = since > 3 ? f.lies ?? (f.lies = height(x, z)) : height(x, z);
  return m;
}

const lift = Math.PI / 2;
/** What a man is doing: his turn, tilt and the moves of his limbs, for someone spot() has already placed. A man who is hit starts to fall from the stance he had. */
export function stance(unit, f, t, clock, m) {
  if (m.down) return falling(unit, f, clock, m);
  const later = Math.max(0, t - BY * f.luck), role = f.role || 'line', wild = m.pose.wild, now = doing(unit, later), amp = now[0], flee = now[1], fire = Math.min(1 - flee, now[3]), charge = Math.min(1 - flee - fire, now[2]), rest = Math.max(0, 1 - flee - fire - charge);
  m.spin = now[4] + f.jx * wild * 1.5 + (f.luck - 0.5) * 0.12; m.axis = m.spin + Math.PI; m.paint = 1; m.size = unit.tall * (0.95 + 0.1 * f.luck);
  // Ranks step off one after another, like thread laid row on row; the order comes apart as a line breaks.
  const ranks = unit.on ? f.v * 4.4 * (1 - Math.min(1, wild * 2.5)) * (1 - flee) : 0, st = STRIDE * (unit.frame.walk[m.slot] / (unit.mounted ? CYCLE.horse : CYCLE.foot)) + f.phase * (0.3 + 0.7 * flee) + ranks;
  m.step = st; m.leg = m.swing = m.arm = m.flash = m.bend = m.right = 0; m.weapon = 0; m.shot = -1; m.y = 0; m.tilt = 0.05 * amp;
  if (unit.on) {
    const still = 1 - fire;
    m.leg = (0.62 * flee + 0.55 * charge + 0.42 * rest) * amp * still; m.swing = (0.4 + 0.6 * flee) * amp * still; m.y = Math.abs(Math.cos(st)) * 0.05 * amp * m.size * still;
    if (role === 'ensign') m.right = 0.9;
    else if (role === 'drummer') { const beat = Math.sin(clock * 15 + f.phase) * 0.3 * smooth(Math.max(fire, clamp((amp - 0.15) * 5), clamp(wild * 8))); m.arm = 0.5 + beat; m.right = 0.5 - beat; m.weapon = beat * 1.2; }
    else if (role === 'officer') { m.weapon = -1.3 * charge + (-0.2 + 0.2 * Math.sin(clock * 3 + f.phase)) * fire + 0.4 * flee + 0.35 * rest; m.right = charge; }
    else {
      const c = (t + f.luck * FIRE.cycle) % FIRE.cycle, d = fire > 0 ? drill(c) : null, idle = clamp(1 - amp * 6);
      // The musket trails behind a man who runs, and his arms pump.
      m.weapon = 0.9 * flee - 1.45 * charge + (d ? d.wp * fire : 0) + (0.06 * Math.sin(f.phase) + 0.04 * Math.sin(st * 2) * amp) * rest;
      m.right = Math.sin(st + Math.PI) * 0.9 * flee; m.arm = 0.15 * flee + 1.2 * charge + (d ? Math.max(0, -d.wp / lift) * 1.35 * fire : 0);
      m.tilt = 0.28 * flee + 0.2 * charge - (d ? d.recoil * 0.1 * fire : 0) + (0.05 * amp + Math.sin(clock * 0.9 + f.phase) * 0.012 * idle) * rest;
      if (d && fire > 0.7) { m.flash = d.flash * (0.9 + 0.3 * f.luck); m.shot = c - FIRE.shot; }
    }
  } else if (unit.mounted) {
    m.leg = 0.75 * amp; m.y = Math.abs(Math.sin(st)) * 0.07 * amp; m.tilt = 0.04 * amp * Math.sin(st * 2) + 0.05 * amp + 0.06 * flee;
    m.weapon = unit.kind === 'lancer' ? -1.3 * charge + 0.2 * flee : unit.kind === 'horse' ? -0.7 * charge + 0.6 * flee + 0.3 * (rest + fire) : 0.2 - 0.7 * smooth(clamp((amp - 0.05) * 3));
  }
  return m;
}

const LIMBS = ['step', 'leg', 'swing', 'weapon', 'arm', 'right', 'tilt', 'y', 'spin', 'size'], hold = {};
function falling(unit, f, clock, m) {
  if (!f.was) {
    // Ask what he was doing the instant before, with the unit's own place in that instant.
    const { t, pose, walk } = unit.frame, then = f.falls - 1e-4; unit.frame = { t: NaN, pose: [null, null, null, null], walk: [0, 0, 0, 0] };
    stance(unit, f, then, clock, spot(unit, f, then, clock, hold)); f.was = Object.fromEntries(LIMBS.map((k) => [k, hold[k]])); unit.frame = { t, pose, walk };
  }
  const was = f.was, h = fall(m.since), keep = 1 - smooth(clamp(m.since / 0.55)), foot = !unit.mounted;
  m.step = was.step; m.leg = was.leg * keep; m.swing = was.swing * keep; m.flash = 0; m.shot = -1; m.size = was.size; m.spin = was.spin + f.jx * 1.2 * h.drop;
  m.paint = 1 - 0.4 * smooth(Math.min(1, m.since / 1.6)); // a little worn: a fallen man is still a man in a coat
  m.tilt = was.tilt * keep + (foot && f.luck > 0.35 ? -h.tilt : h.tilt); m.axis = foot ? m.spin + Math.PI : m.spin + Math.PI + lift * smooth(clamp(m.since / 0.2));
  m.bend = unit.on || unit.mounted ? h.bend * (1 - 0.8 * h.drop) + h.drop * 0.3 * f.luck : 0;
  m.arm = was.arm * keep + h.arms * 2.4 + h.drop * f.luck * 1.1; m.right = was.right * keep + h.arms * 2.6 + h.drop * (1 - f.luck) * 0.9; m.weapon = was.weapon * keep + h.drop * 1.7; m.y = was.y * keep - h.drop * 0.05;
  return m;
}
/** The unit's own numbers for the dust it raises: how fast its middle goes, and which way. */
export function going(unit, t, out) { const p = poseAt(unit.keys, t), b = poseAt(unit.keys, Math.max(0, t - 0.5)); out.pose = p; out.vx = p.x - b.x; out.vz = p.z - b.z; out.speed = Math.hypot(out.vx, out.vz) * 2; out.legs = gait(out.speed); out.turn = doing(unit, t)[4]; return out; }
