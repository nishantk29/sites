// The aircraft of 4 June 1942, each cut to its own outline so that it can be told from the others: the Zero's long glass and
// round tips, the Val's fixed wheels, the Kate and the Devastator with a torpedo slung below, the Dauntless with its bent-up
// outer wings, the stubby Wildcat. Every one points along +z, is about 1.7 to 3.6 units across, and comes in two cuts: `full`
// for the ones near the eye and `plain`, a few flat faces, for the rest.
import { bake, rgb, shape } from './shape.js';

const C = Object.fromEntries(Object.entries({
  ash: '#d6d2bd', ashLow: '#c3c2b2', green: '#4f6b47', greenLow: '#a9b0a0', cowl: '#25252b', glass: '#7fa6b2', frame: '#33404a', sun: '#c22a22', spin: '#8d3b30',
  blue: '#4d7596', blueLow: '#b9c4c6', slate: '#6583a0', olive: '#6d6c45', oliveLow: '#9fa39a', star: '#f6f1e2', ring: '#17305c', dark: '#2b2f36', steel: '#8d959b', fish: '#59626b',
}).map(([k, v]) => [k, rgb(v)]));

// body: rings from nose to tail [z, half width, up, down, middle]. wing: sections from the root out [x, front, back, height, thickness].
const SPECS = {
  zero: { side: 'japan', top: C.ash, low: C.ashLow, cowl: C.cowl, noseRings: 3,
    body: [[0.62, 0.13, 0.13, 0.13], [0.56, 0.175, 0.17, 0.17], [0.3, 0.18, 0.18, 0.18], [0.28, 0.16, 0.17, 0.17], [-0.15, 0.13, 0.14, 0.14], [-0.8, 0.025, 0.05, 0.03, 0.04]],
    wing: [[0, 0.32, -0.26, -0.09, 0.05], [0.5, 0.29, -0.2, -0.05, 0.04], [0.82, 0.22, -0.1, -0.01, 0.025], [0.93, 0.13, -0.02, 0, 0.012]],
    tail: [0.36, 0.2, -0.72], fin: [[-0.46, 0.09], [-0.62, 0.34], [-0.74, 0.36], [-0.84, 0.16], [-0.8, 0.02]], glass: [0.18, -0.34, 0.1, 0.15, 5], prop: [[0, 0, 0.66, 0.36]] },
  val: { side: 'japan', top: C.ash, low: C.ashLow, cowl: C.cowl, noseRings: 3,
    body: [[0.68, 0.14, 0.14, 0.14], [0.6, 0.19, 0.19, 0.19], [0.36, 0.19, 0.19, 0.19], [0.34, 0.165, 0.17, 0.18], [-0.2, 0.14, 0.14, 0.15], [-0.86, 0.03, 0.05, 0.03, 0.04]],
    wing: [[0, 0.34, -0.34, -0.11, 0.055], [0.42, 0.33, -0.3, -0.09, 0.05], [0.76, 0.24, -0.18, -0.03, 0.035], [0.95, 0.12, -0.04, 0.01, 0.02], [1.02, 0.03, 0.0, 0.015, 0.008]],
    tail: [0.42, 0.22, -0.78], fin: [[-0.2, 0.12], [-0.52, 0.2], [-0.66, 0.42], [-0.78, 0.43], [-0.9, 0.14], [-0.86, 0.02]], glass: [0.2, -0.42, 0.105, 0.15, 6], prop: [[0, 0, 0.72, 0.38]], gear: 0.36, bomb: 0.15 },
  kate: { side: 'japan', top: C.green, low: C.greenLow, cowl: C.cowl, noseRings: 3,
    body: [[0.7, 0.14, 0.14, 0.14], [0.62, 0.185, 0.18, 0.18], [0.38, 0.185, 0.18, 0.18], [0.36, 0.16, 0.16, 0.17], [-0.2, 0.135, 0.14, 0.14], [-0.9, 0.03, 0.05, 0.03, 0.04]],
    wing: [[0, 0.32, -0.3, -0.1, 0.055], [0.4, 0.3, -0.26, -0.1, 0.05], [0.88, 0.2, -0.14, 0.02, 0.03], [1.08, 0.08, -0.05, 0.06, 0.012]],
    tail: [0.42, 0.22, -0.82], fin: [[-0.52, 0.1], [-0.72, 0.42], [-0.84, 0.42], [-0.94, 0.16], [-0.9, 0.02]], glass: [0.26, -0.52, 0.1, 0.16, 7], prop: [[0, 0, 0.74, 0.4]], fish: true, roundelRim: true },
  jake: { side: 'japan', top: C.green, low: C.greenLow, cowl: C.cowl, noseRings: 3,
    body: [[0.7, 0.13, 0.13, 0.13], [0.62, 0.17, 0.17, 0.17], [0.4, 0.17, 0.17, 0.17], [0.38, 0.14, 0.15, 0.15], [-0.2, 0.12, 0.13, 0.13], [-0.95, 0.025, 0.05, 0.03, 0.04]],
    wing: [[0, 0.26, -0.22, -0.08, 0.05], [0.5, 0.24, -0.18, -0.04, 0.04], [1.1, 0.12, -0.08, 0.04, 0.02], [1.22, 0.04, -0.02, 0.05, 0.01]],
    tail: [0.4, 0.2, -0.86], fin: [[-0.55, 0.09], [-0.75, 0.38], [-0.88, 0.38], [-0.97, 0.12], [-0.92, 0.02]], glass: [0.24, -0.5, 0.095, 0.14, 6], prop: [[0, 0, 0.74, 0.36]], floats: 0.42, roundelRim: true },
  dauntless: { side: 'america', top: C.blue, low: C.blueLow, noseRings: 3,
    body: [[0.64, 0.15, 0.15, 0.15], [0.58, 0.19, 0.18, 0.18], [0.36, 0.19, 0.18, 0.18], [0.34, 0.17, 0.17, 0.18], [-0.2, 0.14, 0.15, 0.15], [-0.86, 0.03, 0.06, 0.03, 0.04]],
    wing: [[0, 0.34, -0.3, -0.12, 0.055], [0.38, 0.33, -0.3, -0.12, 0.055], [0.86, 0.14, -0.18, 0.02, 0.03], [0.99, 0.02, -0.12, 0.05, 0.012]],
    tail: [0.42, 0.25, -0.76], fin: [[-0.36, 0.13], [-0.6, 0.22], [-0.7, 0.42], [-0.82, 0.42], [-0.92, 0.12], [-0.86, 0.02]], glass: [0.2, -0.46, 0.11, 0.16, 6], prop: [[0, 0, 0.69, 0.38]], bomb: 0.17 },
  devastator: { side: 'america', top: C.slate, low: C.blueLow, noseRings: 3,
    body: [[0.7, 0.16, 0.16, 0.16], [0.62, 0.2, 0.19, 0.19], [0.42, 0.2, 0.19, 0.19], [0.4, 0.18, 0.18, 0.19], [-0.25, 0.155, 0.17, 0.16], [-0.94, 0.04, 0.07, 0.03, 0.04]],
    wing: [[0, 0.4, -0.36, -0.13, 0.08], [0.5, 0.37, -0.33, -0.11, 0.07], [0.98, 0.25, -0.25, -0.04, 0.05], [1.12, 0.12, -0.14, -0.01, 0.02]],
    tail: [0.44, 0.27, -0.84], fin: [[-0.5, 0.13], [-0.62, 0.3], [-0.78, 0.42], [-0.92, 0.36], [-1.0, 0.14], [-0.94, 0.02]], glass: [0.34, -0.62, 0.115, 0.17, 9], prop: [[0, 0, 0.75, 0.42]], fish: true },
  wildcat: { side: 'america', top: C.blue, low: C.blueLow, noseRings: 2,
    body: [[0.56, 0.18, 0.18, 0.19], [0.5, 0.215, 0.21, 0.23], [0.2, 0.21, 0.21, 0.24], [-0.15, 0.155, 0.17, 0.2], [-0.72, 0.04, 0.07, 0.04, 0.03]],
    wing: [[0, 0.26, -0.24, 0.02, 0.05], [0.4, 0.26, -0.22, 0.03, 0.045], [0.84, 0.21, -0.17, 0.06, 0.03], [0.9, 0.14, -0.14, 0.065, 0.015]],
    tail: [0.36, 0.22, -0.64], fin: [[-0.36, 0.13], [-0.52, 0.4], [-0.7, 0.42], [-0.77, 0.12], [-0.72, 0.01]], glass: [0.12, -0.16, 0.11, 0.14, 3], prop: [[0, 0, 0.61, 0.36]] },
  avenger: { side: 'america', top: C.blue, low: C.blueLow, noseRings: 3,
    body: [[0.82, 0.18, 0.18, 0.18], [0.74, 0.23, 0.22, 0.24], [0.5, 0.23, 0.22, 0.27], [0.48, 0.21, 0.21, 0.27], [-0.3, 0.19, 0.2, 0.28], [-0.6, 0.12, 0.15, 0.12], [-1.05, 0.04, 0.07, 0.04, 0.05]],
    wing: [[0, 0.36, -0.36, -0.08, 0.07], [0.42, 0.35, -0.33, -0.08, 0.065], [1.12, 0.2, -0.18, 0.06, 0.035], [1.2, 0.12, -0.14, 0.07, 0.015]],
    tail: [0.5, 0.3, -0.94], fin: [[-0.55, 0.16], [-0.74, 0.5], [-0.94, 0.53], [-1.08, 0.16], [-1.04, 0.02]], glass: [0.34, -0.5, 0.125, 0.19, 6], prop: [[0, 0, 0.87, 0.45]], turret: [0, 0.26, -0.56, 0.13], fish: true },
  b26: { side: 'america', top: C.olive, low: C.oliveLow, noseRings: 0,
    body: [[1.2, 0.05, 0.05, 0.05], [1.05, 0.17, 0.17, 0.17], [0.6, 0.23, 0.24, 0.23], [-0.4, 0.2, 0.22, 0.2], [-1.25, 0.05, 0.1, 0.05, 0.08]],
    wing: [[0, 0.42, -0.1, 0.1, 0.06], [0.5, 0.4, -0.08, 0.11, 0.055], [1.3, 0.22, 0.0, 0.13, 0.025], [1.38, 0.14, 0.03, 0.13, 0.01]],
    tail: [0.6, 0.28, -1.1], fin: [[-0.62, 0.17], [-0.94, 0.72], [-1.16, 0.76], [-1.3, 0.2], [-1.22, 0.04]], glass: [0.78, 0.42, 0.13, 0.17, 3], prop: [[0.48, 0.04, 0.72, 0.44], [-0.48, 0.04, 0.72, 0.44]], pods: 0.14, turret: [0, 0.24, -0.5, 0.12], fish: true },
  b17: { side: 'america', top: C.olive, low: C.oliveLow, noseRings: 0,
    body: [[1.32, 0.05, 0.05, 0.05], [1.18, 0.15, 0.15, 0.15], [0.6, 0.2, 0.22, 0.2], [-0.4, 0.18, 0.2, 0.18], [-1.4, 0.04, 0.07, 0.04, 0.08]],
    wing: [[0, 0.52, -0.22, -0.08, 0.08], [0.6, 0.44, -0.18, -0.04, 0.065], [1.72, 0.14, -0.06, 0.05, 0.025], [1.82, 0.06, -0.02, 0.055, 0.01]],
    tail: [0.72, 0.32, -1.2], fin: [[-0.2, 0.18], [-0.75, 0.3], [-1.05, 0.72], [-1.28, 0.74], [-1.45, 0.2], [-1.36, 0.04]], glass: [0.72, 0.4, 0.11, 0.15, 3], prop: [0.42, 0.86, -0.42, -0.86].map((x) => [x, -0.02, 0.74 - Math.abs(x) * 0.12, 0.36]), pods: 0.12, turret: [0, 0.22, 0.24, 0.11] },
  pby: { side: 'america', top: C.blue, low: C.blueLow, noseRings: 0,
    body: [[0.95, 0.05, 0.08, 0.05, -0.1], [0.75, 0.18, 0.18, 0.18, -0.12], [0.2, 0.2, 0.2, 0.22, -0.1], [-0.4, 0.14, 0.16, 0.14, -0.06], [-1.15, 0.04, 0.08, 0.05, 0.06]],
    wing: [[0, 0.4, -0.18, 0.36, 0.06], [0.9, 0.4, -0.16, 0.37, 0.055], [1.68, 0.26, -0.06, 0.38, 0.025], [1.76, 0.16, 0, 0.38, 0.01]],
    tail: [0.6, 0.32, -0.95], fin: [[-0.72, 0.1], [-0.86, 0.56], [-1.08, 0.6], [-1.24, 0.24], [-1.16, 0.04]], glass: [0.62, 0.36, 0.1, 0.12, 3], prop: [[0.34, 0.4, 0.62, 0.36], [-0.34, 0.4, 0.62, 0.36]], pods: 0.11, pylon: true },
};

function cut(s, plain) {
  const m = shape(), n = plain ? 5 : 10, cowl = s.cowl || s.top;
  const body = plain ? [s.body[0], s.body[Math.min(2, s.body.length - 2)], s.body[s.body.length - 1]] : s.body;
  m.tube(body, n, (i, a) => (!plain && i < s.noseRings ? cowl : a > 0.3 && a < 0.7 ? s.low : s.top));
  const [nz, nw, nu, nd, nm = 0] = s.body[0];
  // The blunt front of the engine.
  for (let k = 1; k < n - 1; k++) { const at = (q) => { const a = (q / n) * Math.PI * 2, c = Math.cos(a); return [Math.sin(a) * nw, nm + (c > 0 ? c * nu : c * nd), nz]; }; m.tri(at(0), at(k + 1), at(k), s.noseRings ? C.dark : C.glass); }
  m.wing(plain ? [s.wing[0], s.wing[s.wing.length - 2]] : s.wing, s.top, s.low);
  const [half, chord, tz] = s.tail;
  m.wing(plain ? [[0, tz + chord, tz, 0.05, 0.02], [half, tz + chord * 0.5, tz, 0.05, 0.015]] : [[0, tz + chord, tz - 0.02, 0.05, 0.025], [half * 0.8, tz + chord * 0.55, tz - 0.01, 0.05, 0.02], [half, tz + chord * 0.3, tz + 0.02, 0.05, 0.01]], s.top, s.low);
  m.plate(0, plain ? 0.02 : 0.025, s.fin, s.top);
  // The glasshouse, with its frames.
  const [front, back, wide, up, bars] = s.glass, foot = 0.1;
  const arch = (z, k) => { const e = Math.min(1, Math.min((front - z) * 5, (z - back) * 4) + 0.12), a = (k / 4 - 0.5) * Math.PI; return [Math.sin(a) * wide, foot + Math.cos(a) * up * e, z]; };
  if (plain) m.plate(0, wide * 0.8, [[front, foot], [front - 0.12, foot + up], [back + 0.14, foot + up * 0.9], [back, foot]], C.glass);
  else for (let i = 0; i < bars; i++) {
    const a = front + ((back - front) * i) / bars, b = front + ((back - front) * (i + 1)) / bars, f = b + (front - back) * 0.022;
    for (let k = 0; k < 4; k++) { m.quad(arch(a, k), arch(a, k + 1), arch(f, k + 1), arch(f, k), C.glass); m.quad(arch(f, k), arch(f, k + 1), arch(b, k + 1), arch(b, k), C.frame); }
  }
  const [mx, mf, mb, my, mt] = s.wing[s.wing.length - 2], x = mx * 0.82, z = (mf + mb) / 2 + 0.03, y = my + mt + 0.022, r = (mf - mb) * (s.side === 'japan' ? 0.42 : 0.48);
  for (const e of [-1, 1]) {
    if (s.side === 'japan') { if (s.roundelRim && !plain) m.disc(e * x, y - 0.006, z, r * 1.14, C.star, 12); m.disc(e * x, y, z, r, C.sun, plain ? 6 : 14); }
    else { m.disc(e * x, y - 0.006, z, r, C.ring, plain ? 6 : 14); if (!plain) m.star(e * x, y, z, r * 0.96, C.star); else m.disc(e * x, y, z, r * 0.5, C.star, 5); }
    if (plain) continue;
    const bz = s.body[s.body.length - 2][0] - 0.06, bw = s.body[s.body.length - 2][1] + 0.004, br = bw * 0.72;
    m.badge(e * bw, 0.02, bz, br, e, s.side === 'japan' ? C.sun : C.ring); if (s.side === 'america') m.badge(e * (bw + 0.004), 0.02, bz, br * 0.55, e, C.star, 5);
    if (s.gear) { m.plate(e * s.gear, 0.05, [[0.36, -0.13], [0.4, -0.36], [0.26, -0.44], [0.1, -0.38], [0.06, -0.13]], s.top); m.plate(e * s.gear, 0.03, [[0.36, -0.42], [0.3, -0.5], [0.2, -0.5], [0.16, -0.42]], C.dark); }
    if (s.floats) { m.plate(e * s.floats, 0.07, [[0.95, -0.38], [0.8, -0.34], [-0.6, -0.36], [-0.75, -0.4], [0.1, -0.52], [0.75, -0.5]], s.top); for (const q of [0.3, -0.12]) m.plate(e * s.floats, 0.02, [[q + 0.04, -0.1], [q - 0.04, -0.1], [q - 0.04, -0.38], [q + 0.04, -0.38]], s.top); }
  }
  for (const [px, py, pz, pr] of s.prop) {
    if (s.pods && !plain) for (let k = 0; k < 6; k++) { const at = (q, zz, g) => { const a = (q / 6) * Math.PI * 2; return [px + Math.sin(a) * s.pods * g, py + Math.cos(a) * s.pods * g, zz]; }; m.quad(at(k, pz - 0.03, 1), at(k + 1, pz - 0.03, 1), at(k + 1, pz - 0.6, 0.5), at(k, pz - 0.6, 0.5), k < 1 || k > 4 ? s.top : s.low); m.tri([px, py, pz], at(k + 1, pz - 0.03, 1), at(k, pz - 0.03, 1), C.dark); }
    else if (s.pods) m.box(px, py - 0.08, pz - 0.25, 0.18, 0.18, 0.45, s.top);
    m.prop(px, py, pz + 0.02, pr);
  }
  if (plain) return bake(m);
  if (s.pylon) m.box(0, 0.05, 0.12, 0.12, 0.3, 0.4, s.top);
  if (s.turret) { const [tx, ty, tzz, tr] = s.turret; m.drum(tx, ty - tr * 0.8, tzz, tr, tr * 0.9, C.glass, C.frame, 8, tr * 0.7); }
  if (s.fish) { m.tube([[0.52, 0.02, 0.02, 0.02, -0.3], [0.46, 0.055, 0.055, 0.055, -0.3], [-0.42, 0.055, 0.055, 0.055, -0.3], [-0.6, 0.01, 0.01, 0.01, -0.3]], 6, () => C.fish); m.plate(0, 0.06, [[-0.5, -0.24], [-0.6, -0.24], [-0.6, -0.36], [-0.5, -0.36]], C.dark); }
  if (s.bomb) m.tube([[0.3, 0.01, 0.01, 0.01, -0.27], [0.2, 0.06, 0.06, 0.06, -0.27], [-0.02, 0.06, 0.06, 0.06, -0.27], [-0.16, 0.02, 0.02, 0.02, -0.27]], 6, () => C.dark);
  return bake(m);
}

export const buildCraft = () => Object.fromEntries(Object.entries(SPECS).map(([k, s]) => [k, { full: cut(s, false), plain: cut(s, true) }]));
