// What each of Adwa's figures is doing at a moment, as plain functions of the battle's clock: no drawing here, so the tests can
// ask. Nothing here adds to the history: it all comes from a unit's speed over the ground, its `wild` and the moment each figure
// falls. joints.js turns the answer into the angles of his arms and legs.
import { poseAt, place, smooth } from '../engine/timeline.js';
import { STEP, LAGS, lagOf, clamp, ramp, read } from '../engine/pace.js';

// Seconds a hit man takes to go down, and the angle he ends at: lying along the ground.
export const FALL = 1.15;
const DOWN = 1.5;

// Ground covered by one full stride (two steps), in field units: short when he ambles, long when he runs or rides.
const mix = (a, b, k) => a + (b - a) * k;
export const strideOf = (kind, speed, wild) => (kind === 'horse' ? mix(2.6, 6.4, clamp(speed / 3)) : kind === 'court' || kind === 'staff' || kind === 'water' ? 1.7 : mix(1.5, 2.5, clamp(speed / 1.6)) + clamp((wild - 0.4) / 0.3) * clamp(speed / 2.4) * 0.9);

// For every unit, by tenths of a second: how fast it goes and which way, how far it has come, and how many strides that took.
export const tables = (army, duration) => army.map((u) => {
  const n = Math.ceil(duration / STEP) + 1, speed = new Float32Array(n), beat = new Float32Array(n), path = new Float32Array(n), hx = new Float32Array(n), hz = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i * STEP, a = poseAt(u.keys, Math.max(0, t - 0.35)), b = poseAt(u.keys, t + 0.35);
    hx[i] = b.x - a.x; hz[i] = b.z - a.z; speed[i] = Math.hypot(hx[i], hz[i]) / (Math.min(t, 0.35) + 0.35);
    if (i) { const v = (speed[i] + speed[i - 1]) / 2; path[i] = path[i - 1] + v * STEP; beat[i] = beat[i - 1] + (v * STEP) / strideOf(u.kind, v, a.wild); }
  }
  return { speed, beat, path, hx, hz };
});

// What the whole unit is doing at t: where it is, which way it heads, how fast, and how many strides it has come.
export function unitMove(unit, table, t, out = { pose: {} }) {
  const pose = poseAt(unit.keys, t, out.pose), speed = read(table.speed, t);
  out.t = t; out.hx = read(table.hx, t); out.hz = read(table.hz, t); out.speed = speed; out.go = smooth(clamp((speed - 0.08) / 0.7));
  out.beat = read(table.beat, t); out.path = read(table.path, t); out.stride = strideOf(unit.kind, speed, pose.wild);
  return out;
}
// Men answer an order one after another, not all at once, so a unit is asked for four moments a fifth of a second apart.
// `out`, when given, is an earlier answer to be written over.
export function unitMoves(unit, table, t, out = Array.from({ length: LAGS }, () => ({ pose: {} }))) {
  for (let k = 0; k < LAGS; k++) unitMove(unit, table, Math.max(0, t - k * 0.2), out[k]);
  return out;
}

const spot = [0, 0];
// His own place in the unit, looser the wilder the fight.
function stand(unit, f, pose, at) {
  place(pose, f.u, f.v, at);
  const loose = unit.side === 'ethiopia' ? 0.9 + pose.wild * 1.6 : 0.3 + pose.wild * 1.8;
  at[0] += f.jx * loose; at[1] += f.jz * loose;
  return at;
}
// Loading, aiming and firing, or drawing back and thrusting: each man at his own pace. When his shot goes off, as a share of the round.
export const SHOT = 0.36;
export const roundOf = (f) => 2.6 + f.luck * 1.3;

/**
 * One figure at t. `out` is filled with where he is, which of the unit's four moments is his (`move`), and how much he is doing of
 * each thing, 0 to 1: going, going in hot blood, fighting on the spot. Then his place in the round of loading and firing, the
 * flash of his shot, and if he is hit the seconds since and how far down he is.
 */
export function figureMove(unit, f, moves, t, out = {}) {
  const lag = lagOf(f), since = t - f.falls, fallen = since >= 0, move = moves[lag];
  // The dead stay where they fell.
  const where = fallen ? (f.lies ||= stand(unit, f, poseAt(unit.keys, Math.max(0, f.falls - lag * 0.2)), [0, 0])) : stand(unit, f, move.pose, spot);
  const armed = !['court', 'staff', 'water', 'captive'].includes(unit.kind), wild = move.pose.wild;
  out.x = where[0]; out.z = where[1]; out.move = move; out.since = fallen ? since : -1; out.lag = lag;
  out.go = move.go; out.hot = smooth(clamp((wild - 0.4) / 0.25)); out.fight = armed ? smooth(clamp((wild - 0.18) / 0.14)) * (1 - move.go) : 0;
  const round = roundOf(f), run = t / round + f.phase / (Math.PI * 2);
  out.round = run - Math.floor(run); out.seconds = round;
  const after = (out.round - SHOT) * round;
  out.flash = !fallen && out.fight > 0.7 && after >= 0 && after < 0.13 ? 1 - after / 0.13 : 0;
  out.puff = !fallen && out.fight > 0.7 && after >= 0 && after < 1.1 ? after / 1.1 : -1;
  out.down = fallen ? ramp(since, 0.1, FALL) : 0; out.lean = out.down * DOWN;
  out.state = fallen ? (since < FALL ? 'falling' : 'dead') : move.go > 0.3 ? (out.hot > 0.5 ? (unit.side === 'ethiopia' ? 'charging' : 'running') : 'walking') : out.fight > 0.5 ? 'shooting' : 'standing';
  return out;
}
