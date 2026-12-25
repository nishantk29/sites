// A disc player with its lid off, pulled apart upward: disc, tray, the motor and the laser on its rails, the chips, the box.
// Played, the tray slides in, the disc spins, and beside it the laser reads a row of bumps; then it comes apart again.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, part01, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[430, 80], [470, 160], [283, 300], [456, 250], [132, 262]];
const TAU = Math.PI * 2;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.2) + span(t, 0.82, 0.98), shut = 1 - apart;
  const out = shut * (1 - span(t, 0.22, 0.32)), run = span(t, 0.32, 0.38) - span(t, 0.74, 0.8), turn = 7 * span(t, 0.32, 0.8);
  const see = eye({ yaw: -0.4, pitch: 0.5, far: 30, scale: 104 - 2 * shut, at: [322, 254 + 34 * shut] });
  const s = sheet({ see, seed: 419, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart, open = s.alone || apart > 0.06;
  const W = 1.55, D = 1.02, H = 0.24, dy = at(0, -0.9), R = 0.68;
  const tz = out * 1.15;
  const plate = (y, x, z0, z1, r, thick, w = 1.25, hole = null) => {
    const f = bend([[-x, y, z1], [-x, y, z0], [x, y, z0], [x, y, z1]], r, true), all = hull(s.flat([...f, ...f.map(([a, , c]) => [a, y - thick, c])]));
    s.draw(f, { w: w * 0.8 }); s.behind(f, () => s.draw(all, { w, round: 0.5, open: 0 })); s.cover(all, 1.5, hole);
  };

  // close up: the beam and the row of bumps going past
  s.part(null);
  if (!s.alone && run > 0.05) {
    const x0 = 372, y0 = 58, slide = part01(t * 8) * 78, on = run;
    const row = [[372, y0]];
    for (let i = -1; i < 4; i++) for (const [a, b] of [[8, 34], [50, 62]]) { const p = x0 + i * 78 + a + slide, q = x0 + i * 78 + b + slide; if (p > x0 + 4 && q < x0 + 226) row.push([p, y0], [p, y0 + 13], [q, y0 + 13], [q, y0]); }
    s.draw([...row, [600, y0]], { w: 1.6 * on, sway: 0 }); s.draw([[372, y0 - 16], [600, y0 - 16]], { w: 1 * on, sway: 0 });
    s.draw([[462, 128], [484, y0 + 16]], { w: 1.1 * on, sway: 0 }); s.draw([[510, 128], [488, y0 + 16]], { w: 1.1 * on, sway: 0 });
    s.draw(sweepLens(486, 134), { w: 1.4 * on, sway: 0 });
  }

  // the disc: its hole, and light caught in two fans that turn with it
  s.part(0);
  const y1 = at(0.13, 1.62), ring = (r, a = 0, b = 1) => arc([0, y1, tz], X, Z, r, a, b);
  for (const h of [0, 0.5]) for (const [r, w] of [[0.6, 0.9], [0.5, 0.7], [0.4, 0.7], [0.3, 0.6]]) s.draw(ring(R * r / 0.68, turn + h + 0.06, turn + h + 0.17), { w, sway: 0 });
  s.draw(ring(0.2), { w: 0.8, sway: 0 }); s.draw(ring(0.09), { w: 1.1, sway: 0, round: 0.4, open: 0 });
  s.round({ near: [0, y1, tz], far: [0, y1 - 0.03, tz], r: R, u: X, v: Z, even: true });

  // the tray with its round dip and the slot the laser looks through
  s.part(1);
  const y2 = at(0.08, 0.86), slot = [[-0.13, y2, tz + 0.02], [-0.13, y2, tz + 0.66], [0.13, y2, tz + 0.66], [0.13, y2, tz + 0.02]];
  s.draw(arc([0, y2, tz], X, Z, 0.74), { w: 0.9 }); s.draw(arc([0, y2, tz], X, Z, 0.46), { w: 0.6 });
  s.draw(bend(slot, 0.08, true), { w: 0.9, sway: 0 });
  plate(y2, 0.84, tz - 0.82, tz + 1.0, 0.1, 0.07);

  if (open) {
    const y = at(-0.1, 0.02);
    // the laser: a lens on a small sled that slides along two rails
    s.part(3);
    s.draw(arc([0.42, y + 0.19, 0.2], X, Z, 0.05), { w: 1, sway: 0 });
    s.round({ near: [0.42, y + 0.19, 0.2], far: [0.42, y + 0.1, 0.2], r: 0.12, u: X, v: Z, even: true });
    s.box([0.22, y - 0.05, 0.0], [0.62, y + 0.1, 0.4], { w: 1.25 });
    for (const z of [0.06, 0.34]) s.hose([[0.0, y + 0.02, z], [1.0, y + 0.02, z]], 5, { w: 0.9 });
    // the motor, with the hub that grips the disc
    s.part(2);
    s.round({ near: [-0.36, y + 0.34, 0.2], far: [-0.36, y + 0.26, 0.2], r: 0.09, u: X, v: Z, small: true });
    s.round({ near: [-0.36, y + 0.26, 0.2], far: [-0.36, y + 0.2, 0.2], r: 0.2, u: X, v: Z, even: true });
    s.round({ near: [-0.36, y + 0.2, 0.2], far: [-0.36, y - 0.12, 0.2], r: 0.15, u: X, v: Z, even: true });
    // the board with the chips that put the numbers back together
    s.part(4);
    s.box([-1.22, y - 0.02, 0.16], [-0.86, y + 0.05, 0.52], { w: 1.15 });
    for (let i = 0; i < 4; i++) { s.draw([[-1.18 + i * 0.1, y - 0.02, 0.52], [-1.18 + i * 0.1, y - 0.02, 0.6]], { w: 0.7, sway: 0 }); s.draw([[-0.86, y - 0.02, 0.2 + i * 0.09], [-0.78, y - 0.02, 0.2 + i * 0.09]], { w: 0.7, sway: 0 }); }
    s.box([-1.24, y - 0.02, -0.34], [-1.0, y + 0.04, -0.06], { w: 1 }); s.round({ near: [-0.84, y + 0.16, -0.2], far: [-0.84, y - 0.02, -0.2], r: 0.08, u: X, v: Z, small: true });
    s.box([-1.4, y - 0.08, -0.6], [-0.68, y - 0.02, 0.74], { w: 1.1 });
  }

  // the box: front with a display, a button and the tray's slot
  s.part(null);
  if (!s.alone) {
    s.draw(bend([[1.0, dy + 0.12, D], [1.0, dy - 0.06, D], [1.4, dy - 0.06, D], [1.4, dy + 0.12, D]], 0.03, true), { w: 0.8 });
    for (const x of [1.06, 1.18, 1.3]) s.draw(arc([x, dy - 0.15, D], X, Y, 0.03), { w: 0.7, sway: 0 });
    s.draw(arc([-1.3, dy, D], X, Y, 0.07), { w: 1, sway: 0 });
    s.draw([[-0.86, dy + 0.1, D], [-0.86, dy - 0.06, D], [0.86, dy - 0.06, D], [0.86, dy + 0.1, D], [-0.86, dy + 0.1, D]], { w: 0.9 });
    s.draw(bend([[-W + 0.06, dy + H, D - 0.06], [-W + 0.06, dy + H, -D + 0.06], [W - 0.06, dy + H, -D + 0.06], [W - 0.06, dy + H, D - 0.06]], 0.04, true), { w: 0.7 });
    s.box([-W, dy - H, -D], [W, dy + H, D], { w: 1.4 });
  }
  return s.pen;
}
// A lens seen from the side, on the sheet.
const sweepLens = (x, y) => Array.from({ length: 33 }, (_, i) => [x + Math.cos((i / 32) * TAU) * 30, y + Math.sin((i / 32) * TAU) * 7]);
