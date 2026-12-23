// Streamlines through the machine, sampled by travel time, and the thin streaks that ride them.
import { spline, lerp } from './geom.js';
import { hubR, tipR, canTh, CAN, NCAN, TURB } from './scene.js';
const TAU = Math.PI * 2;
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const cyl = (x, r, th) => [x, r * Math.cos(th), r * Math.sin(th)];

function line() {
  const u = rnd(), v = rnd() * 2 - 1, eta = 0.05 + 0.9 * rnd(), P = [], S = []; // S: display speed at each point
  const p = (q, s) => { P.push(q); S.push(s); };
  const yh = 6.7 + u * 3.5, xd = lerp(-4.7, -3.1, u), z = v * 1.45;
  p([-19 - rnd() * 3, 8.4 + (u - 0.5) * 9, v * 5.5], 3.0); p([-15, 8.4 + (u - 0.5) * 6.4, v * 3.8], 3.2); p([-11.4, yh, v * 2.2], 3.4); p([-9.6, yh, v * 2.05], 3.2); p([-7.6, yh, v * 2.0], 3.2);
  p([lerp(-5.9, -5.2, u), yh - 0.1 - 0.2 * u, v * 1.8], 3.4); p([lerp(-4.95, -3.45, u), lerp(6.2, 8.9, u) , v * 1.6], 3.7); p([xd, lerp(5.3, 6.6, u), z], 4.2); p([xd, 4.2, z], 4.4); p([xd, 2.9, z], 4.2);
  const th0 = v * Math.PI, side = Math.min(1.6, 1.0 + 0.6 * Math.abs(Math.sin(th0)));
  p(cyl(lerp(-4.2, -3.6, eta), 1.55, th0 * 0.72), 3.6);
  const r0 = lerp(hubR(-2.5) + 0.04, tipR(-2.5) - 0.04, eta); p(cyl(-3.15, lerp(r0, 1.35, 0.35), th0 * 0.96), 3.2);
  let th = th0; for (let x = -2.5; x < 1.45; x += 0.28) { th = th0 + 0.13 * (x + 2.5); p(cyl(x, lerp(hubR(x) + 0.02, tipR(x) - 0.02, eta), th), 1.9); }
  // out round the cans, back to their heads, in at the front, along the flame
  let i = Math.floor((((th % TAU) + TAU) % TAU) / TAU * NCAN); const base = Math.floor(th / TAU) * TAU, tc = base + canTh(i), g = tc + (th > tc ? 0.5 : -0.5) * TAU / NCAN * 0.98;
  p(cyl(1.75, 0.98, lerp(th, g, 0.25)), 1.7); p(cyl(2.25, 1.08, lerp(th, g, 0.7)), 1.6); p(cyl(2.62, 1.38, g), 1.6); p(cyl(2.5, 1.85, g), 1.7); p(cyl(2.2, 2.2, lerp(g, tc, 0.2)), 1.8); p(cyl(1.86, 2.27, lerp(g, tc, 0.6)), 1.9);
  const jt = (rnd() - 0.5) * 0.14, jr = (rnd() - 0.5) * 0.22; p(cyl(1.8, 2.06 + jr * 0.6, tc + jt * 0.5), 2.2); const nCan0 = P.length;
  for (const s of [0.25, 0.5, 0.75, 1]) p(cyl(lerp(CAN.ax, CAN.bx, s), lerp(CAN.ar, CAN.br, s) + jr, tc + jt), 2.8);
  const w = TAU / NCAN, th1 = tc + (rnd() - 0.5) * w * 0.94, e2 = 0.05 + 0.9 * rnd(); p(cyl(3.65, 1.2 + jr * 0.6, lerp(tc, th1, 0.6)), 3.6);
  for (let x = 4.0; x < 6.5; x += 0.2) p(cyl(x, lerp(0.92, tipR(x) - 0.02, e2), th1 + 0.42 * (x - 4) + 0.05 * Math.sin((x - 4) * 7.5)), 4.4);
  const t2 = th1 + 1.05; for (const x of [7.1, 7.9, 8.7]) p(cyl(x, lerp(lerp(0.84, 0.3, (x - 6.5) / 2.8), lerp(1.7, 1.95, (x - 6.5) / 3), e2), t2 + 0.1 * (x - 6.5)), 4.2);
  const last = P[P.length - 1], xs = lerp(11.95, 9.85, (last[1] + 1.95) / 3.9), zs = last[2] * 0.94;
  p([lerp(last[0], xs, 0.55), last[1] * 0.92 + 0.1, zs], 3.8); p([xs, Math.max(last[1], -1.2) + 1.6, zs], 3.8); for (const y of [4, 6.5, 9.5, 13]) p([xs, y, zs * 0.95], 4.2);
  p([lerp(xs, 11.2, 0.3) + 0.9, 16, zs * 0.95], 3.4); p([lerp(xs, 11.2, 0.4) + 2.4, 19.5, zs * 1.1], 2.8);
  const per = 5, Q = spline(P, per), T = new Float32Array(Q.length); let t = 0; const marks = [];
  for (let k = 1; k < Q.length; k++) { const j = Math.min(S.length - 1, Math.floor(k / per)), s = lerp(S[j], S[Math.min(S.length - 1, j + 1)], (k % per) / per); t += Math.hypot(Q[k][0] - Q[k - 1][0], Q[k][1] - Q[k - 1][1], Q[k][2] - Q[k - 1][2]) / s; T[k] = t; }
  const K = new Float32Array(Q.length); // stage along the path: 0 outside, 1 filter, 2 compressor in, 3 compressor out, 4 can, 5 turbine in, 6 turbine out, 7 stack mouth, 8 gone
  const iComp = 11 * per, nC = P.findIndex((q, k) => k > 12 && q[0] > 1.6), iTurb = nCan0 + 5;
  const keys = [[0, 0], [3 * per, 1], [12 * per, 2], [nC * per, 3], [nCan0 * per, 4], [iTurb * per, 5], [(iTurb + 13) * per, 6], [(P.length - 3) * per, 7], [(P.length - 1) * per, 8]];
  for (let k = 0; k < Q.length; k++) { let a = 0; while (a < keys.length - 2 && k > keys[a + 1][0]) a++; K[k] = keys[a][1] + Math.min(1, (k - keys[a][0]) / Math.max(1, keys[a + 1][0] - keys[a][0])); }
  return { Q, T, K, total: t };
}

const ramp = (stops, k) => { let i = 0; while (i < stops.length - 2 && k > stops[i + 1][0]) i++; const a = stops[i], b = stops[i + 1], t = Math.max(0, Math.min(1, (k - a[0]) / (b[0] - a[0]))); return a[1].map((v, c) => v + (b[1][c] - v) * t); };
const COLD = [0.42, 0.74, 1.0];
const COL = [[0, COLD], [2, COLD], [2.45, [0.62, 0.80, 0.95]], [3, [1.0, 0.80, 0.55]], [4, [1.0, 0.72, 0.42]], [4.4, [1.0, 0.62, 0.25]], [5, [1.0, 0.60, 0.24]], [6, [1.0, 0.40, 0.13]], [7, [0.85, 0.27, 0.10]], [8, [0.6, 0.25, 0.14]]];
const AMP = [[0, [0]], [0.35, [0.95]], [1, [1.0]], [2, [1.0]], [3, [1.35]], [3.9, [0.75]], [4.2, [0.25]], [4.8, [0.35]], [5.1, [1.25]], [6, [0.85]], [7, [0.35]], [8, [0]]];
const WID = [[0, [0.022]], [1.6, [0.018]], [2.2, [0.011]], [3, [0.0085]], [4, [0.010]], [5, [0.010]], [6, [0.013]], [8, [0.026]]];

const LINES = 1500, SEG = 12;
export class Flow {
  constructor(count = 7000) {
    this.lines = Array.from({ length: LINES }, line); this.count = count;
    this.parts = Array.from({ length: count }, (_, i) => { const l = this.lines[i % LINES]; return { l, o: rnd() * l.total, tail: 0.10 + 0.2 * rnd() * rnd(), b: 0.35 + 1.0 * rnd() * rnd() }; });
    this.buf = new Float32Array(count * SEG * 6 * 12); this.n = 0;
  }
  at(l, t) { const T = l.T; let a = 0, b = T.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (T[m] <= t) a = m; else b = m; } const f = Math.max(0, Math.min(1, (t - T[a]) / (T[b] - T[a] || 1))), p = l.Q[a], q = l.Q[b]; return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f, l.K[a] + (l.K[b] - l.K[a]) * f]; }
  // time in film seconds; front: how far along the path the air has got; amp: brightness; tint 0..1 lets the compressor glow
  update(time, front, amp) {
    const d = this.buf; let n = 0; if (amp <= 0) { this.n = 0; return; }
    for (const P of this.parts) {
      const L = P.l.total, s0 = (P.o + time) % L, pts = [];
      const k0 = this.at(P.l, s0)[3]; if (k0 - 0.6 > front) continue;
      for (let i = 0; i <= SEG; i++) pts.push(this.at(P.l, Math.max(0, s0 - P.tail * (1 + (k0 < 1.6 ? 1.1 : 0)) * i / SEG)));
      const V = (i, side) => { const p = pts[i], q = pts[Math.min(SEG, i + 1)], r = pts[Math.max(0, i - 1)], f = i / SEG, k = p[3], vis = Math.max(0, Math.min(1, (front - k) / 0.12 + 0.5)); const c = ramp(COL, k), a = ramp(AMP, k)[0] * P.b * amp * vis * (1 - f) * Math.min(1, f * 6 + 0.25), w = ramp(WID, k)[0] * (1 - 0.6 * f); d[n++] = p[0]; d[n++] = p[1]; d[n++] = p[2]; d[n++] = r[0] - q[0] || 1e-5; d[n++] = r[1] - q[1]; d[n++] = r[2] - q[2]; d[n++] = c[0]; d[n++] = c[1]; d[n++] = c[2]; d[n++] = a; d[n++] = w; d[n++] = side; };
      for (let i = 0; i < SEG; i++) { V(i, -1); V(i, 1); V(i + 1, 1); V(i, -1); V(i + 1, 1); V(i + 1, -1); }
    }
    this.n = n / 12;
  }
}
