// The simple cycle gas turbine, in metres, about the size of a large frame machine.
// Left to right along the shaft: transformer, generator, inlet plenum, compressor, combustor, turbine, diffuser, stack.
// Three rigid bodies: fixed parts, everything on the shaft, and the cover that lifts off to open the machine.
import { Mesh, DEG, pol, lerp, spline, add, mul, norm, sub, cross } from './geom.js';

export const M = {
  PAINT: 1, CUT: 2, INNER: 3, CBLADE: 4, CVANE: 5, DRUM: 6, SHAFT: 7, TBLADE: 8, TVANE: 9, LINER: 10, COPPER: 11, GENPAINT: 12,
  CORE: 13, STEEL: 14, GALV: 15, FILTER: 16, YELLOW: 17, PORCELAIN: 18, CONCRETE: 19, CLAD: 20, HOTMETAL: 21, WIRE: 22, PYLON: 23, FUELPIPE: 24, TDISC: 25, BUS: 26,
};
export const C0 = -12 * DEG, C1 = 118 * DEG, TAU = Math.PI * 2; // the sector the cover takes away
const inCut = (th) => { const t = ((th - C0) % TAU + TAU) % TAU; return t < C1 - C0; };

// the gas path: casing (tip) and hub radius along the shaft
export const COMP = { x0: -2.55, x1: 1.45, n: 13 };
export const TURB = { x0: 4.0, x1: 6.35, n: 3 };
export function hubR(x) {
  if (x < 1.5) { const f = Math.max(0, Math.min(1, (x - COMP.x0) / (COMP.x1 - COMP.x0))); return 0.5 + 0.37 * (1 - (1 - f) ** 1.7); }
  return 0.9;
}
export function tipR(x) {
  if (x < 1.5) { const f = Math.max(0, Math.min(1, (x - COMP.x0) / (COMP.x1 - COMP.x0))); return 1.32 - 0.29 * f; }
  const f = (x - TURB.x0) / (TURB.x1 - TURB.x0); return 1.17 + 0.5 * Math.max(0, Math.min(1.1, f)) ** 1.15;
}
export const NCAN = 14;
export const canTh = (i) => (i + 0.5) / NCAN * TAU;
export const CAN = { ax: 1.62, ar: 2.08, bx: 3.18, br: 1.5, r: 0.27 }; // head and outlet centres
export const GEN = { x0: -12.9, x1: -6.95, c0: -11.6, c1: -8.25 };
export const STACK = { x0: 9.5, x1: 12.3, z: 2.0, y0: -2.2, y1: 13 };
export const HOUSE = { x0: -9.9, x1: -2.7, y0: 6.3, y1: 10.5, z: 2.3 };
export const DUCT = { x0: -5.0, x1: -2.8, z: 1.75 };
export const FLOOR = -2.8;

// opt.stack: false leaves the exhaust stack off, for a plant that sends the exhaust somewhere else
export function buildScene(opt = {}) {
  const fix = new Mesh(), rot = new Mesh(), cov = new Mesh();

  // a casing ring: the part inside the cut sector belongs to the cover
  const casing = (pts, m, seg = 160) => { fix.lathe(pts, C1, C0 + TAU, m, M.CUT, seg); cov.lathe(pts, C0, C1, m, M.CUT, seg); };
  const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));

  // ---- compressor casing: smooth bore inside, ribs and flanges outside
  {
    const bore = range(-2.75, 1.5, 24).map((x) => [x, tipR(x) + 0.012]);
    const out = [[1.5, 1.42], [1.36, 1.42], [1.36, 1.2]];
    for (const x of [0.95, 0.4, -0.2, -0.85, -1.55]) out.push([x + 0.05, tipR(x) + 0.15], [x + 0.05, tipR(x) + 0.23], [x - 0.05, tipR(x) + 0.23], [x - 0.05, tipR(x) + 0.15]);
    out.push([-2.35, 1.47], [-2.35, 1.66], [-2.55, 1.66], [-2.55, 1.52]);
    // bellmouth lip curling out into the plenum
    out.push([-2.78, 1.62], [-2.92, 1.78], [-2.99, 1.74], [-2.95, 1.6], [-2.87, 1.45]);
    const pts = [...bore, ...out], m = pts.map((_, i) => (i < 24 || i > pts.length - 5 ? M.INNER : M.PAINT));
    casing(pts, m);
    for (const [x, r, n] of [[-2.35, 1.56, 48], [1.36, 1.33, 44]]) for (let i = 0; i < n; i++) { const th = (i + 0.5) / n * TAU; (inCut(th) ? cov : fix).bolt(pol(x, r, th), [x < 0 ? 1 : -1, 0, 0], 0.028, 0.05, M.STEEL); }
  }
  // ---- combustor wrapper: bulkhead cone, barrel, then in to the turbine casing
  {
    const o = [[1.5, 1.16], [1.5, 1.42], [1.72, 1.52], [2.02, 1.78], [2.1, 2.5], [2.1, 2.62], [2.28, 2.62], [2.28, 2.5], [3.45, 2.5], [3.45, 2.62], [3.62, 2.62], [3.62, 2.5], [3.98, 1.62], [3.98, 1.52], [3.86, 1.5], [3.5, 2.38], [2.2, 2.38], [2.12, 1.72], [1.8, 1.42], [1.62, 1.16]];
    const m = o.map((_, i) => (i >= 13 ? M.INNER : M.PAINT));
    casing(o, m);
    for (const x of [2.28, 3.62]) for (let i = 0; i < 56; i++) { const th = (i + 0.5) / 56 * TAU; (inCut(th) ? cov : fix).bolt(pol(x, 2.56, th), [1, 0, 0], 0.028, 0.05, M.STEEL); }
  }
  // ---- turbine casing
  {
    const bore = range(3.98, 6.45, 12).map((x) => [x, tipR(x) + 0.014]);
    const out = [[6.45, 2.12], [6.3, 2.12], [6.3, 1.98], [5.75, 1.9], [5.75, 1.98], [5.62, 1.98], [5.62, 1.86], [4.95, 1.74], [4.95, 1.84], [4.82, 1.84], [4.82, 1.72], [4.14, 1.64], [4.14, 1.76], [3.98, 1.76]];
    const pts = [...bore, ...out];
    casing(pts, pts.map((_, i) => (i < 12 ? M.HOTMETAL : M.PAINT)));
    for (let i = 0; i < 48; i++) { const th = (i + 0.5) / 48 * TAU; (inCut(th) ? cov : fix).bolt(pol(6.3, 2.05, th), [-1, 0, 0], 0.028, 0.05, M.STEEL); }
  }
  // ---- exhaust diffuser: outer cone, inner cone, struts
  casing([[6.45, 1.7], [9.5, 2.02], [9.5, 2.16], [8.0, 2.02], [8.0, 2.12], [7.88, 2.12], [7.88, 2.01], [6.62, 1.88], [6.62, 2.12], [6.45, 2.12]], [M.HOTMETAL, M.PAINT, M.PAINT, M.PAINT, M.PAINT, M.PAINT, M.PAINT, M.PAINT, M.PAINT, M.PAINT]);
  fix.lathe([[6.5, 0.0], [6.5, 0.86], [7.4, 0.82], [8.4, 0.6], [9.1, 0.32], [9.3, 0.0]], 0, TAU, M.HOTMETAL, -1, 96);
  for (let i = 0; i < 6; i++) { const th = (i / 6) * TAU + 0.5; if (!inCut(th)) fix.blade(6.95, 0.8, 1.76, th, () => ({ chord: 0.5, thick: 0.16, stag: 0, camb: 0 }), M.HOTMETAL, { tip: false }); }

  // split-line flanges with bolts, both sides of the cut
  const splitFlange = (x0, x1, rf, w = 0.15) => {
    const S = Math.max(2, Math.round((x1 - x0) / 0.12)), o = []; for (let i = 0; i <= S; i++) { const x = lerp(x0, x1, i / S); o.push([x, rf(x) - 0.03]); } for (let i = S; i >= 0; i--) { const x = lerp(x0, x1, i / S); o.push([x, rf(x) + w - 0.02]); }
    const n = Math.max(2, Math.round((x1 - x0) / 0.24));
    for (const [th, sg] of [[C1, 1], [C0, -1]]) for (const [mesh, s2] of [[fix, 1], [cov, -1]]) {
      const d = sg * s2, w1 = 0.11 / rf(x0); const e = mesh === fix ? 0.0012 * -d : 0; mesh.lathe(o, d > 0 ? th + e : th - w1, d > 0 ? th + w1 : th + e, M.PAINT, M.INNER, 160);
      const Y = mul(norm(sub(pol(0, 1, th + 0.01), pol(0, 1, th - 0.01))), d);
      for (let i = 0; i < n; i++) { const x = lerp(x0, x1, (i + 0.5) / n), r = rf(x) + w * 0.5; mesh.bolt(pol(x, r, th + d * 0.11 / r), Y, 0.036, 0.07, M.STEEL); if (mesh === fix) mesh.cyl(pol(x, r, th), pol(x, r, th - d * 0.075 / r), 0.02, M.SHAFT, 10); }
    }
  };
  splitFlange(-2.3, 1.34, (x) => tipR(x) + 0.17); splitFlange(2.3, 3.44, () => 2.5); splitFlange(4.16, 6.28, (x) => tipR(x) + 0.42 - 0.05 * (x - 4)); splitFlange(6.64, 9.4, (x) => 1.9 + (x - 6.62) * 0.095);

  // ---- compressor: rows of blades that shorten towards the combustor; fixed vanes between them
  // Flow goes +x, the shaft turns towards +theta. Rotor blades lean back against the turn, vanes lean with it.
  const xs = []; { let x = COMP.x0 + 0.18, d = 0.41; for (let i = 0; i < COMP.n; i++) { xs.push(x); x += d; d *= 0.955; } const k = (COMP.x1 - 0.16 - xs[0]) / (xs[xs.length - 1] - xs[0]); for (let i = 1; i < xs.length; i++) xs[i] = xs[0] + (xs[i] - xs[0]) * k; }
  const cc = [];
  xs.forEach((x, i) => {
    const pitch = (xs[Math.min(i + 1, xs.length - 1)] - xs[Math.min(i, xs.length - 2)]), chord = pitch * 0.62, nb = Math.round(lerp(26, 44, i / (COMP.n - 1)));
    cc.push({ x, nb });
    for (let k = 0; k < nb; k++) rot.blade(x, hubR(x) - 0.01, tipR(x) - 0.012, (k + i * 0.37) / nb * TAU, (f) => ({ chord: chord * lerp(1.12, 0.98, f), thick: lerp(0.1, 0.05, f), stag: -lerp(26, 56, f) * DEG, camb: -lerp(0.09, 0.03, f) }), M.CBLADE);
    if (i < xs.length - 1) {
      const xv = x + pitch * 0.52, nv = nb + 6;
      for (let k = 0; k < nv; k++) { const th = (k + 0.5) / nv * TAU; (inCut(th) ? cov : fix).blade(xv, hubR(xv) + 0.035, tipR(xv) + 0.02, th, () => ({ chord: chord * 0.66, thick: 0.08, stag: 24 * DEG, camb: 0.08 }), M.CVANE, { nr: 3, nc: 7, tip: false }); }
      const band = [[xv - 0.05, hubR(xv) + 0.018], [xv - 0.05, hubR(xv) + 0.045], [xv + 0.05, hubR(xv) + 0.045], [xv + 0.05, hubR(xv) + 0.018]];
      fix.lathe(band, C1, C0 + TAU, M.CVANE, M.CVANE, 120);
    }
  });
  // inlet guide vanes and the struts of the inlet, then the nose fairing round the shaft
  for (let k = 0; k < 28; k++) { const th = (k + 0.5) / 28 * TAU; if (!inCut(th)) fix.blade(-2.62, 0.5, 1.33, th, () => ({ chord: 0.16, thick: 0.1, stag: 14 * DEG, camb: 0.04 }), M.CVANE, { nr: 3, nc: 7, tip: false }); }
  fix.lathe([[-5.0, 0.42], [-4.4, 0.44], [-3.5, 0.52], [-2.95, 0.52], [-2.75, 0.49], [-2.75, 0.4], [-5.0, 0.34]], 0, TAU, M.PAINT, -1, 96);

  // ---- the shaft and everything on it
  {
    const o = [[-2.7, 0], [-2.7, 0.44], [-2.62, 0.485]];
    xs.forEach((x, i) => { const w = (i < xs.length - 1 ? xs[i + 1] - x : 0.24); o.push([x - w * 0.3, hubR(x - w * 0.3)], [x + w * 0.28, hubR(x + w * 0.28)]); if (i < xs.length - 1) o.push([x + w * 0.31, hubR(x) - 0.035], [x + w * 0.67, hubR(x) - 0.03]); });
    o.push([1.5, 0.86], [1.62, 0.72], [1.62, 0]);
    rot.lathe(o, 0, TAU, M.DRUM, -1, 160);
    rot.lathe([[1.6, 0], [1.6, 0.6], [2.0, 0.56], [3.4, 0.56], [3.86, 0.64], [3.86, 0]], 0, TAU, M.SHAFT, -1, 128);
    for (let i = 0; i < 16; i++) rot.bolt(pol(3.8, 0.6, i / 16 * TAU), [-1, 0, 0], 0.03, 0.14, M.STEEL); // tie bolts
    // shaft forward to the generator with its coupling
    rot.lathe([[-8.0, 0], [-8.0, 0.3], [-6.15, 0.3], [-6.15, 0.52], [-5.98, 0.52], [-5.98, 0.5], [-5.96, 0.5], [-5.96, 0.52], [-5.79, 0.52], [-5.79, 0.3], [-2.65, 0.3], [-2.65, 0]], 0, TAU, M.SHAFT, -1, 128);
    for (let i = 0; i < 16; i++) { const p = pol(-6.2, 0.43, i / 16 * TAU); rot.cyl(p, add(p, [0.46, 0, 0]), 0.032, M.STEEL, 8); }
    // turbine discs
    rot.lathe([[3.96, 0], [3.96, 0.8], [4.28, 0.9], [4.62, 0.9], [4.66, 0.78], [4.98, 0.78], [5.02, 0.9], [5.42, 0.9], [5.46, 0.78], [5.72, 0.78], [5.76, 0.9], [6.28, 0.9], [6.34, 0.72], [6.48, 0.6], [6.48, 0]], 0, TAU, M.TDISC, -1, 160);
  }
  // ---- turbine: rows that grow as the gas expands
  const tx = [[4.18, 4.46, 0.24, 40, 52], [4.84, 5.22, 0.3, 38, 46], [5.6, 6.02, 0.36, 36, 42]];
  const tc = [];
  for (const [xv, xb, ch, nv, nb] of tx) {
    for (let k = 0; k < nv; k++) { const th = (k + 0.5) / nv * TAU; (inCut(th) ? cov : fix).blade(xv, 0.905, tipR(xv) + 0.02, th, () => ({ chord: ch * 0.95, thick: 0.16, stag: 42 * DEG, camb: -0.13 }), M.TVANE, { tip: false }); }
    for (let k = 0; k < nb; k++) rot.blade(xb, 0.89, tipR(xb) - 0.012, k / nb * TAU, (f) => ({ chord: ch, thick: lerp(0.19, 0.09, f), stag: -lerp(16, 48, f) * DEG, camb: lerp(0.17, 0.07, f) }), M.TBLADE, { nr: 5, nc: 10 });
    fix.lathe([[xv - ch * 0.4, 0.9], [xv - ch * 0.4, 0.925], [xv + ch * 0.4, 0.925], [xv + ch * 0.4, 0.9]], C1, C0 + TAU, M.TVANE, M.TVANE, 120);
    tc.push({ x: xb, nb });
  }

  // ---- combustor cans in a ring: head at the outside, outlet leaning in to the turbine
  for (let i = 0; i < NCAN; i++) {
    const th = canTh(i), open = inCut(th), A = pol(CAN.ax, CAN.ar, th), B = pol(CAN.bx, CAN.br, th);
    const X = norm(sub(B, A)), T = norm(sub(pol(0, 1, th + 0.01), pol(0, 1, th - 0.01))), Y = norm(cross(T, X)).map((v) => v); // Y points outward
    const out = Y[1] * Math.cos(th) + Y[2] * Math.sin(th) > 0 ? Y : mul(Y, -1), len = Math.hypot(...sub(B, A));
    const f = (x, r, a) => add(A, add(mul(X, x), add(mul(out, r * Math.cos(a)), mul(T, r * Math.sin(a)))));
    // open cans lose the side that faces out and up so the flame shows
    const a0 = open ? 62 * DEG : 0, a1 = open ? 298 * DEG : TAU, r = CAN.r;
    const shell = [[0.1, r], [0.1, r + 0.02]]; for (let k = 0; k <= 7; k++) { const x = 0.22 + k * (len - 0.3) / 7; shell.push([x, r + 0.02], [x + 0.02, r + 0.036], [x + 0.05, r + 0.036], [x + 0.07, r + 0.02]); }
    shell.push([len, r + 0.02], [len, r]);
    fix.lathe(shell, a0, a1, M.LINER, M.CUT, 40, f);
    // head: end cover with its bolts, and the fuel nozzles inside
    fix.lathe([[-0.22, 0], [-0.22, 0.2], [-0.12, 0.23], [-0.12, 0.35], [-0.02, 0.35], [-0.02, 0.3], [0.1, 0.3], [0.1, 0]], 0, TAU, M.STEEL, -1, 36, f);
    for (let k = 0; k < 12; k++) fix.bolt(f(-0.12, 0.31, k / 12 * TAU), mul(X, -1), 0.02, 0.04, M.GALV);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; fix.cyl(f(0.08, 0.15, a), f(0.26, 0.15, a), 0.042, M.INNER, 10); }
    fix.cyl(f(0.08, 0, 0), f(0.3, 0, 0), 0.055, M.INNER, 10);
    // transition piece: round at the can, a slice of the ring at the turbine
    const rows = [], w = TAU / NCAN * 0.49, S = open ? 26 : 36;
    for (let k = 0; k <= 8; k++) {
      const s = k / 8, e = s * s * (3 - 2 * s), ring = [];
      for (let j = 0; j <= S; j++) {
        const a = a0 + (a1 - a0) * j / S, p = f(len + s * 0.05, r + 0.01, a), c = Math.cos(a), q = Math.sin(a), k2 = 1 / Math.max(Math.abs(c), Math.abs(q));
        const sq = pol(3.99, 1.03 + 0.125 * Math.max(-1, Math.min(1, c * k2 * 1.0)), th + w * Math.max(-1, Math.min(1, q * k2)));
        const g = lerp(0, 1, e); ring.push([lerp(p[0], sq[0], s), lerp(p[1], sq[1], g), lerp(p[2], sq[2], g)]);
      }
      rows.push(ring);
    }
    fix.grid(rows, false, M.LINER, 1);
    // gas pigtail from the ring main to the head
    const P = f(-0.22, 0, 0), ring = pol(1.02, 2.42, th - 0.07);
    fix.tube(spline([ring, add(ring, mul(pol(0, 1, th), 0.12)), add(P, add(mul(X, -0.3), mul(out, 0.12))), add(P, mul(X, -0.08)), P], 6), 0.034, M.FUELPIPE, 8);
  }
  // fuel ring main, its feed and a valve
  fix.tube(range(0, TAU, 96).map((a) => pol(1.02, 2.42, a)), 0.05, M.FUELPIPE, 12, false);
  fix.tube(spline([pol(1.02, 2.42, 118 * DEG), [0.9, -1.75, 2.2], [0.4, -1.95, 2.5], [-0.4, -1.95, 2.55], [-3.4, -1.95, 2.55], [-3.9, -2.05, 2.55], [-4.0, -2.8, 2.55]], 8), 0.085, M.FUELPIPE, 14);
  fix.lathe([[-0.2, 0], [-0.2, 0.17], [-0.12, 0.17], [-0.12, 0.13], [0.12, 0.13], [0.12, 0.17], [0.2, 0.17], [0.2, 0]], 0, TAU, M.FUELPIPE, -1, 24, (x, r, t) => [-1.6 + x, -1.95 + r * Math.cos(t), 2.55 + r * Math.sin(t)]);
  fix.cyl([-1.6, -1.85, 2.55], [-1.6, -1.55, 2.55], 0.05, M.STEEL, 10); fix.cyl([-1.6, -1.55, 2.55], [-1.6, -1.36, 2.55], 0.16, M.STEEL, 24);
  // inner barrel under the cans
  fix.lathe([[1.62, 0.9], [2.0, 0.78], [3.6, 0.78], [3.96, 0.9], [3.96, 0.86], [3.6, 0.74], [2.0, 0.74], [1.62, 0.86]], C1, C0 + TAU, M.INNER, M.INNER, 120);

  // ---- generator: painted frame, laminated core, copper winding, two-pole rotor
  {
    const { x0, x1, c0, c1 } = GEN, R = 2.05;
    const o = [[x0, 0.42], [x0, 1.72], [x0 + 0.1, 1.9], [x0 + 0.24, R]];
    for (let k = 1; k < 6; k++) { const x = lerp(x0, x1, k / 6); o.push([x - 0.05, R], [x - 0.05, R + 0.07], [x + 0.05, R + 0.07], [x + 0.05, R]); }
    o.push([x1 - 0.24, R], [x1 - 0.1, 1.9], [x1, 1.72], [x1, 0.42], [x1 - 0.12, 0.42], [x1 - 0.14, 1.6], [x1 - 0.3, 1.86], [x0 + 0.3, 1.86], [x0 + 0.14, 1.6], [x0 + 0.12, 0.42]);
    casing(o, M.GENPAINT);
    splitFlange(x0 + 0.3, x1 - 0.3, () => R + 0.04);
    fix.lathe([[c0, 0.99], [c1, 0.99], [c1, 1.78], [c0, 1.78]], C1, C0 + TAU, M.CORE, M.CORE, 128);
    const NS = 42;
    for (let k = 0; k < NS; k++) {
      const th = k / NS * TAU, gone = inCut(th);
      if (!gone) for (const r of [0.9, 0.965]) { const R1 = pol(0, 1, th), T = norm(sub(pol(0, 1, th + 0.01), pol(0, 1, th - 0.01))); fix.box([(c0 + c1) / 2, r * R1[1], r * R1[2]], [(c1 - c0) / 2 + 0.16, 0.028, 0.045], M.COPPER, [[1, 0, 0], R1, T], 0.008); }
      // end turns: each bar bends over to the slot a third of a turn away, one layer each way
      for (const [xe, d] of [[c0 - 0.14, -1], [c1 + 0.14, 1]]) for (const [r, tw] of [[0.9, 1], [0.99, -1]]) {
        const pts = []; for (let j = 0; j <= 9; j++) { const s = j / 9, e = s * s * (3 - 2 * s); pts.push(pol(xe + d * (0.08 + 0.62 * Math.sin(s * Math.PI / 2)), r + 0.42 * e + (tw < 0 ? 0.05 : 0), th + tw * 0.62 * e)); }
        fix.tube(pts, 0.036, M.COPPER, 7);
      }
    }
    for (const [x, d] of [[c0 - 0.84, -1], [c1 + 0.84, 1]]) for (const r of [1.31, 1.45]) fix.lathe([[x - 0.035, r - 0.03], [x - 0.035, r + 0.03], [x + 0.035, r + 0.03], [x + 0.035, r - 0.03]], 0, TAU, M.COPPER, -1, 120);
    // rotor: pole faces, wound slots, polished retaining rings
    rot.lathe([[c0 - 1.5, 0], [c0 - 1.5, 0.26], [c0 - 0.75, 0.3], [c0 - 0.75, 0.62], [c0 - 0.7, 0.66], [c0 - 0.1, 0.8], [c0 - 0.1, 0.72], [c1 + 0.1, 0.72], [c1 + 0.1, 0.8], [c1 + 0.7, 0.66], [c1 + 0.75, 0.62], [c1 + 0.75, 0.3], [c1 + 0.8, 0.3], [c1 + 0.8, 0]], 0, TAU, M.SHAFT, -1, 128);
    for (let p = 0; p < 2; p++) {
      for (let k = 0; k < 9; k++) { const th = p * Math.PI + (k - 4) * 0.23 + Math.PI / 2, a = 0.072; rot.lathe([[c0 - 0.08, 0.7], [c1 + 0.08, 0.7], [c1 + 0.08, 0.8], [c0 - 0.08, 0.8]], th - 0.115 + 0.115 - a / 2 + 0.08, th + 0.115 + a / 2 - 0.0 - 0.02, M.DRUM, M.DRUM, 220);
        rot.lathe([[c0 - 0.08, 0.7], [c1 + 0.08, 0.7], [c1 + 0.08, 0.782], [c0 - 0.08, 0.782]], th - 0.06, th + 0.045, M.COPPER, M.COPPER, 220); }
      rot.lathe([[c0 - 0.08, 0.7], [c1 + 0.08, 0.7], [c1 + 0.08, 0.805], [c0 - 0.08, 0.805]], p * Math.PI - 0.46, p * Math.PI + 0.46, M.DRUM, M.DRUM, 220);
    }
    // bearing pedestals and feet
    for (const x of [-13.35, -6.62]) { fix.bb(x - 0.22, x + 0.22, -2.0, -0.2, -0.55, 0.55, M.GENPAINT, 0.05); fix.lathe([[x - 0.24, 0.31], [x - 0.24, 0.56], [x + 0.24, 0.56], [x + 0.24, 0.31]], 0, TAU, M.GENPAINT, -1, 64); }
    fix.lathe([[-14.4, 0], [-14.4, 0.5], [-13.6, 0.5], [-13.6, 0]], 0, TAU, M.GENPAINT, -1, 64);
    for (const s of [-1, 1]) fix.bb(-12.6, -7.2, -2.15, -1.5, s * 1.5 - 0.22, s * 1.5 + 0.22, M.GENPAINT, 0.04);
  }
  // ---- busbars from the winding to the transformer
  for (let k = 0; k < 3; k++) {
    const z = -1.35 - k * 0.42, x = -12.15 + k * 0.0;
    fix.tube([[x - 0.0, 1.0, z * 0.7], [x, 1.9, z], [x, 3.0 + 0.0, z], [x - 0.12, 3.17, z], [x - 0.3, 3.25, z], [-17.2, 3.25, z], [-17.38, 3.17, z], [-17.5, 3.0, z], [-17.5, 1.9, z]], 0.085, M.BUS, 14);
    for (const bx of [-13.4, -14.8, -16.2]) { fix.lathe([[2.55, 0.05], [2.6, 0.1], [2.68, 0.06], [2.74, 0.1], [2.82, 0.06], [2.88, 0.1], [2.96, 0.06], [3.02, 0.1], [3.1, 0.06], [3.16, 0.06], [3.16, 0], [2.55, 0]], 0, TAU, M.PORCELAIN, -1, 20, (h, r, t) => [bx + r * Math.cos(t), h, z + r * Math.sin(t)]); }
  }
  for (const bx of [-13.4, -14.8, -16.2]) { fix.bb(bx - 0.07, bx + 0.07, 2.41, 2.55, -2.6, -0.9, M.STEEL, 0.01); fix.bb(bx - 0.07, bx + 0.07, FLOOR, 2.41, -2.6, -2.46, M.STEEL, 0.01); }
  // ---- transformer
  {
    const x = -18.4; fix.bb(x - 1.5, x + 1.5, -2.3, 1.3, -2.7, -0.4, M.GENPAINT, 0.05); fix.bb(x - 1.6, x + 1.6, 1.3, 1.42, -2.8, -0.3, M.GENPAINT, 0.03);
    for (let i = 0; i < 16; i++) { const px = x - 1.35 + i * 0.18; fix.bb(px - 0.03, px + 0.03, -1.9, 1.0, -0.36, 0.25, M.GENPAINT, 0.01); }
    fix.cyl([x - 1.2, 2.45, -0.6], [x + 0.6, 2.45, -0.6], 0.32, M.GENPAINT, 32); for (const q of [-0.9, 0.3]) fix.bb(x + q - 0.05, x + q + 0.05, 1.4, 2.2, -0.65, -0.55, M.STEEL);
    for (let k = 0; k < 3; k++) {
      const px = x - 1.0 + k * 0.95, z = -2.05, o = [[0, 0]]; for (let j = 0; j < 9; j++) { const h = 0.05 + j * 0.17; o.push([h, 0.1], [h + 0.05, 0.2], [h + 0.08, 0.2], [h + 0.13, 0.09]); } o.push([1.65, 0.05], [1.8, 0.05], [1.8, 0]);
      fix.lathe(o.reverse(), 0, TAU, M.PORCELAIN, -1, 24, (h, r, t) => [px + r * Math.cos(t), 1.42 + h, z + r * Math.sin(t)]);
      const top = [px, 3.2, z];
      const pyl = PYL[0], hook = [pyl[0] + (k - 1) * 3.0, pyl[1] + 13.5, pyl[2]]; fix.tube(sag(top, hook, 1.6), 0.03, M.WIRE, 6);
    }
    fix.bb(x - 2.1, x + 2.1, FLOOR, -2.3, -3.2, 0.6, M.CONCRETE, 0.04);
  }
  // ---- power line walking away into the haze
  PYL.forEach((p, i) => {
    pylon(fix, p, 17);
    if (i < PYL.length - 1) for (let k = -1; k <= 1; k++) { const q = PYL[i + 1]; fix.tube(sag([p[0] + k * 3, p[1] + 13.5, p[2]], [q[0] + k * 3, q[1] + 13.5, q[2]], 4), 0.045, M.WIRE, 5); }
  });

  // ---- inlet: filter house over the generator, elbow, silencer, plenum. The side facing us is cut open.
  {
    const H = HOUSE, D = DUCT, t = 0.09, cutEdge = (x0, x1, y0, y1, z) => fix.bb(x0, x1, y0, y1, z - 0.02, z + 0.012, M.CUT, 0.004);
    fix.bb(H.x0, H.x1 + 0.03, H.y1 - 0.02, H.y1 + t, -H.z, H.z, M.CLAD, 0.01); cutEdge(H.x0, H.x1, H.y1, H.y1 + t, H.z);
    fix.bb(H.x0, D.x0, H.y0 - t, H.y0, -H.z, H.z, M.CLAD, 0.02); cutEdge(H.x0, D.x0, H.y0 - t, H.y0, H.z);
    fix.bb(H.x0, H.x1 + t, H.y0 - t, H.y1 + t, -H.z - t, -H.z + 0.03, M.CLAD, 0.01);
    fix.bb(H.x1, H.x1 + t, H.y0 - t, H.y1 + t, -H.z, H.z, M.CLAD, 0.02); cutEdge(H.x1, H.x1 + t, H.y0, H.y1, H.z);
    // turning fillet inside the elbow
    fix.box([H.x1 - 0.5, H.y1 - 0.55, 0], [0.9, 0.02, H.z - 0.02], M.GALV, [norm([1, -1, 0]), norm([1, 1, 0]), [0, 0, 1]], 0.005);
    // weather hoods
    for (let k = 0; k < 5; k++) { const y = H.y0 + 0.5 + k * 0.85; fix.box([H.x0 - 0.42, y + 0.1, 0], [0.52, 0.025, H.z], M.CLAD, [norm([1, 0.75, 0]), norm([-0.75, 1, 0]), [0, 0, 1]], 0.006); for (const z of [-H.z, H.z]) fix.box([H.x0 - 0.38, y - 0.03, z], [0.4, 0.2, 0.015], M.CLAD, [norm([1, 0.3, 0]), norm([-0.3, 1, 0]), [0, 0, 1]], 0.004); }
    // filter cartridges on a frame
    const fx = H.x0 + 0.95; fix.bb(fx - 0.05, fx + 0.02, H.y0, H.y1, -H.z, H.z, M.GALV, 0.01);
    for (let j = 0; j < 7; j++) for (let k = 0; k < 8; k++) {
      const y = H.y0 + 0.33 + j * 0.59, z = -H.z + 0.3 + k * 0.572, S = 72, rows = [];
      for (const q of [0.02, 0.78]) { const ring = []; for (let a = 0; a < S; a++) { const r = 0.235 + (a % 2 ? 0.022 : 0); ring.push([fx + q, y + r * Math.cos(a / S * TAU), z + r * Math.sin(a / S * TAU)]); } rows.push(ring); }
      fix.grid(rows, true, M.FILTER, 1);
      fix.lathe([[0.78, 0.0], [0.78, 0.25], [0.83, 0.25], [0.83, 0.1], [0.8, 0.0]], 0, TAU, M.GALV, -1, 28, (x, r, a) => [fx + x, y + r * Math.cos(a), z + r * Math.sin(a)]);
    }
    // duct and plenum walls
    const duct = (y0, y1) => { fix.bb(D.x0 - t, D.x0, y0, y1, -D.z, D.z, M.CLAD, 0.02); fix.bb(D.x1, D.x1 + t, y0, y1, -D.z, D.z, M.CLAD, 0.02); fix.bb(D.x0 - t, D.x1 + t, y0, y1 + 0.05, -D.z - t, -D.z + 0.03, M.CLAD, 0.01); cutEdge(D.x0 - t, D.x0, y0, y1, D.z); cutEdge(D.x1, D.x1 + t, y0, y1, D.z); };
    duct(1.95, H.y0);
    for (let k = 0; k < 4; k++) { const x = D.x0 + 0.32 + k * 0.52; fix.bb(x - 0.07, x + 0.07, 3.3, 5.6, -D.z + 0.02, D.z - 0.05, M.GALV, 0.06); }
    for (const y of [2.3, 6.05]) for (const x of [D.x0 - t - 0.05, D.x1 + t + 0.05]) fix.bb(x - 0.06, x + 0.06, y - 0.06, y + 0.06, -D.z - 0.1, D.z, M.STEEL, 0.01);
    // plenum: side walls with the shaft and bellmouth passing through, floor and back
    const hole = (x, r) => { const S = 64, N = [1, 0, 0]; for (let i = 0; i < S; i++) { const a = i / S * TAU, b = (i + 1) / S * TAU, sq = (q) => { const c = Math.cos(q), s = Math.sin(q), k = Math.min(1.95 / Math.abs(c), D.z / Math.abs(s)); return [x, c * k, s * k]; }; for (const [xx, n] of [[x, N], [x + t, N]]) { const o = (p) => [xx, p[1], p[2]]; fix.quad(o(pol(0, r, a)), o(pol(0, r, b)), o(sq(b)), o(sq(a)), xx === x ? [-1, 0, 0] : n, M.CLAD); } } };
    hole(D.x0 - t, 0.5); hole(D.x1, 1.6);
    fix.bb(D.x0 - t, D.x1 + t, -1.95 - t, -1.95, -D.z, D.z, M.CLAD, 0.02); fix.bb(D.x0 - t, D.x1 + t, -1.95, 1.95, -D.z - t, -D.z, M.CLAD, 0.02);
    cutEdge(D.x0 - t, D.x0, -1.95, 1.95, D.z); cutEdge(D.x1, D.x1 + t, -1.95, 1.95, D.z); cutEdge(D.x0 - t, D.x1 + t, -1.95 - t, -1.95, D.z);
    // legs, bracing, roof rail and walkway: things sized for people
    for (const [x, z] of [[-9.6, -2.55], [-6.1, -2.55]]) fix.bb(x - 0.11, x + 0.11, FLOOR, H.y0 - t, z - 0.11, z + 0.11, M.STEEL, 0.015);
    fix.cyl([-9.6, -2.4, -2.55], [-6.1, 5.9, -2.55], 0.05, M.STEEL, 8); fix.cyl([-6.1, -2.4, -2.55], [-9.6, 5.9, -2.55], 0.05, M.STEEL, 8);
    fix.bb(H.x0, D.x0, H.y0 - t - 0.24, H.y0 - t, 2.42, 2.62, M.STEEL, 0.01); fix.bb(H.x0, D.x0, H.y0 - t - 0.24, H.y0 - t, -2.62, -2.42, M.STEEL, 0.01);
    rail(fix, [[H.x0, H.y1 + t, H.z - 0.08], [H.x1, H.y1 + t, H.z - 0.08]]); rail(fix, [[H.x0, H.y1 + t, -H.z + 0.08], [H.x1, H.y1 + t, -H.z + 0.08]]);
  }
  // ---- exhaust stack, cut open on our side
  if (opt.stack !== false) {
    const S = STACK, t = 0.1, open = 8.2;
    fix.bb(S.x1, S.x1 + t, S.y0, S.y1, -S.z, S.z, M.CLAD, 0.02); fix.bb(S.x0 - t, S.x0, 2.2, S.y1, -S.z, S.z, M.CLAD, 0.02); fix.bb(S.x0 - t, S.x0, S.y0, -2.1, -S.z, S.z, M.CLAD, 0.02);
    fix.bb(S.x0 - t, S.x1 + t, S.y0, S.y1, -S.z - t, -S.z, M.CLAD, 0.02); fix.bb(S.x0 - t, S.x1 + t, open, S.y1, S.z, S.z + t, M.CLAD, 0.02); fix.bb(S.x0 - t, S.x1 + t, S.y0 - t, S.y0, -S.z - t, S.z + t, M.CLAD, 0.02);
    // hot lining just inside the walls
    fix.bb(S.x1 - 0.03, S.x1 - 0.001, S.y0, S.y1 - 0.05, -S.z, S.z, M.HOTMETAL, 0.002); fix.bb(S.x0, S.x1, S.y0, S.y1 - 0.05, -S.z + 0.001, -S.z + 0.03, M.HOTMETAL, 0.002); fix.bb(S.x0 + 0.001, S.x0 + 0.03, 2.2, S.y1 - 0.05, -S.z, S.z, M.HOTMETAL, 0.002);
    for (const x of [S.x0 - t, S.x1]) fix.bb(x, x + t, x < 10 ? 2.2 : S.y0, open, S.z, S.z + 0.012, M.CUT, 0.004); fix.bb(S.x0 - t, S.x1 + t, open - 0.05, open, S.z, S.z + t + 0.01, M.CUT, 0.004);
    for (let k = 0; k < 4; k++) { const x = S.x0 + 0.42 + k * 0.655; fix.bb(x - 0.09, x + 0.09, 5.2, 8.6, -S.z + 0.05, S.z - 0.12, M.HOTMETAL, 0.07); }
    for (const y of [2.6, 5.4, 8.4, 10.8, 12.9]) { const q = 0.09; fix.bb(S.x0 - t - q, S.x0 - t, y - 0.08, y + 0.08, -S.z - 0.2, S.z + (y > open ? 0.2 : 0), M.STEEL, 0.01); fix.bb(S.x1 + t, S.x1 + t + q, y - 0.08, y + 0.08, -S.z - 0.2, S.z + (y > open ? 0.2 : 0), M.STEEL, 0.01); if (y > open) fix.bb(S.x0 - t - q, S.x1 + t + q, y - 0.08, y + 0.08, S.z + t, S.z + t + q, M.STEEL, 0.01); }
    // platform and ladder
    fix.bb(S.x1 + t, S.x1 + 1.2, 8.5, 8.58, -S.z, S.z, M.GALV, 0.01); rail(fix, [[S.x1 + 1.15, 8.58, -S.z], [S.x1 + 1.15, 8.58, S.z]]); rail(fix, [[S.x1 + 0.15, 8.58, S.z], [S.x1 + 1.15, 8.58, S.z]]);
    for (const z of [1.0, 1.5]) fix.cyl([S.x1 + 0.35, FLOOR, z], [S.x1 + 0.35, 9.4, z], 0.03, M.YELLOW, 8); for (let y = FLOOR + 0.3; y < 8.6; y += 0.3) fix.cyl([S.x1 + 0.35, y, 1.0], [S.x1 + 0.35, y, 1.5], 0.018, M.YELLOW, 6);
  }
  // ---- skid, feet, foundation, walkway
  for (const z of [-1.75, 1.75]) { fix.bb(-14.6, 9.2, -2.22, -2.14, z - 0.2, z + 0.2, M.STEEL, 0.01); fix.bb(-14.6, 9.2, -2.6, -2.52, z - 0.2, z + 0.2, M.STEEL, 0.01); fix.bb(-14.6, 9.2, -2.55, -2.18, z - 0.035, z + 0.035, M.STEEL, 0.005); for (let x = -14.2; x < 9.2; x += 1.17) fix.bb(x - 0.02, x + 0.02, -2.52, -2.2, z - 0.19, z + 0.19, M.STEEL, 0.004); }
  for (let x = -14.2; x < 9.2; x += 2.34) fix.bb(x - 0.12, x + 0.12, -2.55, -2.2, -1.75, 1.75, M.STEEL, 0.01);
  for (const [x, r] of [[-2.05, 1.45], [2.85, 2.5], [6.36, 2.05], [8.6, 2.1]]) for (const z of [-1, 1]) { const zz = z * Math.min(1.5, r * 0.72); fix.bb(x - 0.14, x + 0.14, -2.14, -Math.sqrt(Math.max(0.05, r * r - zz * zz)) + 0.1, zz - 0.16, zz + 0.16, M.STEEL, 0.02); }
  fix.bb(-15.2, 13.2, FLOOR, -2.6, -2.6, 2.4, M.CONCRETE, 0.05);
  { const z = 3.55, y = -1.7; fix.bb(-4.4, 9.0, y - 0.05, y, z - 0.45, z + 0.45, M.GALV, 0.01); for (let x = -4.2; x < 9; x += 2.6) for (const dz of [-0.38, 0.38]) fix.bb(x - 0.04, x + 0.04, FLOOR, y, z + dz - 0.04, z + dz + 0.04, M.STEEL, 0.005); }

  return { fix: fix.data(), rot: rot.data(), cov: cov.data(), comp: cc, turb: tc };
}

export const PYL = [[-34, FLOOR, -26], [-62, FLOOR, -72], [-104, FLOOR, -140], [-170, FLOOR, -240]];
function sag(a, b, d, n = 18) { return Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - 4 * d * t * (1 - t), lerp(a[2], b[2], t)]; }); }
function rail(m, [a, b]) {
  const n = Math.max(1, Math.round(Math.hypot(...sub(b, a)) / 1.2));
  for (let i = 0; i <= n; i++) { const p = add(a, mul(sub(b, a), i / n)); m.cyl(p, add(p, [0, 1.05, 0]), 0.022, M.YELLOW, 8); }
  for (const h of [0.55, 1.05]) m.cyl(add(a, [0, h, 0]), add(b, [0, h, 0]), 0.022, M.YELLOW, 8);
}
function pylon(m, p, h) {
  const w = (y) => 1.7 * (1 - y / h) ** 1.3 + 0.28, at = (y, sx, sz) => [p[0] + sx * w(y), p[1] + y, p[2] + sz * w(y)], L = [0, 3.4, 6.4, 9, 11.2, 13, 14.6, 16, h];
  for (let i = 0; i < L.length - 1; i++) for (const [a, b] of [[[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]], [[-1, 1], [1, 1]]]) {
    m.cyl(at(L[i], ...a), at(L[i + 1], ...a), 0.07, M.PYLON, 4); m.cyl(at(L[i], ...a), at(L[i + 1], ...b), 0.045, M.PYLON, 4); m.cyl(at(L[i], ...b), at(L[i + 1], ...a), 0.045, M.PYLON, 4);
  }
  for (const y of [13.6, 15.6]) { const s = y > 15 ? 2.2 : 3.4; m.cyl([p[0] - s, p[1] + y, p[2]], [p[0] + s, p[1] + y, p[2]], 0.09, M.PYLON, 4); for (const q of [-1, 1]) m.cyl([p[0] + q * s, p[1] + y, p[2]], [p[0] + q * 0.3, p[1] + y + 1.1, p[2]], 0.05, M.PYLON, 4); }
}
