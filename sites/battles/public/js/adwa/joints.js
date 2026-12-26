// How a figure of Adwa holds himself: from what he is doing (moves.js) to the angle of every joint (rig.js). A man is posed by where
// his hands and feet go and how his weapon points; the elbows and knees follow. Poses are lists of the same numbers, so one can
// pass into another by shares, and nobody ever snaps from one to the next.
import { ARM, LEG, SOLE } from './rig.js';
import { SHOT } from './moves.js';
import { clamp, ramp } from '../engine/pace.js';

// What a pose says: the weapon hand, the weapon's angle, the other hand, whether that hand holds the weapon too, lean, nod,
// how far the hips sink, the two feet (forward and up), and how far what hangs loose is blown back.
const N = 14, RX = 0, RY = 1, W = 2, FX = 3, FY = 4, ON = 5, LEAN = 6, NOD = 7, SINK = 8, AX = 9, AY = 10, BX = 11, BY = 12, BLOWN = 13;
const pose = (hand, weapon, other, on = 0, lean = 0, nod = 0, sink = 0, feet = [4, 0, -6, 0], blown = 0.06) => Float32Array.from([...hand, weapon, ...other, on, lean, nod, sink, ...feet, blown]);

// x runs to the right of the drawing and he faces left; angles turn clockwise; a weapon at -1.5 points straight ahead of him.
const P = {
  rifle: {
    rest: pose([84, 112], 0.1, [44, 116]), march: pose([80, 106], 0.44, [46, 112], 0, -0.04), charge: pose([80, 108], -0.62, [56, 86], 1, -0.2, 0.08, 3),
    aim: pose([71, 95], -1.47, [40, 92], 1, -0.09, 0.1, 2, [13, 0, -15, 0]), kick: pose([77, 93], -1.3, [46, 88], 1, 0.02, 0, 1.4, [13, 0, -15, 0]), load: pose([72, 110], -0.86, [58, 104], 0.35, -0.05, 0.16, 1.6, [11, 0, -13, 0]),
    hit: pose([96, 62], 0.9, [30, 60], 0, 0.2, -0.3, 5, [8, 0, -8, 0]), lies: pose([84, 96], 0.04, [40, 104], 0, 0.04, -0.12, 0, [6, 0, -10, 9], 0.3),
  },
  spear: {
    rest: pose([86, 110], 0.05, [46, 112]), march: pose([84, 104], 0.12, [44, 108], 0, -0.05), charge: pose([92, 74], -1.36, [38, 98], 0, -0.22, 0.06, 3),
    aim: pose([98, 66], -1.34, [34, 98], 0, 0.06, 0.04, 1.8, [14, 0, -16, 0]), kick: pose([58, 78], -1.55, [40, 106], 0, -0.26, 0.12, 5, [19, 0, -19, 0]), load: pose([88, 82], -1.2, [38, 100], 0, -0.04, 0.05, 1.6, [13, 0, -14, 0]),
    hit: pose([98, 60], 0.7, [28, 62], 0, 0.2, -0.3, 5, [8, 0, -8, 0]), lies: pose([85, 96], 0.02, [40, 108], 0, 0.04, -0.12, 0, [6, 0, -10, 9], 0.3),
  },
  chief: {
    rest: pose([84, 114], 2.2, [46, 112]), march: pose([84, 108], 0.7, [44, 108], 0, -0.05), charge: pose([92, 58], 0.35, [38, 98], 0, -0.2, 0.05, 3),
    aim: pose([98, 54], 0.75, [36, 98], 0, 0.1, -0.05, 1.6, [13, 0, -14, 0]), kick: pose([44, 88], -1.5, [46, 108], 0, -0.24, 0.12, 5, [18, 0, -18, 0]), load: pose([82, 78], -0.2, [38, 100], 0, -0.03, 0.05, 1.6, [13, 0, -14, 0]),
    hit: pose([98, 60], 0.9, [28, 62], 0, 0.2, -0.3, 5, [8, 0, -8, 0]), lies: pose([96, 72], 1.2, [40, 106], 0, 0.04, -0.12, 0, [6, 0, -10, 9], 0.3),
  },
  staff: {
    rest: pose([80, 104], 0.02, [50, 112]), march: pose([79, 102], 0.08, [70, 118], 0, -0.04), charge: pose([76, 96], -0.3, [62, 112], 0, -0.2, 0.05, 3),
    aim: pose([80, 98], -0.16, [68, 112], 0, -0.05, 0, 3, [11, 0, -12, 0]), kick: pose([80, 94], 0.14, [68, 110], 0, 0.02, 0, 3, [11, 0, -12, 0]), load: pose([80, 98], -0.05, [68, 112], 0, -0.03, 0, 3, [11, 0, -12, 0]),
    hit: pose([92, 80], 0.6, [30, 62], 0, 0.2, -0.3, 5, [8, 0, -8, 0]), lies: pose([92, 90], 0.5, [38, 100], 0, 0.04, -0.12, 0, [6, 0, -10, 9], 0.3),
  },
  side: {
    rest: pose([56, 116], 0.36, [58, 124]), march: pose([54, 113], 0.42, [54, 122], 0, -0.03), charge: pose([56, 112], -0.95, [36, 102], 1, -0.22, 0.05, 3),
    aim: pose([56, 97], -1.5, [28, 96], 1, -0.09, 0.08, 2, [14, 0, -15, 0]), kick: pose([62, 95], -1.34, [34, 92], 1, 0.02, 0, 1.4, [14, 0, -15, 0]), load: pose([56, 112], -0.8, [44, 106], 0.35, -0.05, 0.2, 1.6, [12, 0, -13, 0]),
    hit: pose([88, 62], 0.9, [36, 60], 0, 0.22, -0.3, 5, [8, 0, -8, 0]), lies: pose([74, 100], 0.04, [50, 114], 0, 0.04, -0.12, 0, [6, 0, -10, 9], 0.3),
  },
  sabre: {
    rest: pose([46, 104], -0.2, [66, 122]), march: pose([44, 100], 0.1, [56, 122], 0, -0.03), charge: pose([36, 74], -0.7, [72, 110], 0, -0.2, 0.05, 3),
    aim: pose([44, 58], -0.1, [70, 116], 0, 0.02, -0.06), kick: pose([28, 82], -1.4, [72, 116], 0, -0.1, 0.05), load: pose([44, 60], 0, [70, 116]), hit: pose([88, 62], 0.9, [36, 60]), lies: pose([84, 72], 0.5, [46, 112]),
  },
  court: { rest: pose([82, 112], 0.02, [46, 114]), march: pose([82, 106], 0.05, [46, 110], 0, -0.03) },
  tablet: { rest: pose([94, 46], 0, [34, 46]), march: pose([94, 46], 0, [34, 46], 0, -0.02) },
  water: { rest: pose([84, 36], 0, [46, 114]), march: pose([84, 36], 0, [44, 112], 0, -0.02) },
  captive: { rest: pose([60, 118], 0, [52, 118], 0, 0.02, -0.22), march: pose([56, 116], 0, [50, 116], 0, -0.06, -0.24) },
};
const HOLD = { rifle: 'rifle', spear: 'spear', chief: 'chief', pennant: 'staff', side: 'side', sabre: 'sabre', flag: 'flag', court: 'court', tablet: 'tablet', water: 'water', captive: 'captive' };
// The flag is the pennant's staff in the hands of a man seen from the side.
P.flag = Object.fromEntries(Object.entries(P.staff).map(([k, p]) => { const q = p.slice(); q[RX] -= 18; q[FX] -= 8; return [k, q]; }));

const add = (out, p, k) => { if (k) for (let i = 0; i < N; i++) out[i] += p[i] * k; };
const between = (out, p, k) => { if (k) for (let i = 0; i < N; i++) out[i] += (p[i] - out[i]) * k; };

// Two bones from (x, y) to a point: the angles of both, bent the way `bend` says. Nought hangs straight down.
const two = [0, 0];
export function reach(x, y, tx, ty, a, b, bend) {
  const dx = tx - x, dy = ty - y, d = Math.min(a + b - 0.2, Math.max(Math.abs(a - b) + 0.2, Math.hypot(dx, dy))), to = Math.atan2(-dx, dy);
  two[0] = to + bend * Math.acos(clamp2((a * a + d * d - b * b) / (2 * a * d)));
  const ex = x - Math.sin(two[0]) * a, ey = y + Math.cos(two[0]) * a, gx = x - Math.sin(to) * d, gy = y + Math.cos(to) * d;
  two[1] = Math.atan2(ex - gx, gy - ey); return two;
}
const clamp2 = (v) => Math.min(1, Math.max(-1, v));

// One foot through a stride: planted it goes back with the ground, then it is lifted and brought forward.
const foot = [0, 0];
function tread(beat, planted, reaches, lift) {
  const p = beat - Math.floor(beat);
  if (p < planted) { foot[0] = reaches * (0.5 - p / planted); foot[1] = 0; return; }
  const u = (p - planted) / (1 - planted); foot[0] = reaches * (u * u * (3 - 2 * u) - 0.5); foot[1] = Math.sin(u * Math.PI) * lift;
}
// How long a stretch of ground is in the units of the drawing, for a figure `tall` field units high.
const drawn = (ground, tall) => (ground * 192) / tall;

const now = new Float32Array(N), then = new Float32Array(N);
/**
 * Fills `a` with the angles of a man on two legs. m: figureMove's answer. f: the figure. tall: his height. across: how much of his
 * way lies across the picture, 0 to 1; a man who comes straight at you lifts his feet and does not stride. sway: the page's clock.
 */
export function manJoints(kind, m, f, tall, across, sway, a) {
  const set = P[HOLD[kind]], side = kind === 'side' || kind === 'sabre' || kind === 'flag' || kind === 'captive', own = f.phase, noble = kind === 'court' || kind === 'tablet' || kind === 'water';
  stance(set, m, now);
  // Breathing, and small shifts of the head and the free hand, while he stands. The dead keep still.
  const live = m.since < 0 ? 1 : 1 - ramp(m.since, 0, 0.3), still = (1 - m.go) * live, breath = Math.sin(sway * 1.7 + own * 3) * live;
  now[RY] += breath * 0.7; now[FY] += breath * 0.7; now[SINK] += 0.5;
  now[NOD] += (Math.sin(sway * 0.53 + own * 5) * 0.05 + Math.sin(sway * 0.31 + own) * 0.04) * (1 - m.hot * m.go) * live;
  now[LEAN] += Math.sin(sway * 0.6 + own * 2) * 0.012 * still + (f.luck - 0.5) * 0.05;
  if (kind === 'court') { now[RX] += Math.sin(sway * 0.7 + own) * 2; now[W] += Math.sin(sway * 0.7 + own) * 0.03; }
  // Legs: what the pose asks of a man who stands, and the stride of one who goes.
  const beat = m.move.beat + own / (Math.PI * 2), run = m.hot * m.go, planted = clamp(0.62 - run * 0.2), stride = drawn(m.move.stride, tall) * planted * across;
  const reaches = Math.min(noble ? 14 : 58, stride), lift = (noble ? 3 : 9) + run * 11 + (1 - across) * 6, bob = Math.cos(beat * Math.PI * 4);
  tread(beat, planted, reaches, lift); now[AX] += (foot[0] - now[AX]) * m.go; now[AY] += foot[1] * m.go;
  tread(beat + 0.5, planted, reaches, lift); now[BX] += (foot[0] - now[BX]) * m.go; now[BY] += foot[1] * m.go;
  now[SINK] += m.go * (1.8 + run * 1.6 + bob * (1.4 + run * 1.8)); now[LEAN] += Math.sin(beat * Math.PI * 2) * 0.03 * m.go;
  // The free hand swings against the legs, and everything carried goes up and down with the step.
  const swing = Math.sin(beat * Math.PI * 2) * m.go; now[FX] += swing * (1 - now[ON]) * (kind === 'tablet' ? 0 : side ? 13 : 7); now[RY] += bob * m.go * 1.2; now[W] += swing * 0.03 + bob * m.go * 0.02;
  now[BLOWN] += m.go * (0.18 + run * 0.5) + Math.sin(sway * 2.1 + own) * 0.03 * live + bob * m.go * 0.07;
  // Hit: thrown back with his arms up, then he goes limp as he comes down.
  if (m.since >= 0) {
    const hit = ramp(m.since, 0, 0.32), limp = ramp(m.since, 0.34, 1.1), loose = f.luck * 2 - 1;
    then.set(set.hit || set.rest); between(now, then, hit); then.set(set.lies || set.rest);
    then[RX] += loose * 5; then[RY] += loose * 14; then[FX] -= loose * 8; then[FY] += Math.sin(own) * 18; then[W] += loose * 0.22; then[AX] += loose * 7; then[BY] += Math.max(0, loose) * 14; then[NOD] += Math.sin(own * 2) * 0.16;
    between(now, then, limp);
  }

  const lean = now[LEAN];
  a[0] = lean; a[1] = lean * 0.4 + now[NOD]; a[14] = 0; a[15] = now[SINK];
  // Arms are set out as if the body were upright and then leaned with it.
  const rx = side ? 66 : 79, sy = side ? 87 : 85, fx = side ? 61 : 49;
  const gx = now[RX], gy = now[RY]; reach(rx, sy, gx, gy, ARM, ARM, -1); a[2] = two[0] + lean; a[3] = two[1] + lean; a[10] = now[W] + lean * 0.5;
  // A second hand on the weapon is on the weapon, wherever that points. The hand holds where the arm really reached.
  const holdX = rx - Math.sin(two[0]) * ARM - Math.sin(two[1]) * ARM, holdY = sy + (Math.cos(two[0]) + Math.cos(two[1])) * ARM, w = a[10] - lean, on = now[ON];
  const ox = now[FX] + (holdX + Math.sin(w) * 29 - now[FX]) * on, oy = now[FY] + (holdY - Math.cos(w) * 29 + 1 - now[FY]) * on;
  reach(fx, sy, ox, oy, ARM, ARM, kind === 'tablet' ? 1 : -1); a[4] = two[0] + lean; a[5] = two[1] + lean;
  // The feet stand on the ground whatever the hips do.
  const ha = side ? 66 : 70, hb = side ? 63 : 58, hip = 124 + now[SINK];
  reach(ha, hip, ha - now[AX], SOLE - now[AY], LEG, LEG, 1); a[6] = two[0]; a[7] = two[1];
  reach(hb, hip, hb - now[BX], SOLE - now[BY], LEG, LEG, 1); a[8] = two[0]; a[9] = two[1];
  loose(kind, a, now[BLOWN], lean, sway, own, m, live);
  return a;
}
// What he does with his hands: shares of rest, march, charge and the round of fighting.
// A rifle kicks at once; a sword, a spear or a sabre needs a quarter of a second to come over and through.
const BLOW = new Set([P.spear, P.chief, P.sabre, P.staff, P.flag]);
function stance(set, m, out) {
  out.fill(0);
  const go = m.go, fight = set.aim ? m.fight : 0, rest = Math.max(0, 1 - go - fight), hot = set.charge ? m.hot : 0;
  add(out, set.rest, rest); add(out, set.march, go * (1 - hot)); if (hot) add(out, set.charge, go * hot);
  if (!fight) return;
  const r = m.round, up = ramp(r, 0.04, 0.24), shot = (r - SHOT) * m.seconds, kick = BLOW.has(set) ? ramp(shot, -0.06, 0.24) * (1 - ramp(shot, 0.32, 0.85)) : ramp(shot, 0, 0.07) * (1 - ramp(shot, 0.12, 0.55)), away = ramp(r, 0.52, 0.72);
  then.set(set.load); between(then, set.aim, r < 0.04 ? 0 : up * (1 - away)); between(then, set.kick, kick);
  // Working the bolt.
  if (r > 0.7 && set.aim[ON]) { const k = Math.sin((r - 0.7) / 0.3 * Math.PI); then[FX] += Math.sin(r * 40) * 3 * k; then[W] += Math.sin(r * 20) * 0.04 * k; }
  add(out, then, fight);
}
// Cloth, plumes and flags follow a little late.
function loose(kind, a, blown, lean, sway, own, m, live) {
  const flap = (k, speed, big) => Math.sin(sway * speed + own - k * 1.1) * big * live;
  if (kind === 'pennant') for (let k = 0; k < 3; k++) a[11 + k] = a[10] + 0.12 + flap(k, 5.2, 0.17) + (1 - Math.min(1, blown * 2)) * 0.16;
  else if (kind === 'flag') { a[11] = a[10] + 0.06 + flap(0, 4.4, 0.08); a[12] = a[11] + 0.05 + flap(1, 4.4, 0.17); a[13] = a[12] + 0.05 + flap(2, 4.4, 0.24); }
  else if (kind === 'court') { a[11] = Math.sin(sway * 0.9 + own) * 0.022; a[12] = lean - blown * 0.16 + flap(0, 1.1, 0.02); }
  else if (kind === 'tablet' || kind === 'water') a[11] = a[1] * 0.5;
  else if (kind === 'side' || kind === 'sabre' || kind === 'captive') { a[12] = -blown * 0.7 + flap(0, 2.4, 0.03); a[13] = a[1] + blown * 0.5 + flap(1, 3.1, 0.06); }
  else { a[12] = -blown; a[11] = kind === 'rifle' ? lean * 0.6 - blown * 0.4 : a[5] * 0.25 + m.go * 0.05; }
}

/** The angles of a horse and its rider, or of a pack mule: at a walk its feet go down one by one, at a gallop in two pairs. */
export function horseJoints(m, f, tall, across, sway, a, pack = false) {
  const go = m.go, fast = pack ? 0 : clamp((m.move.speed - 1) / 1.6), beat = m.move.beat + f.phase / (Math.PI * 2), turn = beat * Math.PI * 2, down = m.down;
  const planted = 0.64 - fast * 0.28, reaches = Math.min(62, drawn(m.move.stride, tall) * planted) * across, lift = 9 + fast * 13;
  const rock = Math.sin(turn + 0.6) * 0.11 * fast * go, rise = (1 + Math.cos(turn - 0.4)) * 4.5 * fast * go + Math.abs(Math.sin(turn * 2)) * 1.2 * go;
  a.fill(0); a[0] = rock + Math.sin(sway * 0.8 + f.phase) * 0.006; a[14] = 0; a[15] = -rise + 1;
  const PHASE = [[0, 0], [0.5, 0.12], [0.25, 0.52], [0.75, 0.64]], HIP = [97, 92, 41, 46], KEEP = [4, 2, 8, 6]; // near hind, far hind, near fore, far fore
  for (let k = 0; k < 4; k++) {
    tread(beat + PHASE[k][0] + (PHASE[k][1] - PHASE[k][0]) * fast, planted, reaches, lift);
    const x0 = HIP[k] - 68, y0 = 6, c = Math.cos(a[0]), s = Math.sin(a[0]), hx = 68 + x0 * c - y0 * s, hy = 124 + x0 * s + y0 * c + a[15];
    reach(hx, hy, HIP[k] - foot[0] * go + (k < 2 ? 2 : -2), SOLE + 5 - foot[1] * go, LEG, LEG, k < 2 ? -1 : 1);
    a[KEEP[k]] = two[0] * (1 - down * 0.4); a[KEEP[k] + 1] = two[1] * (1 - down * 0.4);
  }
  a[1] = a[0] * 0.2 - rock * 0.9 + Math.sin(turn + 1.4) * 0.07 * go + Math.sin(sway * 0.7 + f.phase * 3) * 0.035 * (1 - go) - fast * go * 0.2;
  a[10] = -0.1 - fast * go * 0.75 + Math.sin(sway * 2.6 + f.phase) * 0.08 + Math.sin(turn * 2) * 0.08 * go;
  const hot = m.hot * go, thrust = Math.sin((m.round - 0.2) * Math.PI * 2);
  a[11] = pack ? a[0] + Math.sin(turn * 2) * 0.02 * go : a[0] * 0.4 - 0.13 * fast * go + Math.sin(turn + 2.2) * 0.04 * go; a[12] = a[11] * 0.3 + Math.sin(sway * 0.5 + f.phase * 5) * 0.05;
  a[13] = a[11] - hot * (0.95 + thrust * 0.16) + 0.05 + Math.sin(turn) * 0.05 * go; // the spear comes down level in the charge
  return a;
}
/** A mountain gun: it jumps back when it fires, and its wheel turns as far as it has rolled. */
export function gunJoints(m, tall, a) {
  a.fill(0); const after = (m.round - SHOT) * m.seconds, jump = m.fight > 0.7 && after >= 0 && after < 0.9 ? Math.sin(Math.min(1, after / 0.9) ** 0.45 * Math.PI) : 0;
  a[14] = jump * 9; a[15] = -Math.abs(Math.sin(m.move.path * 2.3)) * m.go * 1.2; a[0] = -jump * 0.05 + Math.sin(m.move.path * 1.7) * 0.02 * m.go; a[1] = -(drawn(m.move.path, tall) / 24) + jump * 0.35;
  return a;
}
