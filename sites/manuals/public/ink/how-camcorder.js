// A camcorder pulled apart along its lens: zoom lens, the steadying ring, sensor, body, battery, with the tape lifted out of the
// top and the screen off the side. Played, it closes, the light goes in and the tape turns; then it opens again.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, part01, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[90, 372], [150, 208], [204, 208], [264, 130], [444, 362], [542, 190]];
const TAU = Math.PI * 2;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.8, 0.98), shut = 1 - apart;
  const run = span(t, 0.28, 0.34) - span(t, 0.7, 0.76), turn = 4 * span(t, 0.28, 0.76), zoom = span(t, 0.4, 0.5) - span(t, 0.6, 0.7);
  const see = eye({ yaw: -0.86, pitch: 0.24, far: 30, scale: 70 + 40 * shut, at: [330, 250 - 4 * shut] });
  const s = sheet({ see, seed: 431, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart, open = s.alone || apart > 0.06;
  const W = 0.62, H = 0.85, L = 1.45;
  const ring = (r, z, a = 0, b = 1) => arc([0, 0, z], X, Y, r, a, b);

  // light coming in
  s.part(null);
  if (!s.alone && run > 0.05) for (let i = 0; i < 4; i++) { const y = -0.33 + i * 0.22, k = part01(t * 8 + i * 0.37) * 0.9; s.draw([[0, y, 4.2 - k], [0, y, 3.8 - k]], { w: 1.2 * run, sway: 0 }); }

  // the lens and its zoom ring
  s.part(0);
  const lz = at(2.25 + 0.25 * zoom, 4.75);
  s.round({ near: [0, 0, lz], far: [0, 0, lz - 0.95], r: 0.56, bore: 0.46, even: true,
    inside: (m) => { s.draw(ring(0.38, lz - 0.1, 0.3, 0.46), { w: 0.8, sway: 0 }); s.draw(ring(0.28, lz - 0.1, 0.32, 0.44), { w: 0.6, sway: 0 }); s.draw(ring(0.16, lz - 0.1), { w: 0.8, sway: 0 }); s.cover(m, 1); },
    marks: () => { s.draw(ring(0.56, lz - 0.2, -0.3, 0.36), { w: 0.6 }); s.draw(ring(0.56, lz - 0.62, -0.3, 0.36), { w: 0.6 }); for (let i = 0; i < 15; i++) { const g = (-0.22 + i * 0.034) * TAU; s.draw([[Math.cos(g) * 0.56, Math.sin(g) * 0.56, lz - 0.26], [Math.cos(g) * 0.56, Math.sin(g) * 0.56, lz - 0.56]], { w: 0.7, sway: 0 }); } } });

  if (open) {
    // the steadying ring: a lens held in a frame by coils
    s.part(1);
    const z = at(1.2, 3.0);
    s.draw(ring(0.26, z, 0.3, 0.46), { w: 0.7, sway: 0 });
    s.round({ near: [0, 0, z], far: [0, 0, z - 0.1], r: 0.34, even: true });
    for (const [x, y] of [[0.46, 0], [0, -0.46]]) for (const r of [0.05, 0.1]) s.draw(arc([x, y, z - 0.05], X, Y, r), { w: 0.9, sway: 0 });
    for (const [x, y] of [[-0.42, 0.42], [0.42, 0.42]]) s.draw([[x * 0.6, y * 0.6, z - 0.05], [x, y, z - 0.05]], { w: 1, sway: 0 });
    s.box([-0.6, -0.6, z - 0.2], [0.6, 0.6, z - 0.05], { w: 1.2 });
    // the sensor on its board
    s.part(2);
    const q = at(0.9, 1.95);
    for (let i = 1; i < 5; i++) s.draw([[-0.25 + i * 0.1, -0.19, q], [-0.25 + i * 0.1, 0.19, q]], { w: 0.5, sway: 0 });
    for (let i = 1; i < 4; i++) s.draw([[-0.25, -0.19 + i * 0.095, q], [0.25, -0.19 + i * 0.095, q]], { w: 0.5, sway: 0 });
    s.draw(s.pane(0.25, 0.19, q), { w: 1.2, sway: 0 }); s.box([-0.46, -0.42, q - 0.1], [0.46, 0.42, q], { w: 1.2 });
  }

  // the screen, folded with its picture outward
  s.part(4);
  { const x = at(W + 0.1, 1.9), lo = at(-0.45, -0.75), z0 = -0.95, z1 = 0.75, side = (k) => [[x, lo + k, z1 - k], [x, lo + k, z0 + k], [x, lo + 1.1 - k, z0 + k], [x, lo + 1.1 - k, z1 - k], [x, lo + k, z1 - k]];
    const P = (u, v) => [x, lo + 0.1 + v * 0.9, z1 - 0.12 - u * 1.46];
    s.draw([P(0, 0.3), P(1, 0.3)], { w: 0.8, sway: 0 });
    s.draw([P(0.12, 0.3), P(0.34, 0.72), P(0.48, 0.46), P(0.62, 0.64), P(0.86, 0.3)], { w: 1.1, sway: 0 }); s.draw(arc(P(0.78, 0.78), Z, Y, 0.09), { w: 1, sway: 0 });
    s.draw(side(0.09), { w: 0.9 });
    s.box([x - 0.1, lo, z0], [x, lo + 1.1, z1], { w: 1.25 }); }

  // the tape, lifted out of the top: two reels behind a window
  s.part(3);
  if (open || run > 0) {
    const y = at(-0.2, 1.35), x = 0.2;
    if (open) {
      for (const [z, r] of [[0.32, 0.2], [-0.32, 0.12]]) { for (let i = 0; i < 3; i++) { const g = (i / 3 + turn) * TAU; s.draw([[x, y + 0.02 + Math.sin(g) * 0.03, z + Math.cos(g) * 0.03], [x, y + 0.02 + Math.sin(g) * 0.075, z + Math.cos(g) * 0.075]], { w: 0.9, sway: 0 }); } s.draw(arc([x, y + 0.02, z], Z, Y, 0.08), { w: 1, sway: 0 }); s.draw(arc([x, y + 0.02, z], Z, Y, r), { w: 0.9, sway: 0 }); }
      s.draw(bend([[x, y - 0.22, 0.58], [x, y - 0.22, -0.58], [x, y + 0.26, -0.58], [x, y + 0.26, 0.58]], 0.05, true), { w: 0.7 });
      s.box([-0.02, y - 0.34, -0.74], [x, y + 0.36, 0.74], { w: 1.25 });
    }
  }

  // the body
  s.part(null);
  if (!s.alone) {
    if (shut > 0.06) for (const z of [0.9, 1.05, 1.2]) for (const y of [-0.62, -0.5]) s.dot([W, y, z], 1.8);
    s.draw(ring(0.6, L), { w: 1 }); s.draw(ring(0.5, L), { w: 0.7 });
    for (let i = 0; i < 4; i++) s.draw([[-0.3 + i * 0.2, -0.7, L], [-0.22 + i * 0.2, -0.7, L]], { w: 1.4, sway: 0 });
    s.draw(bend([[-0.05, H, 0.8], [-0.05, H, -0.8], [0.24, H, -0.8], [0.24, H, 0.8]], 0.05, true), { w: 0.8 });
    s.draw(bend([[W, -0.5, 0.8], [W, -0.5, -1.0], [W, 0.7, -1.0], [W, 0.7, 0.8]], 0.08, true), { w: 0.7 });
    s.box([-W, -H, -L], [W, H, L], { w: 1.4 });
  }

  // the battery, on the back
  s.part(5);
  { const z = at(-L, -2.6);
    if (s.alone || apart > 0.02) { for (const y of [-0.12, 0, 0.12]) s.draw([[0.45, y, z - 0.18], [0.45, y, z - 0.42]], { w: 1.2, sway: 0 }); s.box([-0.45, -0.55, z - 0.6], [0.45, 0.55, z], { w: 1.3 }); }
    else s.box([-0.45, -0.55, z - 0.6], [0.45, 0.55, z], { w: 1.3 }); }
  return s.pen;
}
