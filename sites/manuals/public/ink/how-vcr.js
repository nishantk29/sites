// A video recorder with its lid off and the cassette lifted out: the two posts that pull a loop of tape around the slanted drum,
// the roller that keeps it moving, the sound head, the box. Played, the tape goes in and wraps, the drum spins, and it comes out.
import { eye, arc, bend, span } from './pen.js';
import { sheet, sweep, part01, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[165, 88], [190, 194], [343, 284], [488, 240], [464, 180]];
const TAU = Math.PI * 2;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.82, 0.98), shut = 1 - apart;
  const wrap = s01(t), run = span(t, 0.36, 0.42) - span(t, 0.7, 0.75), turn = 6 * span(t, 0.36, 0.76);
  const see = eye({ yaw: -0.4, pitch: 0.56, far: 30, scale: 98 + 4 * shut, at: [322, 252 + 30 * shut] });
  const s = sheet({ see, seed: 439, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const W = 1.62, D = 1.16, H = 0.3, dy = at(0, -0.86), y = at(0.12, 0.02), out = s.alone ? 1 : wrap;

  // close up: the slanted stripes on the tape
  s.part(null);
  if (!s.alone && run > 0.05) {
    const a = 380, b = 604, slide = part01(t * 10) * 18;
    s.draw([[a, 44], [b, 44]], { w: 1.4 * run, sway: 0 }); s.draw([[a, 96], [b, 96]], { w: 1.4 * run, sway: 0 });
    for (let i = 0; i < 11; i++) { const x = a + 4 + i * 18 + slide; if (x + 26 < b) s.draw([[x, 90], [x + 26, 52]], { w: 1.2 * run, sway: 0 }); }
    s.draw([[a, 102], [b, 102]], { w: 0.8 * run, sway: 0 });
  }

  // the cassette
  s.part(0);
  { const cy = at(0.34, 2.05), z0 = at(0.12, 0.0), z1 = z0 + 0.92;
    for (const [x, r] of [[-0.42, 0.27], [0.42, 0.18]]) {
      const c = [x, cy, z0 + 0.46];
      for (let i = 0; i < 3; i++) { const g = (i / 3 + turn * 0.12) * TAU; s.draw([[c[0] + Math.cos(g) * 0.05, cy, c[2] + Math.sin(g) * 0.05], [c[0] + Math.cos(g) * 0.11, cy, c[2] + Math.sin(g) * 0.11]], { w: 1.1, sway: 0 }); }
      s.draw(arc(c, X, Z, 0.12), { w: 1, sway: 0 }); s.draw(arc(c, X, Z, r), { w: 0.8, sway: 0 });
    }
    s.draw(bend([[-0.76, cy, z0 + 0.8], [-0.76, cy, z0 + 0.14], [0.76, cy, z0 + 0.14], [0.76, cy, z0 + 0.8]], 0.06, true), { w: 0.8 });
    s.box([-0.92, cy - 0.22, z0], [0.92, cy, z1], { w: 1.3 }); }

  // the two posts and the tape between them
  const post = (x) => [x * (0.62 - 0.02 * out), 0.02 - 0.5 * out], L = post(-1), Q = post(1), cz = -0.5, R = 0.4;
  s.part(1);
  for (const p of [L, Q]) { s.round({ near: [p[0], y + 0.34, p[1]], far: [p[0], y + 0.04, p[1]], r: 0.055, u: X, v: Z, small: true }); s.round({ near: [p[0], y + 0.04, p[1]], far: [p[0], y - 0.04, p[1]], r: 0.12, u: X, v: Z, small: true }); }
  if (out > 0.5) for (const h of [0.3, 0.08]) { s.draw([[-0.8, y + h, 0.12], [L[0] - 0.06, y + h, L[1]]], { w: 1, sway: 0 }); s.draw([[0.8, y + h, 0.12], [Q[0] + 0.06, y + h, Q[1]]], { w: 1, sway: 0 }); if (s.alone) s.draw(arc([0, y + h, cz], X, Z, R + 0.02, 0.5, 1), { w: 1, sway: 0 }); }

  // the roller and the steel pin that pull the tape
  s.part(3);
  s.round({ near: [1.02, y + 0.42, -0.06], far: [1.02, y - 0.04, -0.06], r: 0.05, u: X, v: Z, small: true });
  s.round({ near: [1.2, y + 0.32, 0.12], far: [1.2, y + 0.04, 0.12], r: 0.15, u: X, v: Z, even: true });
  s.round({ near: [1.2, y + 0.04, 0.12], far: [1.2, y - 0.04, 0.12], r: 0.06, u: X, v: Z, small: true });
  // the head that does the sound
  s.part(4);
  s.draw([[0.9, y + 0.34, -0.36], [0.9, y + 0.02, -0.36]], { w: 1.4, sway: 0 });
  s.box([0.8, y - 0.02, -0.58], [1.0, y + 0.36, -0.36], { w: 1.15 });

  // the drum, tipped over a little, with a head on its rim
  s.part(2);
  { const tip = 0.16, u = [Math.cos(tip), Math.sin(tip), 0], c = (h) => [-Math.sin(tip) * h, y + h, cz];
    for (let i = 0; i < 3; i++) { const g = (i / 3 + turn) * TAU; s.draw(arc(c(0.42), u, Z, 0.24, g / TAU, g / TAU + 0.16), { w: 0.9, sway: 0 }); }
    s.draw(arc(c(0.42), u, Z, 0.09), { w: 1, sway: 0 });
    s.round({ near: c(0.42), far: c(-0.04), r: R, u, v: Z, even: true, marks: () => { s.draw(arc(c(0.2), u, Z, R, 0, 0.5), { w: 1.3, sway: 0 }); const g = 0.12 + part01(turn) * 0.3; s.draw([[...c(0.2)].map((v, i) => v + u[i] * Math.cos(g * TAU) * R + Z[i] * Math.sin(g * TAU) * R), [...c(0.27)].map((v, i) => v + u[i] * Math.cos(g * TAU) * R + Z[i] * Math.sin(g * TAU) * R)], { w: 2.4, sway: 0 }); if (out > 0.5) for (const h of [0.31, 0.06]) s.draw(arc([0, y + h, cz], X, Z, R, 0.02, 0.48), { w: 0.8, sway: 0 }); } }); }

  // the box: slot, clock, buttons
  s.part(null);
  if (!s.alone) {
    s.draw([[-1.3, dy + 0.18, D], [-1.3, dy - 0.02, D], [0.42, dy - 0.02, D], [0.42, dy + 0.18, D], [-1.3, dy + 0.18, D]], { w: 1 });
    s.draw(bend([[0.66, dy + 0.18, D], [0.66, dy - 0.04, D], [1.4, dy - 0.04, D], [1.4, dy + 0.18, D]], 0.03, true), { w: 0.9 });
    for (const x of [0.78, 0.9, 1.12, 1.24]) s.draw(bend([[x, dy + 0.13, D], [x, dy + 0.01, D], [x + 0.07, dy + 0.01, D], [x + 0.07, dy + 0.13, D]], 0.01, true), { w: 0.8, sway: 0 });
    for (let i = 0; i < 6; i++) s.draw([[-1.26 + i * 0.26, dy - 0.17, D], [-1.1 + i * 0.26, dy - 0.17, D]], { w: 1.4, sway: 0 });
    const top = dy + H;
    s.draw([[-W + 0.07, top, D - 0.07], [-W + 0.07, top, -D + 0.07], [W - 0.07, top, -D + 0.07], [W - 0.07, top, D - 0.07], [-W + 0.07, top, D - 0.07]], { w: 0.7 });
    s.box([-W, dy - H, -D], [W, top, D], { w: 1.4 });
  }
  return s.pen;
}
// How far the tape has been pulled around the drum: all the way while apart, back in the cassette as it drops in, then out again.
const s01 = (t) => 1 - span(t, 0.03, 0.12) + span(t, 0.25, 0.35) - span(t, 0.75, 0.81) + span(t, 0.88, 0.98);
