// What a combined cycle plant adds to the gas turbine, in metres on the same axes: the heat recovery boiler on the
// exhaust, its steam drums and stack, and beside it the steam turbine with its generator, condenser and pump.
// Each part is built as its own mesh, so nothing has to be sorted afterwards.
import { Mesh, DEG, pol, lerp, spline, add, mul, norm, sub, cross } from '../../film/src/geom.js';
import { M, TAU, C0, C1, FLOOR } from '../../film/src/scene.js';

// materials this plant adds
export const N = { TUBEHOT: 40, TUBEWARM: 41, TUBE: 42, LAG: 43, WATER: 44, BRASS: 45, STBLADE: 46, STVANE: 47, STPAINT: 48, LINEHOT: 49 };

// how those materials look: [colour, metalness, roughness]. The nuclear page's steam side uses them too.
export const PLANT_LOOK = {
  [N.TUBEHOT]: [0x8a6a58, 0.85, 0.42], [N.TUBEWARM]: [0x7d7772, 0.85, 0.42], [N.TUBE]: [0x6c7681, 0.85, 0.42], [N.LAG]: [0xd3d8dd, 0.5, 0.46],
  [N.WATER]: [0x2f77b5, 0.4, 0.4], [N.BRASS]: [0xb59a5a, 1, 0.34], [N.STBLADE]: [0xcfd8e2, 1, 0.26], [N.STVANE]: [0x8793a3, 1, 0.4],
  [N.STPAINT]: [0x596a80, 0.55, 0.42], [N.LINEHOT]: [0x70503f, 0.75, 0.5],
};
export const HR = { x0: 13.5, x1: 25.5, y0: -2.3, y1: 9.6, z: 3, open: 7.3 }; // the boiler casing; open: how high the cut goes
export const MODS = [[14.5, N.TUBEHOT], [15.7, N.TUBEHOT], [17.3, N.TUBEWARM], [18.5, N.TUBEWARM], [19.7, N.TUBEWARM], [21.5, N.TUBE], [22.7, N.TUBE], [23.9, N.TUBE]];
export const TUBE = { y0: -1.7, y1: 8.3, z: 2.55, gap: 0.3, row: 0.27 };
export const CHIM = { x: 28.3, r: 1.6, y1: 21, open: 11.5 };
// the steam turbine and its generator are built round their own shaft and set down here
export const ST = { at: [5, 1.5, 7.6], inlet: pol(19.0, 1.05, -50 * DEG), hp: [18.7, 20.7], lp: [21.3, 24.3], mid: 22.8 };
const stw = (p) => add(p, ST.at);
export const CROSS = [pol(20.3, 1.1, -35 * DEG), pol(20.3, 1.9, -35 * DEG), pol(20.75, 2.4, -35 * DEG), pol(22.3, 2.45, -35 * DEG), pol(22.8, 2.3, -35 * DEG), pol(22.8, 1.74, -35 * DEG)];
export const STEAM_PIPE = spline([[14.9, 9.98, 2.4], [14.9, 10.3, 3.3], [15.3, 9.0, 3.75], [16.5, 8.4, 3.75], [22.4, 8.4, 3.75], [23.5, 7.7, 4.2], [24.0, 4.6, 5.6], [24.0, 3.2, 6.25], stw(ST.inlet)], 6);
export const PUMP = [25.4, 10.0];
export const WATER_PIPE = spline([[26.9, -2.5, 9.15], [26.6, -2.45, 9.8], [PUMP[0], -2.45, PUMP[1]], [25.0, -2.45, 9.4], [25.0, -2.45, 5.0], [24.5, -2.45, 4.3], [23.9, -2.3, 3.6], [23.9, -1.85, 2.9]], 6);

const inCut = (th) => { const t = ((th - C0) % TAU + TAU) % TAU; return t < C1 - C0; };
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));

// a flat sheet with thickness t, from four corners in order; its rim can take another colour
function plate(me, a, b, c, d, t, m, rim = m) {
  const n = norm(cross(sub(b, a), sub(d, a))), o = mul(n, t), P = [a, b, c, d], Q = P.map((p) => add(p, o));
  const mid = mul(add(add(a, b), add(c, d)), 0.25);
  me.quad(a, b, c, d, mul(n, -1), m); me.quad(Q[0], Q[1], Q[2], Q[3], n, m);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4; let e = norm(cross(sub(P[j], P[i]), n));
    const out = sub(mul(add(P[i], P[j]), 0.5), mid);
    if (e[0] * out[0] + e[1] * out[1] + e[2] * out[2] < 0) e = mul(e, -1);
    me.quad(P[i], P[j], Q[j], Q[i], e, rim);
  }
}
function rail(me, a, b) {
  const n = Math.max(1, Math.round(Math.hypot(...sub(b, a)) / 1.2));
  for (let i = 0; i <= n; i++) { const p = add(a, mul(sub(b, a), i / n)); me.cyl(p, add(p, [0, 1.05, 0]), 0.022, M.YELLOW, 8); }
  for (const h of [0.55, 1.05]) me.cyl(add(a, [0, h, 0]), add(b, [0, h, 0]), 0.022, M.YELLOW, 8);
}
// a drum lying across the boiler roof, with rounded ends
function drum(me, cx, cy, r, half, m) {
  const f = (z, rr, t) => [cx + rr * Math.sin(t), cy + rr * Math.cos(t), z], e = r * 0.42;
  me.lathe([[-half, 0], [-half, r * 0.62], [-half + e * 0.4, r * 0.9], [-half + e, r], [half - e, r], [half - e * 0.4, r * 0.9], [half, r * 0.62], [half, 0]], 0, TAU, m, -1, 56, f);
  for (const z of range(-half + e + 0.3, half - e - 0.3, 4)) me.lathe([[z - 0.05, r], [z - 0.05, r + 0.025], [z + 0.05, r + 0.025], [z + 0.05, r]], 0, TAU, M.STEEL, -1, 56, f);
  for (const z of [-half * 0.62, half * 0.62]) me.bb(cx - r * 0.7, cx + r * 0.7, HR.y1 + 0.1, cy - r * 0.6, z - 0.1, z + 0.1, M.STEEL, 0.02);
}

// Returns [{ part, layer, at?, spin?, mesh }] in the same shape the stage takes pieces in.
export function buildPlant() {
  const out = [], make = (part, layer = 'core', more = {}) => { const mesh = new Mesh(); out.push({ part, layer, sector: -1, mesh, ...more }); return mesh; };
  const H = HR, t = 0.12;

  // ---- the boiler casing, cut open on our side, and the duct that widens into it
  {
    const c = make('hrsg', 'case');
    // a wall across the end of the diffuser with a round hole for it
    for (let i = 0; i < 48; i++) {
      const a = i / 48 * TAU, b = (i + 1) / 48 * TAU, sq = (q) => { const k = 2.3 / Math.max(Math.abs(Math.cos(q)), Math.abs(Math.sin(q))); return [k * Math.cos(q), k * Math.sin(q)]; };
      for (const [x, n] of [[9.5, [-1, 0, 0]], [9.58, [1, 0, 0]]]) c.quad([x, 2.17 * Math.cos(a), 2.17 * Math.sin(a)], [x, 2.17 * Math.cos(b), 2.17 * Math.sin(b)], [x, ...sq(b)], [x, ...sq(a)], n, M.CLAD);
    }
    plate(c, [9.5, 2.3, -2.3], [9.5, 2.3, 2.3], [H.x0, H.y1, H.z], [H.x0, H.y1, -H.z], t, M.CLAD, M.CUT); // duct roof
    plate(c, [9.5, -2.3, -2.3], [9.5, -2.3, 2.3], [H.x0, H.y0, H.z], [H.x0, H.y0, -H.z], -t, M.CLAD, M.CUT); // duct floor
    plate(c, [9.5, -2.3, -2.3], [9.5, 2.3, -2.3], [H.x0, H.y1, -H.z], [H.x0, H.y0, -H.z], t, M.LINEHOT, M.CLAD); // duct back
    for (const z of [-2.1, 2.1]) c.bb(11.4, 11.6, FLOOR, -2.3 - t, z - 0.1, z + 0.1, M.STEEL, 0.015);
    c.bb(H.x0, H.x1, H.y0, H.y1, -H.z - t, -H.z, M.CLAD, 0.02); // back wall
    c.bb(H.x0, 16.8, H.y0, H.y1, -H.z, -H.z + 0.04, N.LINEHOT, 0.004); c.bb(16.8, H.x1, H.y0, H.y1, -H.z, -H.z + 0.04, M.INNER, 0.004);
    c.bb(H.x0 - t, H.x1 + t, H.y1, H.y1 + t, -H.z - t, H.z + t, M.CLAD, 0.02); // roof
    c.bb(H.x0, H.x1, H.y0 - t, H.y0, -H.z, H.z, M.CLAD, 0.02); // floor
    c.bb(H.x0 - t, H.x1 + t, H.open, H.y1, H.z, H.z + t, M.CLAD, 0.02); // what is left of the front wall
    c.bb(H.x0 - t, H.x1 + t, H.open - 0.04, H.open, H.z, H.z + t + 0.012, M.CUT, 0.004);
    c.bb(H.x0, H.x1, H.y0 - t, H.y0, H.z, H.z + 0.014, M.CUT, 0.004);
    // far end wall, with the way out to the stack
    c.bb(H.x1, H.x1 + t, H.y0, 0.4, -H.z, H.z, M.CLAD, 0.02); c.bb(H.x1, H.x1 + t, 6, H.y1, -H.z, H.z, M.CLAD, 0.02);
    c.bb(H.x1, H.x1 + t, 0.4, 6, -H.z, -1.4, M.CLAD, 0.02); c.bb(H.x1, H.x1 + t, 0.4, 6, 1.4, H.z, M.CLAD, 0.02);
    c.bb(H.x1, H.x1 + t, H.y0, H.open, H.z, H.z + 0.014, M.CUT, 0.004);
    // the frame that holds it up: columns behind and at the corners, beams over the roof
    for (const x of [14.6, 17.1, 19.5, 21.9, 24.4]) { c.bb(x - 0.1, x + 0.1, FLOOR, H.y1 + 0.32, -H.z - t - 0.24, -H.z - t, M.STEEL, 0.015); c.bb(x - 0.1, x + 0.1, H.y1 + t, H.y1 + t + 0.2, -H.z - 0.3, H.z + 0.3, M.STEEL, 0.015); }
    for (const x of [H.x0 - t - 0.2, H.x1 + t]) c.bb(x, x + 0.2, FLOOR, H.y1, H.z + t - 0.2, H.z + t, M.STEEL, 0.015);
    rail(c, [H.x0, H.y1 + t, H.z], [H.x1, H.y1 + t, H.z]); rail(c, [H.x0, H.y1 + t, -H.z], [H.x1, H.y1 + t, -H.z]);
    rail(c, [H.x1, H.y1 + t, -H.z], [H.x1, H.y1 + t, H.z]);
  }
  // ---- the tubes: eight hanging bundles, hottest first, each with a header pipe above and below
  {
    const b = make('hrsg');
    for (const [xm, m] of MODS) {
      for (let r = -1; r <= 1; r++) for (let z = -TUBE.z; z <= TUBE.z + 0.01; z += TUBE.gap) b.cyl([xm + r * TUBE.row, TUBE.y0, z], [xm + r * TUBE.row, TUBE.y1, z], 0.055, m, 7);
      for (const y of [TUBE.y0 - 0.14, TUBE.y1 + 0.14]) b.cyl([xm, y, -2.8], [xm, y, 2.8], 0.2, m, 14);
    }
    b.bb(13.2, 30.6, FLOOR, -2.6, -4.4, 4.7, M.CONCRETE, 0.05);
  }
  // ---- steam drums on the roof, and the pipes that rise into them
  {
    const d = make('drum');
    drum(d, 18.5, 11.05, 0.8, 3.3, N.LAG); drum(d, 22.7, 10.75, 0.55, 2.6, N.LAG);
    for (const [cx, cy, r, xs, zs] of [[18.5, 11.05, 0.8, [17.3, 18.5, 19.7], [-2, -1, 0, 1, 2]], [22.7, 10.75, 0.55, [21.5, 22.7, 23.9], [-1.6, 0, 1.6]]]) {
      for (const xm of xs) for (const z of zs) { const top = [cx + (xm - cx) * 0.35, cy - r * 0.9, z]; d.tube([[xm, TUBE.y1 + 0.3, z], [xm, HR.y1 + 0.25, z], top], 0.07, M.STEEL, 8); }
      for (const z of [-0.9, 0.9]) { d.cyl([cx, cy + r - 0.05, z], [cx, cy + r + 0.45, z], 0.07, M.STEEL, 8); d.cyl([cx, cy + r + 0.45, z], [cx, cy + r + 0.75, z], 0.12, M.YELLOW, 10); }
    }
  }
  // ---- the steam pipe: a collecting pipe on the roof, then along the wall and down to the turbine
  {
    const s = make('steam');
    s.cyl([14.9, 9.98, -2.4], [14.9, 9.98, 2.4], 0.24, N.LAG, 16);
    for (const xm of [14.5, 15.7]) for (const z of [-2, 0, 2]) s.tube([[xm, TUBE.y1 + 0.3, z], [xm, 9.5, z], [14.9, 9.9, z]], 0.07, M.STEEL, 8);
    s.tube(STEAM_PIPE, 0.24, N.LAG, 14);
    for (const x of [17.5, 19.5, 21.5]) s.bb(x - 0.06, x + 0.06, 8.0, 8.8, H.z + t, 4.02, M.STEEL, 0.01);
    // stop valve where the pipe meets the turbine
    const v = STEAM_PIPE[STEAM_PIPE.length - 5], w = STEAM_PIPE[STEAM_PIPE.length - 3];
    s.cyl(v, w, 0.36, M.STEEL, 16); s.cyl(add(v, [0, 0, 0]), add(v, [0.75, 0.1, 0]), 0.09, M.STEEL, 8); s.cyl(add(v, [0.75, 0.1, 0]), add(v, [1.0, 0.13, 0]), 0.2, M.YELLOW, 12);
  }
  // ---- the stack: round, cut open low down on our side, with a platform for the instruments
  {
    const s = make('stack'), C = CHIM, f = (h, r, a) => [C.x + r * Math.cos(a), h, r * Math.sin(a)], a0 = 205 * DEG, a1 = 430 * DEG, ri = C.r - 0.06;
    s.lathe([[FLOOR, ri], [C.open, ri], [C.open, C.r], [FLOOR, C.r]], a0, a1, [M.INNER, -1, M.CLAD, M.CLAD], M.CUT, 96, f);
    s.lathe([[C.open, ri], [C.y1, ri], [C.y1, C.r], [C.open, C.r]], 0, TAU, [M.INNER, M.CLAD, M.CLAD, M.CUT], -1, 96, f);
    for (const y of [5.6, C.open, 16.4, C.y1 - 0.1]) s.lathe([[y - 0.08, C.r], [y - 0.08, C.r + 0.12], [y + 0.08, C.r + 0.12], [y + 0.08, C.r]], y < C.open ? a0 : 0, y < C.open ? a1 : TAU, M.STEEL, M.CUT, 96, f);
    s.lathe([[16.48, C.r], [16.48, C.r + 0.95], [16.54, C.r + 0.95], [16.54, C.r]], 0, TAU, M.GALV, -1, 64, f);
    for (let i = 0; i < 14; i++) s.cyl(f(16.54, C.r + 0.9, i / 14 * TAU), f(17.6, C.r + 0.9, i / 14 * TAU), 0.022, M.YELLOW, 8);
    for (const h of [17.1, 17.6]) s.tube(range(0, TAU, 48).map((a) => f(h, C.r + 0.9, a)), 0.022, M.YELLOW, 8, false);
    for (const a of [318 * DEG, 332 * DEG]) s.cyl(f(FLOOR, C.r + 0.3, a), f(17.4, C.r + 0.3, a), 0.03, M.YELLOW, 8);
    for (let y = FLOOR + 0.3; y < 16.5; y += 0.3) s.cyl(f(y, C.r + 0.3, 318 * DEG), f(y, C.r + 0.3, 332 * DEG), 0.018, M.YELLOW, 6);
    // the short duct from the boiler
    s.bb(H.x1 + t, 27.1, 6, 6 + t, -1.4, 1.4, M.CLAD, 0.02); s.bb(H.x1 + t, 27.1, 0.4 - t, 0.4, -1.4, 1.4, M.CLAD, 0.02); s.bb(H.x1 + t, 27.2, 0.4, 6, -1.4 - t, -1.4, M.CLAD, 0.02);
    s.bb(H.x1 + t, 27.1, 6, 6 + t, 1.4, 1.414, M.CUT, 0.004); s.bb(H.x1 + t, 27.1, 0.4 - t, 0.4, 1.4, 1.414, M.CUT, 0.004);
  }

  steamSet(make, ST.at);
  // ---- the pump and the pipe that take the water back to the boiler
  {
    const p = make('water');
    p.tube(WATER_PIPE, 0.13, N.WATER, 12);
    const f = (h, r, a) => [PUMP[0] + r * Math.cos(a), h, PUMP[1] + r * Math.sin(a)];
    p.lathe([[-2.6, 0], [-2.6, 0.42], [-2.2, 0.42], [-2.15, 0.26], [-1.95, 0.26], [-1.95, 0.34], [-1.0, 0.34], [-0.95, 0.24], [-0.85, 0.24], [-0.85, 0]], 0, TAU, [M.STEEL, N.WATER, N.WATER, M.STEEL, M.STEEL, M.GENPAINT, M.GENPAINT, M.GENPAINT, M.GENPAINT, M.GENPAINT], -1, 40, f);
  }
  return out;
}

// The steam turbine, its generator, the concrete table and the condenser under it, set down with the shaft origin at
// `at`. The nuclear plant uses the same set.
export function steamSet(make, at) {
  const FL = FLOOR - at[1];
  // ---- the steam turbine, round its own shaft: a small high pressure section, then a large low pressure one that the
  // steam enters in the middle and leaves at both ends. The cover lifts off like the gas turbine's.
  {
    const fix = make('st', 'core', { at }), cov = make('st', 'cover', { at }), rot = make('st', 'rotor', { at });
    const casing = (pts, m, seg = 120) => { fix.lathe(pts, C1, C0 + TAU, m, M.CUT, seg); cov.lathe(pts, C0, C1, m, M.CUT, seg); };
    rot.lathe([[17.0, 0], [17.0, 0.26], [18.6, 0.26], [18.7, 0.5], [20.7, 0.5], [20.8, 0.3], [21.2, 0.3], [21.3, 0.55], [24.3, 0.55], [24.4, 0.28], [24.95, 0.28], [24.95, 0]], 0, TAU, M.SHAFT, -1, 96);
    for (let i = 0; i < 12; i++) { const p = pol(17.62, 0.36, i / 12 * TAU); rot.cyl(p, add(p, [0.3, 0, 0]), 0.03, M.STEEL, 8); }
    rot.lathe([[17.6, 0.26], [17.6, 0.44], [17.94, 0.44], [17.94, 0.26]], 0, TAU, M.SHAFT, -1, 64);
    // rows: [x, hub, tip, blades, which way the steam goes]
    const rows = [];
    for (let i = 0; i < 6; i++) rows.push([18.98 + i * 0.3, 0.5, lerp(0.68, 0.98, i / 5), 46, 1]);
    for (const d of [-1, 1]) [[0.3, 0.95, 44], [0.72, 1.22, 40], [1.2, 1.55, 34]].forEach(([dx, tip, nb]) => rows.push([ST.mid + d * dx, 0.55, tip, nb, d]));
    for (const [x, hub, tip, nb, d] of rows) {
      const ch = (tip - hub) * 0.34 + 0.07;
      for (let k = 0; k < nb; k++) rot.blade(x, hub - 0.01, tip - 0.012, k / nb * TAU, (f) => ({ chord: ch, thick: lerp(0.16, 0.07, f), stag: -d * lerp(14, 46, f) * DEG, camb: d * lerp(0.15, 0.06, f) }), N.STBLADE, { nr: 4, nc: 8 });
      const xv = x - d * (ch * 0.55 + 0.05), nv = nb + 4;
      for (let k = 0; k < nv; k++) { const th = (k + 0.5) / nv * TAU; if (!inCut(th)) fix.blade(xv, hub + 0.03, tip + 0.03, th, () => ({ chord: ch * 0.8, thick: 0.14, stag: d * 40 * DEG, camb: -d * 0.12 }), N.STVANE, { nr: 3, nc: 7, tip: false }); }
    }
    // casings: bore inside, flanged shell outside
    casing([[18.7, 0.72], [19.4, 0.8], [20.1, 0.92], [20.7, 1.02], [20.7, 1.34], [20.54, 1.34], [20.54, 1.22], [19.7, 1.12], [18.86, 1.02], [18.86, 1.14], [18.7, 1.14]], [M.INNER, M.INNER, M.INNER, N.STPAINT, N.STPAINT, N.STPAINT, N.STPAINT, N.STPAINT, N.STPAINT, N.STPAINT, N.STPAINT]);
    const lp = [[21.3, 1.62], [21.62, 1.58], [22.08, 1.25], [22.5, 0.98], [23.1, 0.98], [23.52, 1.25], [23.98, 1.58], [24.3, 1.62], [24.3, 1.87], [24.12, 1.87], [24.12, 1.76], [21.48, 1.76], [21.48, 1.87], [21.3, 1.87]];
    casing(lp, lp.map((_, i) => (i < 7 ? M.INNER : N.STPAINT)), 140);
    for (const x of [22.15, 22.8, 23.45]) casing([[x - 0.05, 1.76], [x - 0.05, 1.83], [x + 0.05, 1.83], [x + 0.05, 1.76]], N.STPAINT);
    fix.tube(spline(CROSS, 6), 0.3, N.LAG, 14);
    fix.cyl(ST.inlet, mul(ST.inlet, 1.0).map((v, i) => (i ? v * 0.86 : v)), 0.3, M.STEEL, 14);
    // bearings, feet
    for (const x of [18.3, 21.0, 24.66]) { fix.bb(x - 0.2, x + 0.2, -1.75, -0.15, -0.5, 0.5, N.STPAINT, 0.04); fix.lathe([[x - 0.22, 0.3], [x - 0.22, 0.52], [x + 0.22, 0.52], [x + 0.22, 0.3]], 0, TAU, N.STPAINT, -1, 48); }
    for (const s of [-1, 1]) { fix.bb(19.1, 20.3, -1.75, -0.85, s * 0.95 - 0.16, s * 0.95 + 0.16, N.STPAINT, 0.03); fix.bb(21.5, 24.1, -1.75, -1.1, s * 1.72 - 0.14, s * 1.72 + 0.14, N.STPAINT, 0.03); }
  }
  // ---- the second generator, closed, with its leads going down to the cable trench
  {
    const g = make('gen2', 'core', { at: at }), R = 1.3, x0 = 13.7, x1 = 17.1;
    const o = [[x0, 0], [x0, 1.0], [x0 + 0.12, 1.2], [x0 + 0.28, R]];
    for (let k = 1; k < 5; k++) { const x = lerp(x0, x1, k / 5); o.push([x - 0.05, R], [x - 0.05, R + 0.06], [x + 0.05, R + 0.06], [x + 0.05, R]); }
    o.push([x1 - 0.28, R], [x1 - 0.12, 1.2], [x1, 1.0], [x1, 0]);
    g.lathe(o, 0, TAU, M.GENPAINT, -1, 96);
    g.lathe([[13.15, 0], [13.15, 0.42], [13.7, 0.5], [13.7, 0]], 0, TAU, M.GENPAINT, -1, 48);
    g.bb(14.7, 16.1, 1.2, 1.72, -0.55, 0.55, M.GENPAINT, 0.04);
    for (const s of [-1, 1]) g.bb(14.0, 16.8, -1.75, -0.9, s * 0.95 - 0.16, s * 0.95 + 0.16, M.GENPAINT, 0.03);
    for (let k = 0; k < 3; k++) { const x = 15.0 + k * 0.4; g.tube([[x, 1.5, -0.5], [x, 1.5, -1.5], [x, 1.2, -1.72], [x, -1.75, -1.72]], 0.085, M.BUS, 12); }
  }
  // ---- the concrete table they stand on, open under the low pressure section
  {
    const b = make('base2', 'core', { at: at });
    b.bb(13.3, 21.05, -2.3, -1.75, -2.2, 2.2, M.CONCRETE, 0.04);
    for (const s of [-1, 1]) b.bb(21.05, 25.2, -2.3, -1.75, s * 1.9 - 0.3, s * 1.9 + 0.3, M.CONCRETE, 0.04);
    b.bb(24.5, 25.2, -2.3, -1.75, -1.6, 1.6, M.CONCRETE, 0.04);
    for (const x of [13.65, 17.3, 20.72, 24.85]) for (const s of [-1, 1]) b.bb(x - 0.3, x + 0.3, FL + 0.2, -2.3, s * 1.9 - 0.3, s * 1.9 + 0.3, M.CONCRETE, 0.04);
    b.bb(12.9, 27.6, FL, FL + 0.2, -2.9, 2.9, M.CONCRETE, 0.05);
  }
  // ---- the condenser under the low pressure section: a box of cold water tubes, cut open on our side
  {
    const c = make('cond', 'core', { at: at }), x0 = 21.35, x1 = 24.25, y0 = FL + 0.5, y1 = -2.35, z = 1.5, w = 0.1;
    c.bb(21.6, 24.0, y1, -1.72, -1.2, 1.2, M.PAINT, 0.03); // neck up to the turbine
    c.bb(x0, x1, y0, y1, -z - w, -z, M.PAINT, 0.02); c.bb(x0, x1, y1, y1 + w, -z - w, z, M.PAINT, 0.02); c.bb(x0, x1, y0 - w, y0, -z - w, z, M.PAINT, 0.02);
    c.bb(x0 - w, x0, y0 - w, y1 + w, -z - w, z, M.PAINT, 0.02); c.bb(x1, x1 + w, y0 - w, y1 + w, -z - w, z, M.PAINT, 0.02);
    for (const [a, b2] of [[x0 - w, x0], [x1, x1 + w]]) c.bb(a, b2, y0 - w, y1 + w, z, z + 0.012, M.CUT, 0.004);
    c.bb(x0, x1, y1, y1 + w, z, z + 0.012, M.CUT, 0.004); c.bb(x0, x1, y0 - w, y0, z, z + 0.012, M.CUT, 0.004);
    for (let y = y0 + 0.16; y < y1 - 0.1; y += 0.2) for (let k = -1.32; k < 1.35; k += 0.2) c.cyl([x0, y, k], [x1, y, k], 0.04, N.BRASS, 6);
    for (const [a, b2] of [[x0 - w - 0.42, x0 - w], [x1 + w, x1 + w + 0.42]]) c.bb(a, b2, y0 + 0.02, y1 - 0.02, -1.38, 1.38, N.WATER, 0.08);
    // cooling water in and out
    for (const k of [-0.7, 0.7]) c.tube(spline([[x1 + w + 0.4, y0 + 0.75, k], [x1 + 1.5, y0 + 0.75, k], [x1 + 2.0, y0 + 0.5, k], [x1 + 2.15, FL - 0.1, k]], 6), 0.3, N.WATER, 16);
    for (const s of [-1, 1]) c.bb(x0 + 0.3, x1 - 0.3, FL + 0.2, y0 - w, s * 1.1 - 0.15, s * 1.1 + 0.15, M.STEEL, 0.02);
  }
}
