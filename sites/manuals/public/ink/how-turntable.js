// A turntable pulled apart upward: record, platter, the motor with its belt, the base, with the arm lifted and the needle taken
// off its end. Played, it goes together, the record turns, and beside it the needle rides a wavy groove; then it comes apart.
import { eye, arc, bend, span } from './pen.js';
import { sheet, sweep, part01, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[126, 66], [126, 168], [122, 284], [496, 190], [322, 456]];
const TAU = Math.PI * 2;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.82, 0.98), shut = 1 - apart;
  const play = span(t, 0.32, 0.4) - span(t, 0.72, 0.79), turn = 3.2 * span(t, 0.24, 0.84), down = span(t, 0.26, 0.36) - span(t, 0.74, 0.8);
  const see = eye({ yaw: -0.36, pitch: 0.52, far: 30, scale: 92 + 18 * shut, at: [304, 250 + 26 * shut] });
  const s = sheet({ see, seed: 433, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart, open = s.alone || apart > 0.06;
  const W = 1.62, D = 1.16, dy = at(0, -1.24), CX = -0.36, R = 1.0;
  const flat = (y, r, a = 0, b = 1) => arc([CX, y, 0], X, Z, r, a, b);

  // close up: the needle in the groove
  s.part(null);
  if (!s.alone && play > 0.05) {
    const go = t * 60, line = (off) => Array.from({ length: 49 }, (_, i) => [398 + i * 4.4, 74 + off + Math.sin(i * 0.42 + go) * 9 + Math.sin(i * 0.17 + go * 0.4) * 5]);
    const mid = 74 + Math.sin(24 * 0.42 + go) * 9 + Math.sin(24 * 0.17 + go * 0.4) * 5;
    s.draw([[486, 28], [503.6, mid + 4], [521, 28]], { w: 1.5 * play, sway: 0 });
    s.draw(line(-9), { w: 1.4 * play, sway: 0 }); s.draw(line(9), { w: 1.4 * play, sway: 0 });
  }

  // the arm: pivot, tube and weight; it swings in and drops
  const base = [1.28, 0, -0.62], lift = at(0.34 + 0.08 * (1 - down) * shut, 0.5), swing = 0.1 + 0.26 * (s.alone ? 0 : down) + 0.05 * span(t, 0.36, 0.74);
  const tip = [base[0] - Math.sin(swing) * 1.45, 0, base[2] + Math.cos(swing) * 1.45], ay = lift;
  s.part(4);
  { const p = open ? [at(tip[0], 1.5), at(ay, -0.6), at(tip[2], 2.0)] : [tip[0], ay, tip[2]], k = 1 + 0.9 * (s.alone ? 1 : apart);
    const [x, y, z] = p, b = (a) => a * k;
    s.draw([[x, y - b(0.1), z + b(0.1)], [x - b(0.02), y - b(0.19), z + b(0.17)]], { w: 1.4, sway: 0 });
    s.draw(sweep([x + b(0.09), y, z + b(0.02)], [x + b(0.18), y + b(0.02), z + b(0.05)], [x + b(0.24), y + b(0.07), z + b(0.02)]), { w: 1, sway: 0 });
    if (open) s.draw([[x - b(0.05), y - b(0.05), z + b(0.18)], [x + b(0.05), y - b(0.05), z + b(0.18)]], { w: 0.8, sway: 0 });
    s.box([x - b(0.09), y - b(0.1), z - b(0.12)], [x + b(0.09), y, z + b(0.18)], { w: 1.2 }); }
  s.part(3);
  { const u = [(base[0] - tip[0]) / 1.45, 0, (base[2] - tip[2]) / 1.45], P = (d) => [base[0] + u[0] * d, ay + 0.02, base[2] + u[2] * d];
    s.round({ near: P(0.2), far: P(0.46), r: 0.12, u: [u[2], 0, -u[0]], v: Y, even: true });
    s.round({ near: [base[0], ay + 0.12, base[2]], far: [base[0], ay - 0.08, base[2]], r: 0.13, u: X, v: Z, even: true });
    s.hose([P(0.22), P(-1.4)], 7, { w: 1.1, sway: 0 });
    s.round({ near: [base[0], ay - 0.08, base[2]], far: [base[0], ay - 0.24, base[2]], r: 0.24, u: X, v: Z, even: true }); }

  // the record: label, grooves, two fans of light that stay put while the label turns
  s.part(0);
  { const y = at(0.2, 1.72);
    s.draw(flat(y, 0.035), { w: 1, sway: 0 }); s.draw(flat(y, 0.34), { w: 1, sway: 0 });
    for (const a of [0, 0.08]) s.draw(flat(y, 0.24 - a, turn + a, turn + 0.3), { w: 0.8, sway: 0 });
    for (const h of [0.08, 0.58]) for (let i = 0; i < 7; i++) s.draw(flat(y, 0.42 + i * 0.075, h, h + 0.12 + (i % 2) * 0.02), { w: 0.6, sway: 0 });
    s.round({ near: [CX, y, 0], far: [CX, y - 0.03, 0], r: R, u: X, v: Z, even: true }); }

  // the platter with its mat and the pin in the middle
  s.part(1);
  { const y = at(0.16, 0.7);
    if (open) { s.round({ near: [CX, y + 0.14, 0], far: [CX, y, 0], r: 0.04, u: X, v: Z, small: true }); s.draw(flat(y, 0.88), { w: 0.8 }); s.draw(flat(y, 0.34), { w: 0.6 }); }
    s.round({ near: [CX, y, 0], far: [CX, y - 0.14, 0], r: 1.02, u: X, v: Z, even: true, marks: () => { for (let i = 0; i < 40; i++) { const g = (i / 80 + part01(turn) / 40) * TAU; s.draw([[CX + Math.cos(g) * 1.02, y - 0.04, Math.sin(g) * 1.02], [CX + Math.cos(g) * 1.02, y - 0.1, Math.sin(g) * 1.02]], { w: 0.8, sway: 0 }); } } }); }

  // the motor and the belt that drives the ring under the platter
  if (open) {
    s.part(2);
    const y = at(0, -0.34), mx = -1.16, mz = 0.55;
    s.round({ near: [mx, y + 0.16, mz], far: [mx, y, mz], r: 0.09, u: X, v: Z, small: true });
    s.round({ near: [CX, y + 0.12, 0], far: [CX, y, 0], r: 0.6, bore: 0.5, u: X, v: Z, even: true });
    const d = [mx - CX, mz], l = Math.hypot(...d), n = [-d[1] / l, d[0] / l];
    for (const k of [1, -1]) s.draw([[mx + n[0] * 0.09 * k, y + 0.07, mz + n[1] * 0.09 * k], [CX + n[0] * 0.6 * k, y + 0.07, n[1] * 0.6 * k]], { w: 1.4, sway: 0 });
    s.round({ near: [mx, y, mz], far: [mx, y - 0.3, mz], r: 0.2, u: X, v: Z, even: true });
  }

  // the base with a speed switch
  s.part(null);
  if (!s.alone) {
    s.round({ near: [1.28, dy + 0.06, 0.86], far: [1.28, dy, 0.86], r: 0.1, u: X, v: Z, small: true });
    if (open) { s.draw(arc([CX, dy, 0], X, Z, 0.1), { w: 0.9, sway: 0 }); s.draw(arc([1.28, dy, -0.62], X, Z, 0.12), { w: 0.9, sway: 0 }); s.draw(arc([-1.16, dy, 0.55], X, Z, 0.14), { w: 0.9, sway: 0 }); }
    s.box([-W, dy - 0.3, -D], [W, dy, D], { w: 1.4 });
    for (const x of [-1.3, 1.3]) s.round({ near: [x, dy - 0.3, D - 0.2], far: [x, dy - 0.42, D - 0.2], r: 0.16, u: X, v: Z, even: true });
  }
  return s.pen;
}
