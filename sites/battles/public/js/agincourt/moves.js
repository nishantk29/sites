// How Agincourt's figures move, as plain functions of the battle's clock, so the slider can run them backwards and tests can
// check them with no browser. Nothing here is a new claim: it reads the units' own speed, `alive`, `wild` and `falls`, and
// the stretches in which the sources have the archers planting stakes and shooting.
import { poseAt, place, smooth } from '../engine/timeline.js';
import { TOOL } from './figures.js';

export const MAN = 0.036; // field units per body unit: a man of about 100 stands a little over 3.5 units tall
const STEP = 0.1, TAU = Math.PI * 2;
// Ground covered by one full stride. A foot on the ground goes back exactly as fast as the body goes on, so nobody slides.
export const STRIDE = { foot: 68 * MAN, horse: 150 * MAN };
export const VOLLEY = { from: 25.4, to: 61, cycle: 2.6, loose: 1.95 };
export const STAKES = { from: 22.8, to: 25.6 };

const clamp = (v) => Math.min(1, Math.max(0, v));
const ramp = (t, a, b) => smooth(clamp((t - a) / (b - a)));

// --- the drawn poses ------------------------------------------------------------------------------------------------
// Feet, hands and the line of the weapon in body units (hips at 47, shoulders at 77); lean, drop, nod and twist of the body.
const p = (fL, fR, hL, hR, w, lean = 0, drop = 0, nod = 0, twist = 0) => ({ fL, fR, hL, hR, w, lean, drop, nod, twist });
const list = {
  stand: p([9, 0, 3], [-9, 0, -2], [18, 48, 9], [-18, 60, 14], [0, 1, 0.05], 0.02),
  ease: p([12, 0, 5], [-8, 0, -4], [-8, 66, 17], [-15, 56, 15], [0.06, 1, -0.04], 0.1, 2, 0.28, 0.15),
  carry: p([9, 0, 3], [-9, 0, -2], [18, 50, 12], [-13, 76, 13], [0.12, 0.5, -0.86], 0.06, 0, 0.1),
  wade: p([9, 0, 3], [-9, 0, -2], [15, 56, 17], [-17, 62, 17], [0.05, 1, 0.12], 0.3, 4, 0.5),
  level: p([8, 0, 18], [-9, 0, -14], [0, 62, 30], [-9, 56, -3], [0.12, 0.12, 1], 0.12, 5, 0.05, -0.35),
  thrust: p([8, 0, 26], [-9, 0, -16], [-2, 64, 42], [-7, 62, 14], [0.1, 0.22, 1], 0.36, 8, 0, -0.1),
  raise: p([12, 0, 14], [-12, 0, -10], [-6, 100, 6], [-14, 110, -4], [0.1, 0.75, -0.6], -0.08, 2, 0, -0.2),
  chop: p([12, 0, 20], [-12, 0, -10], [2, 56, 32], [-4, 60, 26], [0.1, 0.05, 1], 0.5, 8, 0.15, 0.25),
  nock: p([7, 0, 14], [-9, 0, -10], [12, 58, 26], [2, 60, 16], [0.5, 0.86, 0.1], 0.06, 2, 0.3, -0.5),
  draw: p([7, 0, 16], [-9, 0, -12], [6, 80, 34], [-3, 80, 22], [0.05, 1, 0], 0, 2, 0, -0.75),
  full: p([7, 0, 17], [-9, 0, -13], [6, 92, 38], [-16, 86, -3], [0.05, 0.93, -0.32], -0.1, 3, -0.1, -0.95),
  loosed: p([7, 0, 17], [-9, 0, -13], [6, 90, 40], [-24, 88, -13], [0.05, 0.96, -0.24], -0.06, 3, -0.12, -1.0),
  hammerUp: p([9, 0, 16], [-11, 0, -8], [14, 60, 22], [-15, 112, 0], [0, 0.8, -0.6], -0.04, 2, 0.2, -0.2),
  hammerDown: p([9, 0, 16], [-11, 0, -8], [15, 58, 24], [-4, 74, 34], [0, 0.35, 1], 0.36, 6, 0.3, 0.2),
  kneel: p([8, 0, -18], [-8, 0, -18], [3, 64, 21], [-3, 64, 21], [0, 1, 0], 0.08, 21, 0.4),
  bound: p([8, 0, 3], [-8, 0, 0], [5, 50, 17], [-5, 50, 17], [0, 1, 0], 0.06, 0, 0.35),
  bow: p([9, 0, 3], [-9, 0, -2], [4, 60, 19], [-4, 58, 18], [0, 1, 0.02], 0.12, 0, 0.55),
  stoop: p([12, 0, 12], [-10, 0, -8], [10, 40, 34], [-10, 44, 30], [0, 0.4, 0.9], 0.85, 10, 0.2),
  sit: p([8, 0, 34], [-9, 0, 30], [10, 60, 24], [-6, 72, 24], [0, 1, 0.1], 0.16, 39, 0.15),
  drink: p([9, 0, 3], [-9, 0, -2], [18, 48, 9], [-5, 92, 14], [0, 1, 0], -0.12, 0, -0.25),
  cry: p([10, 0, 8], [-10, 0, -6], [18, 56, 12], [-20, 122, 8], [0.1, 1, 0.3], -0.02, 1, -0.1),
  deadA: p([16, 0, 5], [-8, 2, 2], [34, 74, 2], [-31, 92, -2], [0.5, 0.8, 0], 0, 0, 0, 0.1),
  deadB: p([13, 9, 12], [-13, 0, -2], [17, 54, 15], [-32, 56, 2], [0.7, 0.4, 0], 0.1, 6, 0.25, 0.3),
  deadC: p([8, 0, 0], [-15, 10, 8], [28, 104, 5], [-12, 52, 12], [0.2, 1, 0], -0.05, 3, -0.2, -0.3),
  ride: p([19, 5, 12], [-19, 5, 12], [6, 56, 22], [-17, 58, 14], [0, 1, 0.12], 0.05),
  couch: p([19, 5, 12], [-19, 5, 12], [7, 58, 24], [-17, 55, 8], [0.12, -0.06, 1], 0.28, 0, 0.1),
};
const names = Object.keys(list);
export const POSES = names.map((n) => list[n]);
export const POSE = Object.fromEntries(names.map((n, i) => [n, i]));

// --- how far, how fast, which way --------------------------------------------------------------------------------------
// Sampled every tenth of a second: the ground covered with its sign, the speed, and whether men have turned about to go back.
export function tables(army, duration) {
  const n = Math.ceil(duration / STEP) + 1;
  return army.map((u) => {
    const dist = new Float32Array(n), speed = new Float32Array(n), raw = new Float32Array(n), about = new Float32Array(n);
    let last = poseAt(u.keys, 0);
    for (let i = 1; i < n; i++) {
      const q = poseAt(u.keys, i * STEP), dx = q.x - last.x, dz = q.z - last.z, step = Math.hypot(dx, dz), r = (q.a * Math.PI) / 180;
      const v = step > 50 ? 0 : step / STEP, back = dx * Math.sin(r) - dz * Math.cos(r) < 0;
      // A line that gives ground a little steps back facing the enemy; one that goes further turns round.
      const turned = back && v > (u.side === 'england' ? 0.35 : 0.12);
      raw[i] = turned ? 1 : 0; speed[i] = v; dist[i] = dist[i - 1] + v * STEP * (back && !turned ? -1 : 1); last = q;
    }
    for (let i = 0; i < n; i++) { let sum = 0; for (let k = -5; k <= 5; k++) sum += raw[Math.min(n - 1, Math.max(0, i + k))]; about[i] = sum / 11; }
    return { dist, speed, about };
  });
}
export const read = (table, t) => { const x = Math.min(table.length - 1, Math.max(0, t / STEP)), i = Math.floor(x); return table[i] + (table[Math.min(table.length - 1, i + 1)] - table[i]) * (x - i); };
// How hard the legs work: not at all when the unit stands, a full step from a slow walk up.
export const gait = (speed) => smooth(clamp((speed - 0.06) / 0.7));

// Men answer an order one after another, not all at once: four beats, a fifth of a second apart.
export const LAGS = 4;
export const lagOf = (f) => Math.min(LAGS - 1, Math.floor(((f.luck * 7919) % 1) * LAGS));
export const posesAt = (unit, t) => Array.from({ length: LAGS }, (_, k) => poseAt(unit.keys, Math.max(0, t - k * 0.2)));

const spot = [0, 0];
export function standing(pose, f, kind, out = spot) {
  if (kind === 'knight') place({ ...pose, w: pose.w * 1.3 }, f.u, f.v * 1.75, out); // horsemen need room, and the room is behind them
  else place(pose, f.u, f.v, out);
  out[0] += f.jx * (0.9 + pose.wild * 3.2); out[1] += f.jz * (0.9 + pose.wild * 3.2);
  return out;
}

// --- the archers' beat --------------------------------------------------------------------------------------------------
// Each wing shoots together: nock, lift and draw to the ear, hold, loose. A man is a little early or late, and no more.
const WING = { archersWest: 0, archersEast: 0.35, wedgeWest: 0.7, wedgeEast: 0.85 };
export const beatOf = (unit, f) => (WING[unit.id] || 0) + (f.phase / TAU - 0.5) * 0.26;
export function volley(unit, f, t) {
  const since = t - VOLLEY.from - beatOf(unit, f);
  if (since < 0 || t > VOLLEY.to) return null;
  return { c: since % VOLLEY.cycle, n: Math.floor(since / VOLLEY.cycle) };
}
export const looseTime = (unit, f, n) => VOLLEY.from + beatOf(unit, f) + n * VOLLEY.cycle + VOLLEY.loose;
function shooting(m, c) {
  const P = POSE;
  m.tool = c < VOLLEY.loose ? TOOL.drawn : TOOL.bow;
  if (c < 0.75) return act(m, P.nock, P.nock, 0);
  if (c < 1.1) return act(m, P.nock, P.draw, smooth((c - 0.75) / 0.35));
  if (c < 1.65) return act(m, P.draw, P.full, smooth((c - 1.1) / 0.55));
  if (c < VOLLEY.loose) return act(m, P.full, P.full, 0);
  if (c < 2.05) return act(m, P.full, P.loosed, (c - VOLLEY.loose) / 0.1);
  return act(m, P.loosed, P.nock, ramp(c, 2.15, VOLLEY.cycle));
}
const act = (m, a, b, k, w = 1) => { m.a = a; m.b = b; m.k = k; m.w = w; return m; };

// A man who falls: `since` seconds after he is hit. Thrown back or down, he lies where he fell and does not stir again.
export function falling(since, way) {
  const down = smooth(clamp((since - 0.12) / 1.15));
  return { down, tilt: way * (down * 1.5 + (since < 0.3 ? Math.sin(clamp(since / 0.3) * Math.PI) * 0.12 : 0)), faded: smooth(clamp((since - 1.6) / 3.2)) };
}

// A figure's state is one object used again for every man, so nothing is made anew 750 times a frame.
export function clear(m) {
  m.a = m.b = m.k = m.c = m.w = m.x = m.z = m.yaw = m.tilt = m.roll = m.rear = m.sunk = m.phase = m.stride = m.tool = 0;
  m.mud = m.faded = m.turn = m.gallop = m.neck = m.drop = m.stuck = m.small = 0; m.shown = m.rider = 1; m.state = '';
  return m;
}
export const fresh = () => clear({});

// Where each man of a unit is and what he does at time t. `clock` runs even while the battle is paused, for small idle movements.
export function figureMove(unit, f, tb, poses, t, clock, m = fresh()) {
  clear(m);
  const P = POSE, lag = lagOf(f), tt = t - lag * 0.2, pick = Math.floor(f.luck * 997), pose = poses[lag], horsed = unit.kind === 'knight' || unit.kind === 'rider';
  const speed = read(tb.speed, tt), go = gait(speed), about = read(tb.about, tt), idle = Math.sin(clock * (0.5 + f.luck * 0.4) + f.phase), slow = smooth(clamp(idle * 1.5 + 0.5));
  if (t >= f.falls) {
    // The dead keep the place and the way they faced when they were hit.
    if (!f.spot) { const q = poseAt(unit.keys, f.falls); f.spot = [...standing(q, f, unit.kind, [0, 0]), q.a]; }
    const since = t - f.falls, prisoner = unit.kind === 'prisoner', way = prisoner || pick % 3 === 0 ? 1 : -1, fall = falling(since * (prisoner ? 0.55 : 1), way);
    const across = ((pick % 2 ? 90 : -90) + f.jx * 95) * (way > 0 ? 1 : 1); // most lie across the reader's view, as painters lay them
    m.state = 'dead'; [m.x, m.z] = f.spot; m.yaw = f.spot[2] + (across - (f.spot[2] % 180)) * fall.down;
    m.tilt = fall.tilt; m.faded = fall.faded; m.sunk = 0.25 * fall.down; m.mud = 0.1 + 0.16 * f.luck;
    m.a = m.b = [P.deadA, P.deadB, P.deadC][pick % 3]; m.c = prisoner ? P.kneel : P.stand; m.w = fall.down; m.tool = TOOL.none; m.turn = (f.jz) * 1.1;
    if (horsed) { m.rider = 0; m.tilt = 0; m.roll = fall.down * 1.5 * (pick % 2 ? 1 : -1); m.sunk = 0; m.neck = 0.7 * fall.down; m.mud = 0.35; m.a = m.b = m.c = P.ride; }
    return m;
  }
  [m.x, m.z] = standing(pose, f, unit.kind);
  m.yaw = pose.a + f.jx * (16 + pose.wild * 50) + about * 180 * (pick % 2 ? 1 : -1);
  m.stride = go; m.phase = read(tb.dist, tt) / (horsed ? STRIDE.horse : STRIDE.foot) + f.phase / TAU; m.turn = idle * 0.35 * (1 - go);
  m.state = go > 0.02 ? 'walking' : 'standing'; m.c = P.stand;
  const wet = unit.side === 'france' ? ramp(t, 40, 57) : ramp(t, 12, 30) * 0.4; m.mud = wet * (0.45 + 0.35 * f.luck);
  if (horsed) return ride(unit, f, m, t, tt, clock, speed, go, pose, pick);
  if (unit.kind === 'archer') return archer(unit, f, m, t, tt, clock, go, slow, pose);
  if (unit.kind === 'prisoner') { m.c = P.bound; act(m, P.kneel, P.kneel, 0, ramp(t, 91 + f.luck * 2, 93 + f.luck * 2)); m.stride *= 1 - m.w; m.turn *= 0.4; m.mud = 0.4; return m; }
  if (unit.kind === 'crossbow') { m.tool = f.luck * 997 % 2 < 1 ? TOOL.crossbow : TOOL.bow; act(m, P.ease, P.drink, 0, m.tool === TOOL.bow ? 0 : slow * 0.6 * (1 - go)); return m; }
  m.tool = unit.kind === 'englishArms' && pick % 3 === 0 ? TOOL.axe : unit.kind === 'servant' && pick % 3 ? TOOL.none : TOOL.spear;
  const fight = ramp(t, 56.5, 58) * (1 - ramp(t, 88 + f.luck * 3, 90 + f.luck * 3)) * (unit.kind.endsWith('Arms') ? 1 : 0);
  if (unit.kind === 'frenchArms') {
    // Out of the furrows and into the mud: bent double, visors shut, each step pulled out of the ground. Going back, without lances.
    const wade = go * (about > 0.5 ? 1 : ramp(t, 38, 39.5));
    m.sunk = wet * 0.9 * (go > 0 ? 1 : 0.6); if (t > 86) m.tool = pick % 4 ? TOOL.none : TOOL.sword;
    if (unit.id.startsWith('van') && f.jz > 0.12 && t > 30.5 + f.luck * 9) m.stuck = 1;
    if (wade > 0.02) return act(m, P.wade, P.wade, 0, wade);
    if (t < 38) { const rest = pick % 5; return rest === 0 ? act(m, P.sit, P.sit, 0, 1 - ramp(t, 33 + f.luck * 3, 35 + f.luck * 3)) : act(m, P.ease, P.drink, rest === 1 ? slow : 0, rest < 4 ? 0.35 + 0.65 * slow : slow * 0.3); }
  }
  if (fight > 0.02 && t < 92) { const c = (t * 0.75 + f.phase) % 1, up = c < 0.55 ? smooth(c / 0.55) : 1 - smooth((c - 0.55) / 0.45), chop = pick % 2; return act(m, chop ? P.raise : P.level, chop ? P.chop : P.thrust, chop ? 1 - up : up, fight); }
  if (unit.side === 'england' && t > 86) {
    // After the fight some bend over the fallen, and the rest stand with bowed heads.
    const kind = pick % 3; if (kind === 0 && go < 0.3) { m.tool = TOOL.none; return act(m, P.stoop, P.bow, slow, ramp(t, 90, 92) * (1 - go)); }
    return act(m, P.bow, P.bow, 0, (1 - go) * ramp(t, 90, 93));
  }
  return act(m, P.ease, P.drink, unit.kind === 'servant' && pick % 4 === 0 ? slow : 0, (1 - go) * (0.25 + 0.75 * slow));
}

function archer(unit, f, m, t, tt, clock, go, slow, pose) {
  const P = POSE, shot = volley(unit, f, t), front = f.v < 0.42;
  if (t > 62) {
    m.tool = f.luck < 0.5 ? TOOL.sword : TOOL.mallet;
    if (pose.wild > 0.3 && t < 92) { const c = (t * 0.8 + f.phase) % 1, up = c < 0.6 ? smooth(c / 0.6) : 1 - smooth((c - 0.6) / 0.4); return act(m, P.chop, P.raise, up, ramp(t, 62, 63) * (1 - ramp(t, 88 + f.luck * 3, 90 + f.luck * 3))); }
    if (t > 99.5) m.tool = TOOL.bow;
    return act(m, f.luck < 0.3 ? P.ease : P.bow, P.bow, 0, (1 - go) * 0.9);
  }
  if (shot) { m.state = 'shooting'; shooting(m, shot.c); m.w = ramp(shot.n * VOLLEY.cycle + shot.c, 0, 0.5); m.c = front ? P.carry : P.nock; m.turn = 0; m.yaw = pose.a + f.jx * 8; return m; }
  m.c = P.carry; m.tool = TOOL.stake;
  const at = STAKES.from + lagOf(f) * 0.12;
  if (tt > at && front) { m.state = 'hammering'; m.tool = TOOL.mallet; const c = blow(t, f); return act(m, P.hammerUp, P.hammerDown, c, ramp(t, at + 0.2, at + 0.8) * (1 - ramp(t, STAKES.to - 0.4, STAKES.to))); }
  if (tt > at + 0.3) { m.tool = TOOL.bow; return act(m, P.nock, P.nock, 0, ramp(t, at + 0.5, at + 1.1)); }
  return act(m, P.carry, P.ease, 0, slow * 0.3 * (1 - go));
}
// One blow of the mallet: a slow lift and a fast fall. The stakes go down on the same beat.
export const blow = (t, f) => { const c = (t * 1.35 + f.phase / TAU * 0.4) % 1; return c < 0.7 ? 1 - smooth(c / 0.7) : smooth(clamp((c - 0.7) / 0.16)); };

function ride(unit, f, m, t, tt, clock, speed, go, pose, pick) {
  const P = POSE, charge = unit.kind === 'knight' ? ramp(tt, 28, 30) * (1 - ramp(tt, 37.5, 39)) : 0;
  m.tool = TOOL.spear; m.c = P.ride; m.gallop = smooth(clamp((speed - 1.6) / 2.4)); m.neck = 0.12 * Math.sin(clock * 0.8 + f.phase) + (pick % 4 === 0 && go < 0.05 ? 0.5 : 0) - 0.1 * m.gallop;
  act(m, P.couch, P.couch, 0, charge); m.state = m.gallop > 0.3 ? 'galloping' : m.state;
  if (unit.kind === 'knight' && t > 35) {
    // At the stakes the horses rear, wheel and bolt, each in its own time; half of them have lost their riders.
    const at = 35.4 + f.v * 1.6 + f.luck * 1.3, up = ramp(t, at, at + 0.55) * (1 - ramp(t, at + 1.35, at + 2.1));
    m.rear = up * (0.7 + 0.3 * f.luck); m.roll = 0; m.tilt = 0; m.neck -= up * 0.35;
    m.yaw += up * f.jx * 70; m.stride *= 1 - up; m.gallop *= 1 - up; if (up > 0.2) m.state = 'rearing';
    if (t > 38.5) m.tool = TOOL.none;
    if (f.phase < Math.PI && t > at + 1.1) m.rider = 0;
  }
  return m;
}
