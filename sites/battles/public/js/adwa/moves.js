// How Adwa's figures move, as plain functions of the battle's clock: no drawing here, so the tests can ask what a man
// is doing at any second. A figure is a flat cut-out with three painted poses, so "moving" means which pose he wears,
// how far he leans and how high he is in his step. Nothing here adds to the history: it all comes from a unit's
// speed over the ground, its `wild`, and the moment each figure falls.
import { poseAt, place, smooth } from '../engine/timeline.js';
import { pathTable, pathAt, gait } from '../ayacucho/drill.js';

// Ground covered by one full stride (two steps), in field units.
export const STRIDE = { foot: 2.4, horse: 4.2 };
// Seconds a hit man takes to go down, and the angle he ends at: lying along the ground.
export const FALL = 1.2;
const DOWN = 1.48;
export const STAND = 0, STEP = 1, ACT = 2;

export const tables = (army, duration) => army.map((u) => pathTable(u.keys, duration));

// What the whole unit is doing at t: where it is, which way it heads, how fast, and how far it has come.
export function unitMove(unit, table, t) {
  const end = unit.keys.at(-1).t, a = Math.max(0, t - 0.5), b = Math.min(end, t + 0.5);
  const from = poseAt(unit.keys, a), to = poseAt(unit.keys, b);
  const speed = b > a ? (pathAt(table, b) - pathAt(table, a)) / (b - a) : 0;
  return { pose: poseAt(unit.keys, t), hx: to.x - from.x, hz: to.z - from.z, speed, go: gait(speed), path: pathAt(table, t) };
}

const spot = [0, 0];
// His own place in the unit, looser the wilder the fight.
function stand(unit, f, pose, at) {
  place(pose, f.u, f.v, at);
  const loose = unit.side === 'ethiopia' ? 0.9 + pose.wild * 1.6 : 0.3 + pose.wild * 1.8;
  at[0] += f.jx * loose; at[1] += f.jz * loose;
  return at;
}
// One figure at t. `out` is filled with where he is, his pose (STAND, STEP or ACT), his lean forwards (radians,
// before the painter turns it left or right), how far he is lifted in his step, and how he is: dead, falling,
// shooting, charging, running, walking or standing. `flash` is 0..1 while his shot goes off.
export function figureMove(unit, f, move, t, out = {}) {
  const fallen = t >= f.falls;
  const pose = move.pose, where = fallen ? (f.lies ||= stand(unit, f, poseAt(unit.keys, f.falls), [0, 0])) : stand(unit, f, pose, spot);
  out.x = where[0]; out.z = where[1];
  out.frame = STAND; out.lean = 0; out.lift = 0; out.flash = 0; out.down = 0;
  if (fallen) {
    // The dead stay where they fell.
    out.down = smooth(Math.min(1, (t - f.falls) / FALL));
    out.lean = out.down * DOWN;
    out.state = out.down < 1 ? 'falling' : 'dead';
    return out;
  }
  const beat = move.path / (unit.kind === 'horse' ? STRIDE.horse : STRIDE.foot) + f.phase / (Math.PI * 2);
  const step = Math.floor(beat * 2) % 2, swing = Math.abs(Math.sin(beat * Math.PI * 2));
  if (move.go > 0.2 && unit.kind !== 'gun') {
    const hot = pose.wild > 0.55;
    out.lift = swing * (unit.kind === 'horse' ? 0.5 : 0.2) * move.go;
    if (hot && unit.side === 'ethiopia') { out.state = 'charging'; out.frame = step ? ACT : STEP; out.lean = 0.2 * move.go; }
    else if (hot) { out.state = 'running'; out.frame = step ? STEP : STAND; out.lean = 0.24 * move.go; }
    else { out.state = 'walking'; out.frame = step ? STEP : STAND; out.lean = 0.05 * move.go; }
    return out;
  }
  if (pose.wild > 0.25 && unit.kind !== 'court' && unit.kind !== 'staff') {
    // Standing and fighting: each man lifts his weapon, uses it and lowers it on his own beat.
    const c = (t * 0.42 + f.phase / (Math.PI * 2)) % 1;
    out.state = 'shooting';
    if (c < 0.42) { out.frame = ACT; out.flash = c > 0.2 && c < 0.27 ? 1 - (c - 0.2) / 0.07 : 0; out.lean = c > 0.2 && c < 0.34 ? -0.07 : 0.03; }
    return out;
  }
  out.state = 'standing';
  return out;
}
