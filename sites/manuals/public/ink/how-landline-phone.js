// A desk telephone pulled apart: handset lifted with its curly cord, the shell with its two hook buttons, the keypad out in front, and
// the plate with the bell and the circuit. Played, it goes together, the bell rings, the handset comes up, keys go down, and it opens again.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, sweep, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[196, 60], [478, 172], [50, 300], [246, 436], [462, 418]];
const TAU = Math.PI * 2;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.2) + span(t, 0.82, 0.98), shut = 1 - apart;
  const ring = (span(t, 0.24, 0.27) - span(t, 0.4, 0.43)) * shut, up = span(t, 0.44, 0.52) - span(t, 0.72, 0.8);
  const see = eye({ yaw: -0.45, pitch: 0.42, far: 30, scale: 84 + 26 * shut, at: [328, 236 + 40 * shut] });
  const s = sheet({ see, seed: 449, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart, open = s.alone || apart > 0.06;

  // the handset: a bar with a round cup at each end, and the cord
  const buzz = Math.sin(t * 260) * 0.018 * ring, hy = at(0.98 + 0.62 * up, 2.05) + buzz, hz = at(-0.5, -0.2);
  s.part(0);
  { const cup = (x) => { const n = [x, hy - 0.2, hz], f = [x, hy + 0.06, hz]; s.round({ near: f, far: n, r: 0.27, r2: 0.34, u: X, v: Z, even: true }); };
    if (s.alone || (up > 0.6 && t > 0.5)) for (const [x, k] of [[-1.0, -1], [1.0, 1]]) for (const r of [0.5, 0.64]) s.draw(arc([x, hy - 0.16, hz], X, Y, r, k < 0 ? 0.52 : 0.84, k < 0 ? 0.66 : 0.98), { w: 1.2, sway: 0 });
    const bar = [[-1.02, hy + 0.05, hz], [-0.7, hy + 0.26, hz], [0, hy + 0.32, hz], [0.7, hy + 0.26, hz], [1.02, hy + 0.05, hz]];
    s.hose(sweep(...bar), 26, { w: 1.3, sway: 0.2 });
    cup(-1.0); cup(1.0);
    // coiled cord from the left cup to the body
    if (!s.alone) { const a = [-1.0, hy - 0.22, hz], b = [-1.12, at(-0.22, 0.3), at(0.3, 0.5)], mid = [-1.62, Math.min(a[1], b[1]) + 0.1, hz + 0.5], path = s.flat(sweep(a, mid, b)); const n = 26;
      s.draw(Array.from({ length: n * 12 + 1 }, (_, i) => { const k = i / (n * 12) * (path.length - 1), j = Math.min(path.length - 2, Math.floor(k)), f = k - j, g = i / 12 * TAU; return [path[j][0] + (path[j + 1][0] - path[j][0]) * f + Math.cos(g) * 7, path[j][1] + (path[j + 1][1] - path[j][1]) * f + Math.sin(g) * 4]; }), { w: 0.8, sway: 0 }); } }

  // the keypad, twelve keys on a sloping plate
  const by = at(0, 0.36), slope = (x, h) => { const f = h; return [x, by - 0.16 + f * 0.62, 1.12 - f * 1.12]; };
  const key = Math.floor((t - 0.53) / 0.035), press = t > 0.53 && t < 0.7 ? [1, 5, 9, 4, 10][key] ?? -1 : -1;
  s.part(2);
  { const o = [at(0, -1.7), at(0.02, -0.56), at(0.02, 0.9)], p = (x, h, k = 0) => slope(x, h).map((v, i) => v + o[i] + [0, 0.87, 0.48][i] * k);
    for (let i = 11; i >= 0; i--) { const c = i % 3, r = 3 - Math.floor(i / 3), x = -0.39 + c * 0.39, h = 0.17 + r * 0.22, k = i === press ? 0.02 : 0.09, q = (e) => bend([p(x - 0.13, h - 0.075, e), p(x + 0.13, h - 0.075, e), p(x + 0.13, h + 0.075, e), p(x - 0.13, h + 0.075, e)], 0.03, true);
      const f = q(k), all = hull(s.flat([...f, ...q(0)])); s.draw(f, { w: 0.9, round: 0.3, open: 0, lift: 4, sway: 0 }); if (open) s.draw(all, { w: 0.9, round: 0.3, open: 0, lift: 4 }); s.cover(all, 1); }
    const f = [p(-0.64, 0.02), p(0.64, 0.02), p(0.64, 0.98), p(-0.64, 0.98), p(-0.64, 0.02)], all = open ? hull(s.flat([...f, ...f.map(([x, y, z]) => [x, y - 0.1, z - 0.05])])) : s.flat(f);
    s.draw(all, { w: 1.1, round: 0.4, open: 0 }); s.cover(all); }

  // the shell: hook buttons in the cradle, then the wedge
  s.part(1);
  { const y = by + 0.62 + 0.13 * Math.max(apart, up);
    for (const x of [0.62, -0.62]) s.round({ near: [x, y + 0.1, -0.44], far: [x, by + 0.5, -0.44], r: 0.09, u: X, v: Z, small: true });
    if (s.alone) { s.box([-0.8, by + 0.4, -0.52], [0.8, by + 0.5, -0.36], { w: 1.1 }); s.draw([[0.9, by + 0.42, -0.44], [1.1, by + 0.42, -0.44]], { w: 1.2 }); s.round({ near: [-0.1, by + 0.4, -0.4], far: [-0.1, by + 0.16, -0.4], r: 0.13, u: X, v: Z, even: true }); } }
  s.part(null);
  if (!s.alone) {
    const w = 1.12, side = (x) => [[x, by - 0.4, 1.2], [x, by - 0.2, 1.2], [x, by + 0.5, 0], [x, by + 0.5, -0.86], [x, by - 0.4, -0.86]];
    for (const x of [-1.0, 1.0]) for (const z of [-0.2, -0.74]) s.box([x - 0.12, by + 0.5, z - 0.07], [x + 0.12, by + 0.74, z + 0.07], { w: 1 });
    s.draw([[-w, by - 0.2, 1.2], [w, by - 0.2, 1.2], [w, by + 0.5, 0], [w, by + 0.5, -0.86]], { w: 0.9 }); s.draw([[w, by - 0.4, 1.2], [w, by - 0.2, 1.2]], { w: 0.9 }); s.draw([[-w, by + 0.5, 0], [w, by + 0.5, 0]], { w: 0.8 });
    const all = hull(s.flat([...side(-w), ...side(w)])); s.draw(all, { w: 1.4, round: 0.5, open: 0 }); s.cover(all);
    if (ring > 0.3) for (const [k, r] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) s.draw(arc([328 + k * (170 + r * 16), 300], [1, 0], [0, 1], 34 + r * 12, k < 0 ? 0.42 : -0.08, k < 0 ? 0.58 : 0.08), { w: 1.5 * ring, sway: 0 });
  }

  // the plate: two gongs with a clapper, and the circuit
  if (open) {
    const y = at(-0.36, -1.55);
    s.part(3);
    { const z = 0.5, swing = s.alone ? 0 : 0;
      s.round({ near: [-0.32 + swing, y + 0.34, z + 0.12], far: [-0.32 + swing, y + 0.2, z + 0.12], r: 0.07, u: X, v: Z, small: true });
      for (const x of [0.06, -0.7]) { s.round({ near: [x, y + 0.42, z], far: [x, y + 0.36, z], r: 0.05, u: X, v: Z, small: true }); const all = hull(s.flat([...arc([x, y + 0.36, z], X, Z, 0.13), ...arc([x, y + 0.28, z], X, Z, 0.27), ...arc([x, y + 0.1, z], X, Z, 0.33)])); s.draw(arc([x, y + 0.36, z], X, Z, 0.13), { w: 0.7, sway: 0 }); s.draw(all, { w: 1.3, round: 0.5, open: 0 }); s.cover(all); }
      s.draw([[-0.32, y + 0.2, z + 0.08], [-0.32, y + 0.16, z - 0.5]], { w: 1.3, sway: 0 });
      s.round({ near: [-0.1, y + 0.24, z - 0.62], far: [-0.54, y + 0.24, z - 0.62], r: 0.16, u: Z, v: Y, even: true, marks: () => { for (let i = 0; i < 7; i++) s.draw(arc([-0.5 + i * 0.06, y + 0.24, z - 0.62], Z, Y, 0.16, -0.05, 0.45), { w: 0.6, sway: 0 }); } }); }
    s.part(4);
    { const x0 = 0.5, x1 = 1.02, z0 = -0.6, z1 = 0.78;
      s.box([0.62, y + 0.1, 0.3], [0.9, y + 0.34, 0.6], { w: 1.1 });
      s.round({ near: [0.72, y + 0.36, -0.08], far: [0.72, y + 0.1, -0.08], r: 0.1, u: X, v: Z, small: true });
      s.box([0.66, y + 0.1, -0.46], [0.92, y + 0.2, -0.28], { w: 1 });
      for (let i = 0; i < 4; i++) s.draw([[0.96, y + 0.1, -0.4 + i * 0.26], [0.86, y + 0.1, -0.4 + i * 0.26]], { w: 1, sway: 0 });
      s.box([x0, y + 0.03, z0], [x1, y + 0.1, z1], { w: 1.2 });
      if (!s.alone) s.hose(sweep([1.02, y + 0.02, -0.4], [1.6, y - 0.05, -0.5], [2.1, y + 0.1, -0.9], [2.6, y, -0.7]), 6, { w: 1 }); }
    s.part(null);
    if (!s.alone) s.box([-1.12, y - 0.07, -0.86], [1.12, y + 0.02, 1.2], { w: 1.3 });
  }
  return s.pen;
}
