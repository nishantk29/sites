// A wind turbine: three aerofoil blades, the nacelle cut open on its shaft, gearbox and generator, the tower with its
// cable, the transformer at its foot and more turbines behind. Metres, not to scale; the wind blows toward +x.
import { Mesh, DEG, lerp, add, mul, norm, sub, cross } from '../../film/src/geom.js';
import { M, TAU, FLOOR } from '../../film/src/scene.js';
import { lineOut } from './nu-scene.js';

export const WD = { BLADE: 90, SHELL: 91, TOWER: 92, WHEEL: 93, PINION: 94, WIND: 95 };
export const AXIS = 18.35;                 // height of the rotor's shaft
export const FAST = AXIS - 2.09;           // height of the generator's shaft, one gear pair below
export const HUB = [-4.2, AXIS, 0];
export const BLADE = 13.5;
export const SPIN = 0.45, GEAR = 28 / 11;
export const FARM = [[14, -22, 0.72, 0.4], [-10, -34, 0.66, 1.5], [34, -40, 0.7, 0.9], [10, -56, 0.62, 2.1], [-34, -60, 0.6, 0.2]];
export const CABLE = [[4.3, FAST, 0], [4.6, 15.2, 0], [0.6, 14.4, -0.25], [0.45, 6, -0.45], [0.45, FLOOR + 2, -0.5], [2.4, FLOOR + 0.6, -1.6], [5, -2.2, -3.6], [7, -1.0, -4.3]];

const up = (y, r, a) => [r * Math.cos(a), y, r * Math.sin(a)];
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
const section = (f) => ({ stag: lerp(58, 84, f) * DEG, chord: f < 0.18 ? lerp(1.0, 2.3, f / 0.18) : lerp(2.3, 0.42, (f - 0.18) / 0.82), thick: lerp(0.34, 0.1, Math.min(1, f * 1.6)), camb: 0.05 });

function rotorBlades(me, len, phase, nr, nc) {
  for (let i = 0; i < 3; i++) {
    const th = phase + i / 3 * TAU;
    me.cyl([0, 0.8 * Math.cos(th), 0.8 * Math.sin(th)], [0, 1.9 * Math.cos(th), 1.9 * Math.sin(th)], 0.42, WD.BLADE, 20);
    me.blade(0, 1.75, len, th, section, WD.BLADE, { nr, nc });
  }
}
// half the nacelle's rounded shell, lofted along the shaft; side +1 is the front (+z), -1 the back
function shell(me, side) {
  const W = 2.0, H = 2.55, Y = 17.9, at = [[-2.9, 0.78], [-2.55, 0.94], [-1.8, 1], [3.6, 1], [4.5, 0.93], [5, 0.72]];
  const sq = (v) => Math.sign(v) * Math.abs(v) ** 0.5;
  const point = (x, s, k, t) => { const c = sq(Math.cos(k)), z = sq(Math.sin(k)); return [[x, Y + c * (H * s - t), side * z * (W * s - t)], norm([0, c ** 3 / H, side * z ** 3 / W])]; };
  const N = 20;
  for (let i = 0; i < at.length - 1; i++) for (let j = 0; j < N; j++) for (const [t, out, m] of [[0, 1, WD.SHELL], [0.12, -1, M.INNER]]) {
    const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => point(at[a][0], at[a][1], b / N * Math.PI, t));
    const n = q.map((p) => mul(p[1], out));
    me.tri(q[0][0], q[1][0], q[2][0], n[0], n[1], n[2], m); me.tri(q[0][0], q[2][0], q[3][0], n[0], n[2], n[3], m);
  }
  const [x, s] = at[at.length - 1];
  for (let j = 0; j < N; j++) me.tri([x, Y, 0], point(x, s, j / N * Math.PI, 0)[0], point(x, s, (j + 1) / N * Math.PI, 0)[0], [1, 0, 0], [1, 0, 0], [1, 0, 0], WD.SHELL);
  me.tube(range(0, Math.PI, N).map((k) => point(at[0][0], at[0][1], k, 0.04)[0]), 0.09, M.STEEL, 8);
}
function gear(me, R, teeth, phase, w, m) {
  me.lathe([[-w * 0.2, 0.3], [-w * 0.2, R - 0.4], [w * 0.2, R - 0.4], [w * 0.2, 0.3]], 0, TAU, m, -1, 56);
  me.lathe([[-w / 2, R - 0.42], [-w / 2, R - 0.1], [w / 2, R - 0.1], [w / 2, R - 0.42]], 0, TAU, m, -1, 84);
  me.lathe([[-w * 0.62, 0], [-w * 0.62, 0.46], [w * 0.62, 0.46], [w * 0.62, 0]], 0, TAU, M.SHAFT, -1, 32);
  for (let i = 0; i < teeth; i++) {
    const a = phase + i / teeth * TAU, rad = [0, Math.cos(a), Math.sin(a)], tan = [0, -Math.sin(a), Math.cos(a)];
    me.box(mul(rad, R), [w / 2, 0.14, 0.075], m, [[1, 0, 0], rad, tan], 0.025);
  }
  if (R > 1) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; for (const x of [-w * 0.24, w * 0.24]) me.cyl([x - 0.02, 0.85 * Math.cos(a), 0.85 * Math.sin(a)], [x + 0.02, 0.85 * Math.cos(a), 0.85 * Math.sin(a)], 0.22, M.INNER, 16); }
}
function tower(me, x, z, y0, y1, r0, r1, a0, a1, m, inner) {
  const f = (y, r, a) => [x + r * Math.cos(a), y, z + r * Math.sin(a)];
  me.lathe([[y0, r0 - 0.12], [y0, r0], [y1, r1], [y1, r1 - 0.12]], a0, a1, [m, m, m, inner], M.CUT, 72, f);
}

export function buildWind() {
  const out = [], make = (part, layer = 'core', more = {}) => { const mesh = new Mesh(); out.push({ part, layer, sector: -1, mesh, ...more }); return mesh; };
  // ---- the rotor: hub, nose and blades, all turning together
  const r = make('blades', 'rotor', { at: HUB, spin: SPIN });
  rotorBlades(r, BLADE, 0, 22, 11);
  r.lathe([[-1.7, 0], [-1.55, 0.45], [-1.1, 0.85], [-0.4, 1.12], [0.9, 1.18], [1.1, 0.95], [1.1, 0]], 0, TAU, WD.SHELL, -1, 56);
  // ---- the nacelle: shell, bed plate and the ring it turns on to face the wind
  shell(make('nacelle'), -1); shell(make('nacelle', 'cover'), 1);
  const bed = make('nacelle');
  bed.bb(-2.3, 4.5, 15.35, 15.62, -1.5, 1.5, M.GENPAINT, 0.06);
  bed.lathe([[14.95, 0], [14.95, 1.15], [15.35, 1.15], [15.35, 0]], 0, TAU, M.STEEL, -1, 64, up);
  bed.cyl([4.2, 20.4, 0], [4.2, 21.5, 0], 0.05, M.STEEL, 6); bed.box([4.2, 21.55, 0], [0.3, 0.07, 0.07], M.STEEL, null, 0.02);
  // ---- the slow shaft in its bearings
  const s = make('shaft', 'rotor', { at: [0, AXIS, 0], spin: SPIN });
  s.lathe([[-3.1, 0], [-3.1, 0.82], [-2.8, 0.82], [-2.8, 0.52], [0.7, 0.46], [0.7, 0]], 0, TAU, M.SHAFT, -1, 40);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; s.cyl([-3.2, 0.66 * Math.cos(a), 0.66 * Math.sin(a)], [-2.7, 0.66 * Math.cos(a), 0.66 * Math.sin(a)], 0.08, M.STEEL, 8); }
  const bearing = make('shaft');
  for (const x of [-2.1, -0.9]) { bearing.lathe([[x - 0.3, 0.6], [x - 0.3, 1.05], [x + 0.3, 1.05], [x + 0.3, 0.6]], 0, TAU, M.GENPAINT, -1, 48, (bx, br, a) => [bx, AXIS + br * Math.cos(a), br * Math.sin(a)]); bearing.bb(x - 0.3, x + 0.3, 15.6, AXIS - 0.95, -0.8, 0.8, M.GENPAINT, 0.08); }
  // ---- the gearbox: a big wheel on the slow shaft drives a small one, which spins 28/11 times as fast
  gear(make('gear', 'rotor', { at: [0.55, AXIS, 0], spin: SPIN }), 1.5, 28, 0, 0.42, WD.WHEEL);
  gear(make('gear', 'rotor', { at: [0.55, FAST, 0], spin: -SPIN * GEAR }), 0.59, 11, Math.PI / 11, 0.46, WD.PINION);
  // ---- the fast shaft, brake disc and generator
  const f = make('gen', 'rotor', { at: [0, FAST, 0], spin: -SPIN * GEAR });
  f.cyl([0.3, 0, 0], [4.1, 0, 0], 0.17, M.SHAFT, 20);
  f.lathe([[1.3, 0.17], [1.3, 0.66], [1.44, 0.66], [1.44, 0.17]], 0, TAU, M.STEEL, -1, 48);
  f.lathe([[2.25, 0.17], [2.25, 0.5], [3.75, 0.5], [3.75, 0.17]], 0, TAU, M.SHAFT, -1, 32);
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, rad = [0, Math.cos(a), Math.sin(a)], tan = [0, -Math.sin(a), Math.cos(a)]; f.box(add([3, 0, 0], mul(rad, 0.55)), [0.7, 0.07, 0.07], M.COPPER, [[1, 0, 0], rad, tan], 0.02); }
  const gb = make('gen'), gf = make('gen', 'cover'), round = (x, rr, a) => [x, FAST + rr * Math.cos(a), rr * Math.sin(a)];
  const can = [[2.1, 0.72], [2.1, 0.98], [3.9, 0.98], [3.9, 0.72]];
  gb.lathe(can, 110 * DEG, 325 * DEG, [M.COPPER, M.GENPAINT, M.GENPAINT, M.GENPAINT], M.CUT, 64, round);
  gf.lathe(can, -35 * DEG, 110 * DEG, [M.COPPER, M.GENPAINT, M.GENPAINT, M.GENPAINT], M.CUT, 64, round);
  for (let x = 2.35; x < 3.8; x += 0.28) gb.lathe([[x, 0.98], [x, 1.08], [x + 0.08, 1.08], [x + 0.08, 0.98]], 110 * DEG, 325 * DEG, M.GENPAINT, -1, 48, round);
  gb.bb(2.4, 3.6, 15.6, FAST - 0.9, -0.7, 0.7, M.GENPAINT, 0.06);
  // ---- the tower, cut away in front to show the cable and ladder, on its concrete pad
  tower(make('tower'), 0, 0, FLOOR + 0.6, 14.95, 1.5, 0.95, 180 * DEG, 360 * DEG, WD.TOWER, M.INNER);
  tower(make('tower', 'cover', { fades: true }), 0, 0, FLOOR + 0.6, 14.95, 1.5, 0.95, 0, 180 * DEG, WD.TOWER, M.INNER);
  const t = make('tower');
  t.lathe([[FLOOR, 0], [FLOOR, 4.2], [FLOOR + 0.3, 4.2], [FLOOR + 0.6, 2.4], [FLOOR + 0.6, 0]], 0, TAU, M.CONCRETE, -1, 72, up);
  for (const x of [-0.45, 0.05]) t.tube([[x, FLOOR + 0.6, -1.25], [x, 14.8, -0.76]], 0.035, M.STEEL, 6);
  for (let y = FLOOR + 1; y < 14.8; y += 0.55) { const z = -lerp(1.25, 0.76, (y - FLOOR) / 17.6); t.cyl([-0.45, y, z], [0.05, y, z], 0.025, M.STEEL, 5); }
  for (const y of [3, 9]) t.lathe([[y, lerp(1.38, 0.83, (y - FLOOR) / 17.8)], [y, lerp(1.54, 0.99, (y - FLOOR) / 17.8)], [y + 0.14, lerp(1.54, 0.99, (y - FLOOR) / 17.8)], [y + 0.14, lerp(1.38, 0.83, (y - FLOOR) / 17.8)]], 180 * DEG, 360 * DEG, M.STEEL, M.CUT, 48, up);
  make('cable').tube(CABLE, 0.13, M.BUS, 10);
  lineOut(make, 7, -5, [[7, -1.0, -4.3], [7, -1.4, -4.8]]);
  // ---- the rest of the wind farm, fading into the distance
  for (const [x, z, k, ph] of FARM) {
    const y = FLOOR + 20.8 * k, w = make('farm');
    tower(w, x, z, FLOOR, y - 2 * k, 1.3 * k, 0.8 * k, 0, TAU, WD.TOWER, WD.TOWER);
    w.bb(x - 2 * k, x + 3.6 * k, y - 1.8 * k, y + 1.6 * k, z - 1.3 * k, z + 1.3 * k, WD.SHELL, 0.7 * k);
    const hub = make('farm', 'rotor', { at: [x - 2.9 * k, y, z], spin: SPIN });
    rotorBlades(hub, BLADE * k, ph, 10, 9);
    hub.lathe([[-1.3 * k, 0], [-0.8 * k, 0.8 * k], [0.9 * k, 0.95 * k], [0.9 * k, 0]], 0, TAU, WD.SHELL, -1, 24);
  }
  return out;
}
