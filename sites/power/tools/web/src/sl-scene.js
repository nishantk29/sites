// A solar plant: rows of panels that turn through the day, one panel opened layer by layer, the inverter that makes
// alternating current, and the transformer and line out. Metres, not to scale. Rows run along z; the sun crosses in x.
import { Mesh, add, mul, spline } from '../../film/src/geom.js';
import { M, TAU, FLOOR } from '../../film/src/scene.js';
import { lineOut } from './nu-scene.js';

export const SL = { CELL: 100, FRAME: 101, STRIP: 102, BACK: 103, CAB: 104, GLASS: 105, FILM: 106, SAND: 107, ROWGLASS: 108, HCELL: 109 };
export const AXIS = FLOOR + 2.5;
export const ROWS = [-12.6, -7.2, -1.8, 3.6];
export const Z0 = -16, Z1 = 6;
export const HERO = { at: [10.5, FLOOR + 3.6, 7], lean: 0.62, w: 5, l: 6.4 };
export const NORMAL = [0, Math.cos(HERO.lean), Math.sin(HERO.lean)];
export const DC = ROWS.map((x) => [[x, AXIS - 0.3, Z1 + 0.3], [x, FLOOR + 0.2, Z1 + 0.9], [x + 1, FLOOR + 0.15, 11.2], [14, FLOOR + 0.15, 11], [15.6, FLOOR + 0.3, 4], [16.2, FLOOR + 1.3, 0.6]]);
export const AC = spline([[19.6, FLOOR + 1.3, 0], [21.4, FLOOR + 0.25, -0.6], [22.6, FLOOR + 0.25, -4], [23, -1.2, -6.4], [23, -1.0, -7.3]], 8);

// where the sun is after t seconds of running: morning to evening and back again
export function sunAt(t) {
  const a = 0.92 * Math.sin(t * 0.22 + 0.45);
  return { a, tilt: -a * 0.92, at: [Math.sin(a) * 50, FLOOR + Math.cos(a) * 19, -55], lamp: [Math.sin(a) * 40, 8 + Math.cos(a) * 30, 18], dir: [Math.sin(a), Math.cos(a), 0.12] };
}

// one module lying flat, centred at (0, y, z): frame, cells and their silver strips
function module(me, y, z, w, l, nx, nz) {
  me.bb(-w / 2, w / 2, y - 0.04, y + 0.02, z - l / 2, z + l / 2, SL.FRAME, 0.015);
  me.bb(-w / 2 + 0.07, w / 2 - 0.07, y + 0.02, y + 0.045, z - l / 2 + 0.07, z + l / 2 - 0.07, SL.CELL, 0.008);
  for (let i = 1; i < nx; i++) { const x = -w / 2 + i * w / nx; me.bb(x - 0.012, x + 0.012, y + 0.045, y + 0.052, z - l / 2 + 0.08, z + l / 2 - 0.08, SL.STRIP, 0.003); }
  for (let i = 1; i < nz; i++) { const c = z - l / 2 + i * l / nz; me.bb(-w / 2 + 0.08, w / 2 - 0.08, y + 0.045, y + 0.05, c - 0.008, c + 0.008, SL.STRIP, 0.002); }
}

export function buildSolar() {
  const out = [], make = (part, layer = 'core', more = {}) => { const mesh = new Mesh(); out.push({ part, layer, sector: -1, mesh, ...more }); return mesh; };
  // ---- the rows: a torque tube on posts, turning the panels to face the sun
  const posts = make('rows');
  for (const x of ROWS) {
    const row = make('rows', 'core', { at: [x, AXIS, 0], tracks: true });
    row.cyl([0, -0.12, Z0 - 0.4], [0, -0.12, Z1 + 0.4], 0.13, M.GALV, 12);
    for (let z = Z0 + 0.8; z < Z1; z += 1.57) module(row, 0.05, z, 3.2, 1.5, 6, 2);
    for (let z = Z0 + 1.5; z <= Z1; z += 5) { posts.bb(x - 0.1, x + 0.1, FLOOR, AXIS - 0.24, z - 0.08, z + 0.08, M.GALV, 0.02); posts.bb(x - 0.2, x + 0.2, AXIS - 0.34, AXIS - 0.2, z - 0.14, z + 0.14, M.GENPAINT, 0.03); }
    posts.bb(x - 0.22, x + 0.22, AXIS - 0.7, AXIS - 0.3, Z1 + 0.2, Z1 + 0.6, M.GENPAINT, 0.05);
  }
  // ---- one panel stood in front, its layers able to come apart along its face
  const layer = (part, k) => make(part, 'core', { at: HERO.at, lean: HERO.lean, rise: k });
  const { w, l } = HERO, frame = layer('panel', 0);
  for (const s of [-1, 1]) { frame.bb(s * w / 2 - 0.11, s * w / 2 + 0.11, -0.14, 0.14, -l / 2, l / 2, SL.FRAME, 0.04); frame.bb(-w / 2, w / 2, -0.14, 0.14, s * l / 2 - 0.11, s * l / 2 + 0.11, SL.FRAME, 0.04); }
  layer('back', -1.7).bb(-w / 2 + 0.1, w / 2 - 0.1, -0.09, -0.05, -l / 2 + 0.1, l / 2 - 0.1, SL.BACK, 0.01);
  const box = layer('back', -2.4); box.bb(-0.55, 0.55, -0.38, -0.1, -l / 2 + 0.5, -l / 2 + 1.25, M.INNER, 0.07);
  const cells = layer('cells', 0);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) {
    const x = -w / 2 + 0.16 + (i + 0.5) * (w - 0.32) / 6, z = -l / 2 + 0.16 + (j + 0.5) * (l - 0.32) / 8;
    cells.bb(x - 0.36, x + 0.36, -0.025, 0.015, z - 0.36, z + 0.36, SL.HCELL, 0.012);
    for (const d of [-0.18, 0, 0.18]) cells.bb(x + d - 0.008, x + d + 0.008, 0.015, 0.024, z - 0.39, z + 0.39, SL.STRIP, 0.002);
  }
  layer('film', 0.95).bb(-w / 2 + 0.11, w / 2 - 0.11, 0.035, 0.05, -l / 2 + 0.11, l / 2 - 0.11, SL.FILM, 0.003);
  layer('glass', 1.9).bb(-w / 2 + 0.11, w / 2 - 0.11, 0.075, 0.12, -l / 2 + 0.11, l / 2 - 0.11, SL.GLASS, 0.01);
  const stand = make('panel');
  for (const x of [-1.8, 1.8]) { stand.cyl([HERO.at[0] + x, FLOOR, HERO.at[2] - 1.4], [HERO.at[0] + x, HERO.at[1] + 0.8, HERO.at[2] - 1.4], 0.11, M.GALV, 10); stand.cyl([HERO.at[0] + x, FLOOR, HERO.at[2] + 1.6], [HERO.at[0] + x, HERO.at[1] - 1.2, HERO.at[2] + 1.6], 0.11, M.GALV, 10); }
  // ---- the cables: direct current from each row, alternating current on from the inverter
  const dc = make('cable'); for (const p of DC) dc.tube(p, 0.07, M.BUS, 8);
  make('cable').tube(AC, 0.13, M.BUS, 10);
  // ---- the inverter: a cabinet on a pad, its front doors lifting away from the switching modules and capacitors
  const pad = make('inverter'); pad.bb(14.8, 20.6, FLOOR, FLOOR + 0.35, -2.2, 1.8, M.CONCRETE, 0.08);
  const c = make('inverter');
  c.bb(15.3, 20, FLOOR + 0.35, FLOOR + 3.9, -1.7, -1.5, SL.CAB, 0.05); c.bb(15.3, 20, FLOOR + 3.9, FLOOR + 4.1, -1.75, 1.25, SL.CAB, 0.06);
  for (const x of [15.3, 17.6, 19.85]) c.bb(x, x + 0.15, FLOOR + 0.35, FLOOR + 3.9, -1.5, 1.1, SL.CAB, 0.03);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const x = 15.75 + j * 0.48, y = FLOOR + 0.9 + i * 0.95; c.cyl([x, y, -0.6], [x, y + 0.6, -0.6], 0.19, M.SHAFT, 16); c.cyl([x, y + 0.6, -0.6], [x, y + 0.68, -0.6], 0.12, M.COPPER, 12); }
  for (let j = 0; j < 3; j++) { const x = 18.15 + j * 0.56; c.bb(x - 0.2, x + 0.2, FLOOR + 2.3, FLOOR + 3.4, -0.9, -0.3, M.INNER, 0.05); c.bb(x - 0.14, x + 0.14, FLOOR + 2.45, FLOOR + 2.75, -0.3, -0.2, M.COPPER, 0.02); for (let f = 0; f < 6; f++) c.bb(x - 0.22, x + 0.22, FLOOR + 0.8 + f * 0.2, FLOOR + 0.88 + f * 0.2, -1.3, -0.2, M.GALV, 0.01); }
  for (let j = 0; j < 3; j++) c.tube([[18, FLOOR + 3.55, -0.5 + j * 0.3], [19.7, FLOOR + 3.55, -0.5 + j * 0.3]], 0.07, M.COPPER, 8);
  const doors = make('inverter', 'cover', { fades: true });
  for (const x of [15.35, 17.65]) { doors.bb(x, x + 2.25, FLOOR + 0.4, FLOOR + 3.88, 1.1, 1.25, SL.CAB, 0.05); doors.bb(x + 0.3, x + 1.95, FLOOR + 0.7, FLOOR + 1.5, 1.25, 1.27, M.INNER, 0.005); doors.cyl([x + 2, FLOOR + 2, 1.32], [x + 2, FLOOR + 2.6, 1.32], 0.05, M.STEEL, 8); }
  // ---- the transformer and the line out, and the ground the plant stands on
  lineOut(make, 23, -8, [[23, -1.0, -7.3], [23, -1.4, -7.8]]);
  const g = make('ground');
  g.bb(-17, 26, FLOOR - 0.3, FLOOR - 0.01, -19, 13.5, SL.SAND, 0.1);
  for (const z of [-17.6, 12.6]) { for (let x = -16; x <= 25; x += 2.4) g.cyl([x, FLOOR, z], [x, FLOOR + 1.1, z], 0.05, M.GALV, 6); for (const y of [0.55, 1.05]) g.cyl([-16, FLOOR + y, z], [24.8, FLOOR + y, z], 0.02, M.GALV, 5); }
  return out;
}
