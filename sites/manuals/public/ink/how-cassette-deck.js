// A cassette deck pulled apart: the cassette out in front, the two heads and the pin with its rubber roller below the door, and the
// motor, belt and flywheel lifted out of the top. Played, the tape goes in, the reels turn, the meters jump, and it comes out again.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, part01, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[40, 236], [350, 432], [222, 452], [84, 440], [530, 72]];
const TAU = Math.PI * 2;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.82, 0.98), shut = 1 - apart;
  const run = span(t, 0.28, 0.34) - span(t, 0.72, 0.78), turn = 5 * span(t, 0.28, 0.78);
  const see = eye({ yaw: -0.34, pitch: 0.24, far: 30, scale: 92 + 22 * shut, at: [342 - 14 * shut, 222 - 8 * shut] });
  const s = sheet({ see, seed: 457, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart, open = s.alone || apart > 0.06;
  const W = 1.95, H = 0.78, D = 0.8, F = D + 0.001, dx = -0.95, ring = (c, r, a = 0, b = 1) => arc(c, X, Y, r, a, b);

  // close up, while it plays: the tape sliding past the two heads and squeezed between the pin and the roller
  s.part(null);
  if (!s.alone && run > 0.05) {
    const y = 402, w = (n) => ({ w: n * run, sway: 0 }), roll = -turn * 1.4, c = [438, y + 25];
    s.draw([[150, y], [490, y]], w(1.8));
    for (let i = 0; i < 12; i++) { const x = 150 + part01(i / 12 + turn * 0.5) * 340; s.draw([[x, y - 5], [x + 9, y - 5]], w(1)); }
    for (const [x, r, gaps] of [[214, 17, [0]], [318, 25, [-4, 4]]]) { s.draw([[x - r, y + 52], ...arc([x, y + 4 + r], [1, 0], [0, 1], r, 0.5, 1), [x + r, y + 52], [x - r, y + 52]], w(1.4)); for (const g of gaps) s.draw([[x + g, y + 6], [x + g, y + 20]], w(1.2)); }
    s.draw(arc(c, [1, 0], [0, 1], 23), w(1.5)); s.draw(arc(c, [1, 0], [0, 1], 5), w(1.1)); s.draw([[c[0] + Math.cos(roll * TAU) * 9, c[1] + Math.sin(roll * TAU) * 9], [c[0] + Math.cos(roll * TAU) * 19, c[1] + Math.sin(roll * TAU) * 19]], w(1.2));
    s.draw(arc([438, y - 8], [1, 0], [0, 1], 6), w(1.4));
  }

  // the cassette
  const cx = at(dx, -1.75), cy = at(0.2, 0.42), cz = at(D - 0.02, 1.9);
  s.part(0);
  { const w = 0.62, h = 0.4, left = 0.27 - 0.09 * span(t, 0.28, 0.78) * (1 - span(t, 0.9, 0.97)), right = 0.43 - left;
    for (const [x, r] of [[-0.27, left], [0.27, right]]) { const c = [cx + x, cy + 0.06, cz];
      for (let i = 0; i < 6; i++) { const g = (i / 6 - turn * 0.3) * TAU; s.draw([[c[0] + Math.cos(g) * 0.045, c[1] + Math.sin(g) * 0.045, cz], [c[0] + Math.cos(g) * 0.085, c[1] + Math.sin(g) * 0.085, cz]], { w: 1.1, sway: 0 }); }
      s.draw(ring(c, 0.09), { w: 1, sway: 0 }); if (x < 0) s.draw(ring(c, r * 0.72, -0.2, 0.2), { w: 0.8, sway: 0 }); else s.draw(ring(c, r * 0.72 + 0.03, 0.3, 0.7), { w: 0.8, sway: 0 }); }
    s.draw(bend([[cx - 0.46, cy + 0.2, cz], [cx - 0.46, cy - 0.08, cz], [cx + 0.46, cy - 0.08, cz], [cx + 0.46, cy + 0.2, cz]], 0.12, true), { w: 0.9 });
    s.draw([[cx - 0.5, cy + 0.3, cz], [cx + 0.42, cy + 0.3, cz]], { w: 0.8 });
    s.draw([[cx - 0.4, cy - h, cz], [cx - 0.34, cy - 0.22, cz], [cx + 0.34, cy - 0.22, cz], [cx + 0.4, cy - h, cz]], { w: 0.9, sway: 0 });
    if (open) s.box([cx - w, cy - h, cz - 0.16], [cx + w, cy + h, cz], { w: 1.35 }); else { const f = [[cx - w, cy + h, cz], [cx - w, cy - h, cz], [cx + w, cy - h, cz], [cx + w, cy + h, cz], [cx - w, cy + h, cz]]; s.draw(f, { w: 1.1 }); s.cover(f); } }

  // under it, left to right: erase head, play head, pin and roller, all pointing up at the open edge of the tape
  const k = at(0.55, 1.85), my = at(-0.38, -1.4), mz = at(D + 0.04, 1.7), mx = at(dx, -1.0), P = (x, y, z = 0) => [mx + x * k, my + y * k, mz + z * k];
  const head = (x, w, h, gap) => { const a = P(x - w, 0, -0.1), b = P(x + w, h, 0.1), top = arc(P(x, h, 0.1), X, Y, w * k, 0, 0.5), all = hull(s.flat([a, [b[0], a[1], b[2]], [a[0], a[1], b[2]], ...top, ...top.map(([p, q, r]) => [p, q, r - 0.2 * k])]));
    for (const g of gap) s.draw([P(x + g, h + w * 0.96, 0.1), P(x + g, h + w * 0.96, -0.1)], { w: 1.4, sway: 0 });
    s.draw([[a[0], a[1], b[2]], ...top.slice().reverse(), [b[0], a[1], b[2]]], { w: 1 }); s.draw([P(x - w, h * 0.55, 0.1), P(x + w, h * 0.55, 0.1)], { w: 0.7, sway: 0 }); s.draw(all, { w: 1.25, round: 0.4, open: 0, lift: 6 }); s.cover(all); };
  if (open) {
    s.part(1);
    s.round({ near: P(0.4, 0.06, 0.13), far: P(0.4, 0.06, -0.06), r: 0.12 * k, bore: 0.035 * k, even: true });
    s.round({ near: P(0.4, 0.23, 0.2), far: P(0.4, 0.23, -0.2), r: 0.035 * k, small: true });
    s.part(2); head(0, 0.11, 0.05, [-0.03, 0.03]);
    s.part(3); head(-0.36, 0.075, 0.05, [0]);
    s.part(null);
    if (!s.alone) s.box([P(-0.56, 0)[0], my - 0.1, mz - 0.2 * k], [P(0.62, 0)[0], my - 0.02, mz + 0.2 * k], { w: 1.2 });
  }

  // the front: door, meters, keys, knobs
  const dy = at(0, -0.18);
  s.part(null);
  if (!s.alone) {
    s.draw(bend([[dx - 0.76, dy + 0.66, F], [dx - 0.76, dy - 0.38, F], [dx + 0.76, dy - 0.38, F], [dx + 0.76, dy + 0.66, F]], 0.05, true), { w: 1.1 });
    if (open) for (const x of [-0.27, 0.27]) { s.draw(ring([dx + x, dy + 0.26, F], 0.07), { w: 1, sway: 0 }); }
    for (const [i, x] of [0.32, 1.12].entries()) { const c = [x, dy + 0.14, F], g = 0.36 - 0.17 * run * (0.55 + 0.45 * Math.sin(t * 90 + i * 1.7) * Math.cos(t * 41 + i)); 
      s.draw(ring(c, 0.36, 0.14, 0.36), { w: 0.9, sway: 0 }); for (let j = 0; j < 6; j++) { const a = (0.15 + j * 0.04) * TAU; s.draw([[x + Math.cos(a) * 0.36, c[1] + Math.sin(a) * 0.36, F], [x + Math.cos(a) * 0.41, c[1] + Math.sin(a) * 0.41, F]], { w: 0.8, sway: 0 }); }
      s.draw([c, [x + Math.cos(g * TAU) * 0.36, c[1] + Math.sin(g * TAU) * 0.36, F]], { w: 1.4, sway: 0 });
      s.draw(bend([[x - 0.35, dy + 0.62, F], [x - 0.35, dy + 0.06, F], [x + 0.35, dy + 0.06, F], [x + 0.35, dy + 0.62, F]], 0.04, true), { w: 1 }); }
    for (const x of [0.12, 0.62, 1.4]) { s.draw([[x, dy - 0.22, F + 0.1], [x, dy - 0.12, F + 0.1]], { w: 1.1, sway: 0 }); s.round({ near: [x, dy - 0.22, F + 0.1], far: [x, dy - 0.22, F], r: 0.13, even: true }); }
    for (let i = 0; i < 5; i++) { const x = dx - 0.72 + i * 0.3; s.draw(bend([[x, dy - 0.48, F], [x, dy - 0.64, F], [x + 0.24, dy - 0.64, F], [x + 0.24, dy - 0.48, F]], 0.02, true), { w: 1, sway: 0 }); }
    if (open) s.draw([[-W + 0.12, dy + H, D - 0.12], [-W + 0.12, dy + H, -D + 0.12], [W - 0.12, dy + H, -D + 0.12], [W - 0.12, dy + H, D - 0.12], [-W + 0.12, dy + H, D - 0.12]], { w: 0.8 });
    s.box([-W, dy - H, -D], [W, dy + H, D], { w: 1.4 });
    for (const x of [-1.6, 1.6]) s.round({ near: [x, dy - H, D - 0.2], far: [x, dy - H - 0.1, D - 0.2], r: 0.13, u: X, v: Z, small: true });
  }

  // motor, belt and flywheel: the flywheel's axle is the steel pin
  if (open) {
    s.part(4);
    const y = at(0, 1.62), z = -0.1, a = [0.1, y, z], b = [1.25, y - 0.12, z];
    s.round({ near: [a[0], y, z + 0.4], far: [a[0], y, z + 0.1], r: 0.045, small: true });
    for (let i = 0; i < 3; i++) { const g = (i / 3) * TAU; s.draw(ring([a[0], y, z + 0.1], 0.36, i / 3, i / 3 + 0.12), { w: 0.8, sway: 0 }); }
    s.draw(ring([a[0], y, z + 0.1], 0.14), { w: 0.9, sway: 0 });
    s.round({ near: [b[0], b[1], z + 0.12], far: [b[0], b[1], z], r: 0.1, small: true });
    const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d), n = [-d[1] / l, d[0] / l];
    s.round({ near: [a[0], y, z + 0.1], far: [a[0], y, z - 0.08], r: 0.52, even: true });
    for (const q of [1, -1]) s.draw([[a[0] + n[0] * 0.52 * q, y + n[1] * 0.52 * q, z + 0.02], [b[0] + n[0] * 0.1 * q, b[1] + n[1] * 0.1 * q, z + 0.05]], { w: 1.5, sway: 0 });
    s.round({ near: [b[0], b[1], z], far: [b[0], b[1], z - 0.5], r: 0.3, even: true });
  }
  return s.pen;
}
