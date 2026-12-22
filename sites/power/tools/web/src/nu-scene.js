// A pressurised water reactor plant, in metres: the containment building cut open with its reactor vessel, core, steam
// generator, pressuriser and coolant pump, then the steam turbine set of the combined cycle plant, a cooling tower and
// the line out. Each part is its own mesh.
import { Mesh, DEG, lerp, spline, add, mul, norm, sub, cross } from '../../film/src/geom.js';
import { M, TAU, FLOOR } from '../../film/src/scene.js';
import { N, ST, steamSet } from './cc-scene.js';

export const NU = { DOME: 60, FUEL: 61, ROD: 62, UTUBE: 63, HOT: 64, COLD: 65, FEED: 66, TOWER: 67, CWATER: 68, LINER: 69 };
export const AT = [0, 1.5, 0]; // the steam turbine's shaft origin, as in the combined cycle set
export const BLD = { x: -2, r: 8.2, wall: 8.6 }; // containment: centre, outer radius, height of the straight wall
export const RPV = { x: -2.6, z: 0.4, r: 1.7, y0: -1.0, y1: 4.6 };
export const SG = { x: 2.2, z: -1.6, r: 1.35, y0: -0.4, y1: 8.8 };
export const PZR = { x: -6.6, z: -1.8 };
export const PUMP = { x: 4.0, z: 1.4 };
export const TOWER = { x: 38, z: -9, h: 19 };
const CUT0 = 30 * DEG, CUT1 = 190 * DEG; // the sector taken away on our side of the round things

const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
const round = (cx, cz) => (h, r, a) => [cx + r * Math.cos(a), h, cz + r * Math.sin(a)];

// pipes of the reactor's own water loop, core side and back
export const HOTLEG = spline([[RPV.x + 1.5, 3.3, RPV.z - 0.4], [0.2, 3.3, -0.2], [1.2, 2.4, -0.9], [SG.x - 0.3, 0.9, SG.z + 0.3], [SG.x - 0.35, 0.4, SG.z]], 8);
export const COLDLEG = spline([[SG.x + 0.35, -0.3, SG.z], [3.4, -1.2, -0.4], [PUMP.x, -0.9, PUMP.z - 0.2], [2.6, -1.7, 2.2], [0.4, -1.8, 2.2], [-0.8, -0.2, 1.6], [RPV.x + 1.55, 1.9, RPV.z + 0.3]], 8);
export const STEAM = spline([[SG.x, SG.y1 + 0.2, SG.z], [SG.x + 0.7, SG.y1 + 1.0, SG.z], [6.4, SG.y1 + 0.5, -1.7], [9.6, 8.0, -1.6], [13, 6.6, -1.5], [17, 6.0, -1.4], [19, 4.6, -1.15], [AT[0] + ST.inlet[0], AT[1] + ST.inlet[1], AT[2] + ST.inlet[2]]], 8);
export const FEED = spline([[AT[0] + 22.8, -2.0, 3.0], [21.5, -2.45, 3.6], [19, -2.45, 4.0], [12, -2.45, 4.0], [8, -2.45, 3.4], [5.2, -2.0, 1.0], [SG.x + 1.9, 2.0, -0.9], [SG.x + 1.2, 2.6, SG.z]], 8);
export const COOL_OUT = spline([[AT[0] + 26.4, FLOOR + 0.35, -0.7], [29, FLOOR + 0.35, -1.6], [31, FLOOR + 0.35, -5.6], [TOWER.x - 5.6, FLOOR + 0.35, TOWER.z + 2.6], [TOWER.x - 4.4, FLOOR + 1.6, TOWER.z + 1.2]], 8);
export const COOL_BACK = spline([[TOWER.x - 3.6, FLOOR + 0.35, TOWER.z + 4.4], [32, FLOOR + 0.35, -2.2], [29.5, FLOOR + 0.35, 0.9], [AT[0] + 26.4, FLOOR + 0.35, 0.7]], 8);

export function buildNuclear() {
  const out = [], make = (part, layer = 'core', more = {}) => { const mesh = new Mesh(); out.push({ part, layer, sector: -1, mesh, ...more }); return mesh; };

  // ---- the floor slab of the reactor building and its cut wall ring, then the dome on top, which lifts away
  {
    const b = make('contain', 'core'), f = round(BLD.x, 0), ro = BLD.r, ri = ro - 0.55, a0 = CUT1, a1 = CUT0 + TAU;
    b.lathe([[FLOOR, 0], [FLOOR, ro + 0.5], [FLOOR + 0.35, ro + 0.5], [FLOOR + 0.35, 0]], 0, TAU, M.CONCRETE, -1, 96, f);
    b.lathe([[FLOOR, ri], [BLD.wall, ri], [BLD.wall, ro], [FLOOR, ro]], a0, a1, [NU.LINER, -1, NU.DOME, NU.DOME], M.CUT, 128, f);
    for (const y of [1.2, 4.8]) b.lathe([[y - 0.12, ro], [y - 0.12, ro + 0.14], [y + 0.12, ro + 0.14], [y + 0.12, ro]], a0, a1, NU.DOME, M.CUT, 128, f);
    const d = make('contain', 'case'), prof = (r, t0, t1) => range(t0, t1, 14).map((t) => [BLD.wall + r * 0.72 * Math.sin(t), r * Math.cos(t)]);
    d.lathe([...prof(ro, 0, 90 * DEG), ...prof(ri, 90 * DEG, 0)], a0, a1, [...Array(15).fill(NU.DOME), ...Array(15).fill(NU.LINER)], M.CUT, 128, f);
    d.lathe([[BLD.wall - 0.15, ro], [BLD.wall - 0.15, ro + 0.22], [BLD.wall + 0.3, ro + 0.22], [BLD.wall + 0.3, ro]], a0, a1, NU.DOME, M.CUT, 128, f);
  }
  // ---- the reactor vessel: a thick steel pot with a domed bottom and bolted head; the front of it opens
  {
    const f = round(RPV.x, RPV.z), R = RPV.r, Ri = R - 0.22, { y0, y1 } = RPV;
    const bottom = (r) => range(90 * DEG, 0, 8).map((t) => [y0 - r * 0.6 * Math.sin(t), r * Math.cos(t)]);
    const top = (r) => range(0, 90 * DEG, 8).map((t) => [y1 + r * 0.55 * Math.sin(t), r * Math.cos(t)]);
    const shell = [...bottom(R), ...top(R), ...top(Ri).reverse(), ...bottom(Ri).reverse()];
    const fix = make('rpv', 'core'), cov = make('rpv', 'cover');
    fix.lathe(shell, CUT1, CUT0 + TAU, shell.map((_, i) => (i < 17 ? N.STPAINT : M.INNER)), M.CUT, 96, f);
    cov.lathe(shell, CUT0, CUT1, shell.map((_, i) => (i < 17 ? N.STPAINT : M.INNER)), M.CUT, 96, f);
    fix.lathe([[y1 - 0.15, R], [y1 - 0.15, R + 0.22], [y1 + 0.2, R + 0.22], [y1 + 0.2, R]], CUT1, CUT0 + TAU, M.STEEL, M.CUT, 96, f);
    cov.lathe([[y1 - 0.15, R], [y1 - 0.15, R + 0.22], [y1 + 0.2, R + 0.22], [y1 + 0.2, R]], CUT0, CUT1, M.STEEL, M.CUT, 96, f);
    for (let i = 0; i < 28; i++) { const a = (i + 0.5) / 28 * TAU; if (a > CUT0 && a < CUT1) continue; fix.cyl(f(y1 + 0.2, R + 0.11, a), f(y1 + 0.42, R + 0.11, a), 0.06, M.STEEL, 8); }
    // barrel that keeps the returning water outside the core until it reaches the bottom
    fix.lathe([[y0 + 0.2, 1.12], [y1 - 0.7, 1.12], [y1 - 0.7, 1.18], [y0 + 0.2, 1.18]], CUT1 - 20 * DEG, CUT0 + 20 * DEG + TAU, M.STEEL, M.CUT, 72, f);
    for (const x of [-1.15, 1.15]) make('rpv').bb(RPV.x + x - 0.25, RPV.x + x + 0.25, FLOOR + 0.3, y0 + 0.1, RPV.z - 1.4, RPV.z + 0.2, M.CONCRETE, 0.04);
  }
  // ---- the core: square bundles of fuel rods, and the control rods that hang above them
  {
    const core = make('core'), rods = make('rods'), s = 0.34;
    core.lathe([[-0.45, 0], [-0.45, 1.1], [-0.32, 1.1], [-0.32, 0]], 0, TAU, M.STEEL, -1, 48, round(RPV.x, RPV.z));
    for (let i = -3; i <= 3; i++) for (let k = -3; k <= 3; k++) {
      const x = i * s, z = k * s; if (Math.hypot(x, z) > 1.02) continue;
      for (const dx of [-0.085, 0.085]) for (const dz of [-0.085, 0.085]) core.cyl([RPV.x + x + dx, -0.3, RPV.z + z + dz], [RPV.x + x + dx, 2.2, RPV.z + z + dz], 0.052, NU.FUEL, 6);
      for (const y of [-0.2, 0.95, 2.12]) core.bb(RPV.x + x - 0.15, RPV.x + x + 0.15, y - 0.025, y + 0.025, RPV.z + z - 0.15, RPV.z + z + 0.15, M.STEEL, 0.008);
      if ((i + k) % 2 === 0) { rods.cyl([RPV.x + x, 2.55, RPV.z + z], [RPV.x + x, 4.55, RPV.z + z], 0.035, NU.ROD, 8); rods.cyl([RPV.x + x, 5.35, RPV.z + z], [RPV.x + x, 6.4, RPV.z + z], 0.06, M.STEEL, 8); }
    }
    rods.lathe([[4.45, 0], [4.45, 0.95], [4.6, 0.95], [4.6, 0]], 0, TAU, NU.ROD, -1, 48, round(RPV.x, RPV.z));
  }
  // ---- the steam generator: a tall shell with a bundle of upside-down U tubes inside, narrow below and wide on top
  {
    const f = round(SG.x, SG.z), R = SG.r, { y0, y1 } = SG;
    const outline = [[y0, 0], [y0 - 0.02, 0.5], [y0 + 0.25, R * 0.82], [y0 + 0.6, R], [5.0, R], [5.7, R + 0.35], [y1 - 0.7, R + 0.35], [y1 - 0.2, R * 0.85], [y1, 0.35], [y1, 0]];
    const inner = outline.map(([h, r]) => [h, Math.max(0, r - 0.14)]).reverse();
    const shell = [...outline, ...inner], mats = shell.map((_, i) => (i < outline.length ? N.STPAINT : M.INNER));
    const fix = make('sg', 'core'), cov = make('sg', 'cover');
    fix.lathe(shell, CUT1, CUT0 + TAU, mats, M.CUT, 80, f); cov.lathe(shell, CUT0, CUT1, mats, M.CUT, 80, f);
    fix.lathe([[0.55, 0], [0.55, R - 0.16], [0.75, R - 0.16], [0.75, 0]], 0, TAU, M.STEEL, -1, 48, f);
    for (let j = 0; j < 7; j++) for (const dz of [-0.6, -0.3, 0, 0.3, 0.6]) {
      const w = 0.16 + j * 0.12, top = 3.9 + j * 0.24;
      if (Math.hypot(w, dz) > R - 0.2) continue;
      const arc = range(Math.PI, 0, 10).map((t) => [SG.x + w * Math.cos(t), top + w * 0.7 * Math.sin(t), SG.z + dz]);
      fix.tube([[SG.x - w, 0.75, SG.z + dz], ...arc, [SG.x + w, 0.75, SG.z + dz]], 0.036, NU.UTUBE, 6, false);
    }
    for (const y of [1.9, 3.2]) fix.lathe([[y, R - 0.2], [y, R - 0.14], [y + 0.07, R - 0.14], [y + 0.07, R - 0.2]], CUT1, CUT0 + TAU, M.STEEL, M.CUT, 64, f);
    for (const a of [0, 120 * DEG, 240 * DEG]) fix.cyl(f(FLOOR + 0.3, R * 0.8, a), f(y0 + 0.45, R * 0.85, a), 0.16, M.STEEL, 10);
  }
  // ---- the pressuriser, the coolant pump and the loop pipes
  {
    const z = make('pzr'), f = round(PZR.x, PZR.z);
    z.lathe([[0.6, 0], [0.7, 0.6], [1.0, 0.75], [5.4, 0.75], [5.75, 0.6], [5.9, 0]], 0, TAU, N.STPAINT, -1, 48, f);
    for (const y of [1.6, 3.1, 4.6]) z.lathe([[y - 0.06, 0.75], [y - 0.06, 0.8], [y + 0.06, 0.8], [y + 0.06, 0.75]], 0, TAU, M.STEEL, -1, 48, f);
    for (const a of [30 * DEG, 150 * DEG, 270 * DEG]) z.cyl(f(FLOOR + 0.3, 0.55, a), f(0.9, 0.55, a), 0.1, M.STEEL, 8);
    z.tube(spline([[PZR.x, 0.7, PZR.z], [-6.0, 0.3, -2.0], [-4.4, 1.2, -1.6], [RPV.x - 1.2, 2.9, RPV.z - 1.1]], 6), 0.16, NU.HOT, 10);
    const p = make('pump1'), g = round(PUMP.x, PUMP.z);
    p.lathe([[-1.35, 0], [-1.35, 0.62], [-0.55, 0.78], [-0.1, 0.62], [0.05, 0.3], [0.4, 0.3], [0.45, 0.55], [2.1, 0.55], [2.25, 0.4], [2.5, 0.4], [2.5, 0]], 0, TAU, [M.STEEL, N.STPAINT, N.STPAINT, N.STPAINT, M.STEEL, M.STEEL, M.GENPAINT, M.GENPAINT, M.GENPAINT, M.GENPAINT, M.GENPAINT], -1, 48, g);
    for (const y of [0.8, 1.2, 1.6]) p.lathe([[y - 0.05, 0.55], [y - 0.05, 0.65], [y + 0.05, 0.65], [y + 0.05, 0.55]], 0, TAU, M.GENPAINT, -1, 48, g);
    const l = make('loop1');
    l.tube(HOTLEG, 0.36, NU.HOT, 16); l.tube(COLDLEG, 0.34, NU.COLD, 16);
    const s = make('steam');
    s.tube(STEAM, 0.3, N.LAG, 16);
    for (const [x, y] of [[9.6, 7.7], [13.4, 6.25]]) s.bb(x - 0.1, x + 0.1, FLOOR, y, -1.75, -1.5, M.STEEL, 0.02);
    const w = make('water');
    w.tube(FEED, 0.17, NU.FEED, 12);
    const h = round(AT[0] + 22.8 - 3.6, 4.0);
    w.lathe([[FLOOR, 0], [FLOOR, 0.45], [-2.45, 0.45], [-2.4, 0.3], [-1.6, 0.3], [-1.55, 0]], 0, TAU, [M.STEEL, M.STEEL, N.WATER, N.WATER, M.GENPAINT, M.GENPAINT], -1, 32, h);
  }

  steamSet(make, AT);

  // ---- the cooling water pipes and the tower: a waisted concrete shell standing on a ring of legs
  {
    const p = make('cool');
    p.tube(COOL_OUT, 0.36, NU.CWATER, 14); p.tube(COOL_BACK, 0.36, NU.CWATER, 14);
    const t = make('tower'), f = round(TOWER.x, TOWER.z), H = TOWER.h;
    const rad = (y) => { const k = (y - 12) / 8.6; return 3.9 * Math.sqrt(1 + k * k * 1.15); };
    const ys = range(0.2, H, 26), outer = ys.map((y) => [y, rad(y)]), inner = ys.map((y) => [y, rad(y) - 0.22]).reverse();
    t.lathe([...outer, ...inner], 0, TAU, [...outer.map(() => NU.TOWER), ...inner.map(() => NU.LINER)], -1, 96, f);
    t.lathe([[H - 0.15, rad(H) - 0.02], [H - 0.15, rad(H) + 0.18], [H + 0.15, rad(H) + 0.18], [H + 0.15, rad(H) - 0.2]], 0, TAU, NU.TOWER, -1, 96, f);
    for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, b = (i + 0.5) / 28 * TAU; for (const c of [a, (i + 1) / 28 * TAU]) t.cyl(f(FLOOR, rad(0.2) + 0.35, c), f(0.3, rad(0.3) - 0.1, b), 0.13, M.CONCRETE, 8); }
    t.lathe([[FLOOR, 0], [FLOOR, rad(0.2) + 0.9], [FLOOR + 0.45, rad(0.2) + 0.9], [FLOOR + 0.45, rad(0.2) + 0.5], [FLOOR + 0.12, rad(0.2) + 0.5], [FLOOR + 0.12, 0]], 0, TAU, [M.CONCRETE, M.CONCRETE, M.CONCRETE, M.CONCRETE, NU.CWATER, NU.CWATER], -1, 96, f);
  }
  lineOut(make, 14.2, -7.2, [[AT[0] + 14.2, -1.2, -1.72], [14.2, -1.9, -3.5], [14.2, -1.2, -6.4]]);
  return out;
}

// A transformer standing at (x, z), fed by the cables along `bus`, and a pylon behind it carrying the wires away.
export function lineOut(make, x, z, bus) {
  // ---- the transformer beside the generator, and a pylon carrying the wires away
  {
    const g = make('grid');
    g.bb(x - 1.5, x + 1.5, FLOOR, FLOOR + 0.25, z - 1.2, z + 1.2, M.CONCRETE, 0.04);
    g.bb(x - 1.0, x + 1.0, FLOOR + 0.25, 0.3, z - 0.7, z + 0.7, M.GENPAINT, 0.08);
    for (let i = -5; i <= 5; i++) for (const s of [-1, 1]) g.bb(x + i * 0.16 - 0.025, x + i * 0.16 + 0.025, FLOOR + 0.5, -0.1, z + s * 0.72, z + s * 0.98, M.GENPAINT, 0.01);
    for (const dx of [-0.6, 0, 0.6]) { g.cyl([x + dx, 0.3, z], [x + dx, 1.5, z], 0.07, M.INNER, 10); for (let y = 0.55; y < 1.4; y += 0.17) g.cyl([x + dx, y, z], [x + dx, y + 0.06, z], 0.17, M.INNER, 12); g.tube(spline([[x + dx, 1.5, z], [x + dx * 2, 4.6, z - 3.5], [x + dx * 3.2, 9.4, z - 7.6]], 8), 0.035, M.STEEL, 6); }
    g.tube(spline(bus, 6), 0.12, M.BUS, 10);
    const q = make('grid'), pz = z - 8, top = 12.5, w = (y) => lerp(1.5, 0.35, (y - FLOOR) / (top - FLOOR));
    const leg = (sx, sz, y) => [x + sx * w(y), y, pz + sz * w(y)];
    const levels = range(FLOOR, top, 7), corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const [sx, sz] of corners) q.cyl(leg(sx, sz, FLOOR), leg(sx, sz, top), 0.06, M.GALV, 8);
    levels.forEach((y, i) => corners.forEach(([sx, sz], k) => { const [nx, nz] = corners[(k + 1) % 4]; q.cyl(leg(sx, sz, y), leg(nx, nz, y), 0.03, M.GALV, 6); if (i) q.cyl(leg(sx, sz, levels[i - 1]), leg(nx, nz, y), 0.022, M.GALV, 6); }));
    for (const [y, half] of [[9.4, 3.0], [11.2, 2.2]]) { q.cyl([x - half, y, pz], [x + half, y, pz], 0.06, M.GALV, 8); for (const s of [-1, 1]) q.cyl([x + s * half, y, pz], [x + s * half, y - 0.6, pz], 0.05, M.INNER, 8); }
    for (const dx of [-2.2, 0, 2.2]) q.tube(spline([[x + dx, 8.8, pz], [x + dx * 1.1, 7.6, pz - 7], [x + dx * 1.2, 8.6, pz - 15]], 8), 0.03, M.STEEL, 6);
  }
}
