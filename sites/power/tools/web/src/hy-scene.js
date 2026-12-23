// A hydro plant cut through along its water: the lake, the dam with its steel penstock, the turbine and generator in
// the powerhouse, the draft tube and the river below. Metres; water runs toward +x. The front slice of the dam and
// powerhouse (the covers) lifts off.
import { Vector2, ShapeUtils } from 'three';
import { Mesh, DEG, lerp, spline, add, mul, norm, sub, cross } from '../../film/src/geom.js';
import { M, TAU, FLOOR } from '../../film/src/scene.js';
import { lineOut } from './nu-scene.js';

export const HY = { ROCK: 80, DAM: 81, DAMCUT: 82, LAKE: 83, PIPE: 84, CASE: 85, RUNNER: 86, COIL: 87, HOUSE: 88 };
export const PZ = 1.1; // the plane the water runs in, just in front of the cut face of the dam
export const RUN = [10.6, -0.5, PZ]; // the runner's centre
export const GATE = { x: -5.15, y: 6.4 };
export const PIPE = spline([[GATE.x - 0.4, GATE.y, PZ], [-2.8, 6.1, PZ], [0, 4.2, PZ], [4.4, 0.6, PZ], [6.8, -0.4, PZ], [8.8, -0.5, PZ + 1.55]], 10);
export const DRAFT = spline([[RUN[0], -1.2, PZ], [RUN[0] + 0.15, -1.9, PZ], [RUN[0] + 1.2, -2.15, PZ], [15.6, -1.95, PZ]], 10);
const DAM = [[-5, FLOOR], [7.6, FLOOR], [-1.6, 10.6], [-1.6, 12], [-5, 12]];
const ring = (y, r, a) => [RUN[0] + r * Math.cos(a), y, PZ + r * Math.sin(a)];
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));

// a flat outline [[x, y]] pushed from z0 to z1; the face at z1 takes its own colour
function prism(me, pts, z0, z1, m, face = m) {
  const c = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]);
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    let n = norm([q[1] - p[1], p[0] - q[0], 0]);
    if (n[0] * ((p[0] + q[0]) / 2 - c[0]) + n[1] * ((p[1] + q[1]) / 2 - c[1]) < 0) n = mul(n, -1);
    me.quad([p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1], n, m);
  }
  for (const [a, b, d] of ShapeUtils.triangulateShape(pts.map((p) => new Vector2(p[0], p[1])), [])) for (const [z, n, mm] of [[z0, -1, m], [z1, 1, face]]) me.tri([...pts[a], z], [...pts[b], z], [...pts[d], z], [0, 0, n], [0, 0, n], [0, 0, n], mm);
}
// half of a round pipe along a path: side -1 is behind the water, +1 in front of it
function half(me, path, rad, side, m, inner) {
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1], t = norm(sub(b, a)), z = norm(sub([0, 0, side], mul(t, t[2] * side))), y = norm(cross(z, t));
    const at = (p, r, k) => add(p, add(mul(y, r * Math.cos(k)), mul(z, r * Math.sin(k))));
    for (let j = 0; j < 22; j++) {
      const k0 = j / 22 * Math.PI, k1 = (j + 1) / 22 * Math.PI, ra = rad(i / path.length), rb = rad((i + 1) / path.length);
      for (const [o, s, mm] of [[0.1, 1, m], [0, -1, inner]]) me.quad(at(a, ra + o, k0), at(b, rb + o, k0), at(b, rb + o, k1), at(a, ra + o, k1), mul(norm(sub(at(a, 1, (k0 + k1) / 2), a)), s), mm);
    }
  }
}

export function buildHydro() {
  const out = [], make = (part, layer = 'core', more = {}) => { const mesh = new Mesh(); out.push({ part, layer, sector: -1, mesh, ...more }); return mesh; };
  // ---- bedrock under everything
  make('river').bb(-30, 34, FLOOR - 2.4, FLOOR - 0.02, -17, 2.4, HY.ROCK, 0.45);
  // ---- the dam: the body behind the water's plane, and the slice in front that lifts away, with piers along the crest
  prism(make('dam'), DAM, -16, 0, HY.DAM, HY.DAMCUT);
  prism(make('dam', 'cover'), DAM, 0.02, 2.3, HY.DAM, HY.DAM);
  const crest = make('dam');
  for (let z = -15; z <= -0.5; z += 2.9) { crest.bb(-5.3, -1.3, 12, 12.9, z - 0.25, z + 0.25, HY.DAM, 0.2); crest.cyl([-1.45, 12, z + 1.45], [-1.45, 13.1, z + 1.45], 0.04, M.STEEL, 6); }
  crest.tube([[-1.45, 13.1, -15], [-1.45, 13.1, 0]], 0.05, M.STEEL, 6);
  // ---- the lake and the river: see-through water, so their depth shows on the cut side
  const lake = make('lake'), river = make('river');
  lake.bb(-30, -5.02, FLOOR, 10.4, -16, 2.3, HY.LAKE, 0.01);
  river.bb(15.6, 34, FLOOR, -0.9, -16, 2.3, HY.LAKE, 0.01);
  // ---- the intake: a steel gate frame and the bars that keep branches out
  const g = make('gate');
  for (let z = -0.1; z < 2.3; z += 0.3) g.cyl([GATE.x - 0.3, GATE.y - 1.4, z], [GATE.x - 0.3, GATE.y + 1.4, z], 0.05, M.STEEL, 6);
  for (const y of [GATE.y - 1.45, GATE.y + 1.45]) g.bb(GATE.x - 0.5, GATE.x + 0.1, y - 0.12, y + 0.12, -0.2, 2.4, M.GENPAINT, 0.04);
  g.cyl([GATE.x - 0.1, GATE.y + 1.4, PZ], [GATE.x - 0.1, 12.6, PZ], 0.14, M.STEEL, 10);
  g.bb(GATE.x - 0.5, GATE.x + 0.4, 12.5, 13.4, PZ - 0.5, PZ + 0.5, M.GENPAINT, 0.08);
  // ---- the penstock
  const rad = (u) => lerp(1.0, 0.72, u);
  half(make('penstock'), PIPE, rad, -1, HY.PIPE, M.INNER);
  half(make('penstock', 'cover'), PIPE, rad, 1, HY.PIPE, M.INNER);
  const collar = make('penstock');
  for (let i = 6; i < PIPE.length - 8; i += 8) collar.tube(range(Math.PI, TAU, 16).map((k) => { const t = norm(sub(PIPE[i + 1], PIPE[i])), y = norm(cross([0, 0, -1], t)); return add(PIPE[i], add(mul(y, 1.08 * Math.cos(k - Math.PI)), [0, 0, -1.08 * Math.sin(k - Math.PI)])); }), 0.09, M.STEEL, 8);
  // ---- the spiral case round the runner, narrowing as the water feeds in, with its guide vanes
  const back = make('turb'), front = make('turb', 'cover'), a0 = 130 * DEG;
  const spiral = range(0, 1, 56).map((u) => ({ p: ring(RUN[1], lerp(2.35, 1.75, u), a0 + u * TAU), r: lerp(0.72, 0.24, u) }));
  for (let i = 0; i < 56; i++) (spiral[i].p[2] < PZ + 0.3 ? back : front).tube([spiral[i].p, spiral[i + 1].p], spiral[i].r, HY.CASE, 14, false);
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; back.box(ring(RUN[1], 1.38, a), [0.2, 0.32, 0.035], M.STEEL, [[Math.cos(a + 1), 0, Math.sin(a + 1)], [0, 1, 0], [-Math.sin(a + 1), 0, Math.cos(a + 1)]], 0.01); }
  for (const y of [RUN[1] - 0.45, RUN[1] + 0.45]) back.lathe([[y - 0.06, 1.15], [y - 0.06, 1.85], [y + 0.06, 1.85], [y + 0.06, 1.15]], 0, TAU, M.STEEL, -1, 64, ring);
  // ---- the runner and shaft, turning about the upright axis (built round the origin)
  const r = make('turb', 'rotor', { at: RUN, axis: 'y' }), up = (h, rr, a) => [rr * Math.cos(a), h, rr * Math.sin(a)];
  r.lathe([[-0.55, 0], [-0.55, 0.12], [0.2, 0.55], [0.4, 0.55], [0.4, 0]], 0, TAU, HY.RUNNER, -1, 48, up);
  r.lathe([[-0.45, 0.98], [-0.45, 1.06], [-0.3, 1.06], [-0.3, 0.98]], 0, TAU, HY.RUNNER, -1, 64, up);
  for (let i = 0; i < 15; i++) { const a = i / 15 * TAU; for (let k = 0; k < 4; k++) { const t = a + k * 0.16, x = up(0.24 - k * 0.2, 0.62 + k * 0.12, t); r.box(x, [0.22 + k * 0.03, 0.13, 0.025], HY.RUNNER, [[Math.cos(t), 0, Math.sin(t)], norm([-Math.sin(t) * 0.7, 0.7, Math.cos(t) * 0.7]), norm([-Math.sin(t) * 0.7, -0.7, Math.cos(t) * 0.7])], 0.008); } }
  r.cyl([0, 0.4, 0], [0, 4.6, 0], 0.26, M.SHAFT, 24);
  // ---- the generator above: poles turning inside a ring of copper coils
  const p = make('gen', 'rotor', { at: RUN, axis: 'y' });
  p.lathe([[3.3, 0], [3.3, 0.9], [4.5, 0.9], [4.5, 0]], 0, TAU, M.SHAFT, -1, 48, up);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, ax = [[Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]]; p.box(up(3.9, 1.3, a), [0.42, 0.55, 0.2], M.GENPAINT, ax, 0.04); p.box(up(3.9, 1.74, a), [0.05, 0.6, 0.24], HY.COIL, ax, 0.01); }
  const sb = make('gen'), sf = make('gen', 'cover'), y0 = RUN[1] + 3.1, y1 = RUN[1] + 4.7;
  const stator = [[y0, 1.88], [y0, 2.45], [y1, 2.45], [y1, 1.88]];
  sb.lathe(stator, 165 * DEG, 375 * DEG, [HY.COIL, M.GENPAINT, M.GENPAINT, M.GENPAINT], M.CUT, 96, ring); sf.lathe(stator, 15 * DEG, 165 * DEG, [HY.COIL, M.GENPAINT, M.GENPAINT, M.GENPAINT], M.CUT, 96, ring);
  for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, m = Math.sin(a) < 0.26 ? sb : sf; m.cyl(ring(y0 - 0.18, 2.05, a), ring(y1 + 0.18, 2.05, a), 0.07, HY.COIL, 6); }
  sb.lathe([[y1 + 0.45, 0], [y1 + 0.45, 1.0], [y1 + 0.75, 0.7], [y1 + 0.75, 0]], 0, TAU, M.GENPAINT, -1, 48, ring);
  for (const a of [180, 270, 360].map((d) => d * DEG)) sb.cyl(ring(y1, 2.2, a), ring(y1 + 0.55, 0.9, a), 0.12, M.STEEL, 8);
  sb.lathe([[1.55, 1.9], [1.55, 3.0], [1.85, 3.0], [1.85, 1.9]], 165 * DEG, 375 * DEG, M.CONCRETE, M.CUT, 64, ring);
  // ---- the draft tube: the pipe widens as it leaves, to slow the water before it meets the river
  half(make('draft'), DRAFT, (u) => lerp(0.62, 1.15, u), -1, HY.PIPE, M.INNER);
  half(make('draft', 'cover'), DRAFT, (u) => lerp(0.62, 1.15, u), 1, HY.PIPE, M.INNER);
  // ---- the powerhouse: back and end walls, roof beams and a travelling crane; its front lifts away
  const h = make('house'), hc = make('house', 'cover');
  h.bb(5.4, 15.6, FLOOR, 7.2, -3.6, -3.2, HY.HOUSE, 0.05);
  h.bb(15.2, 15.6, -0.4, 7.2, -3.6, 2.3, HY.HOUSE, 0.05);
  for (const x of [7, 9.6, 12.2, 14.8]) { h.bb(x - 0.12, x + 0.12, 6.7, 7.0, -3.2, 2.3, M.STEEL, 0.02); h.bb(x - 0.15, x + 0.15, FLOOR, 6.7, -3.2, -2.9, HY.HOUSE, 0.02); }
  h.bb(6.0, 15.2, 5.9, 6.15, -1.6, -1.35, M.YELLOW, 0.03); h.bb(8.2, 9.0, 5.6, 5.9, -1.8, -1.15, M.YELLOW, 0.05); h.cyl([8.6, 5.6, -1.47], [8.6, 4.7, -1.47], 0.035, M.STEEL, 6);
  hc.bb(5.4, 15.6, -0.4, 7.2, 2.32, 2.6, HY.HOUSE, 0.05); hc.bb(5.2, 15.8, 7.2, 7.5, -3.8, 2.8, HY.DAM, 0.14); hc.bb(6.4, 14.6, 7.5, 7.85, -2.6, 1.6, HY.HOUSE, 0.14);
  for (const x of [7.6, 9.8, 12, 14.2]) hc.bb(x - 0.6, x + 0.6, 2.2, 5.6, 2.6, 2.62, M.INNER, 0.005);
  // ---- the transformer behind the powerhouse and the line out
  lineOut(make, 13, -8.5, [[RUN[0], RUN[1] + 5.45, PZ], [RUN[0], 6.3, -2.6], [11.5, 6.4, -5], [13, -1.0, -7.8]]);
  return out;
}
