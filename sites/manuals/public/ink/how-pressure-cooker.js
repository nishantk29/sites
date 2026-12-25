// An electric pressure cooker stacked apart: lid with its steam valve and float pin, sealing ring, inner pot, heating plate
// with the sensor in its middle, and the base with its controls. Played, it shuts, builds pressure, lets the steam go and opens.
import { eye, arc, bend, span } from './pen.js';
import { sheet, sweep, part01, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[214, 72], [404, 60], [206, 142], [206, 216], [208, 306], [218, 420]];

const TAU = Math.PI * 2, R = 1.0;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.2) + span(t, 0.82, 0.98), shut = 1 - apart;
  const boil = span(t, 0.24, 0.3) - span(t, 0.56, 0.62), pin = span(t, 0.36, 0.42) - span(t, 0.72, 0.78), vent = span(t, 0.6, 0.63) - span(t, 0.72, 0.78);
  const see = eye({ yaw: -0.3, pitch: 0.34, far: 28, scale: 72 + 34 * shut, at: [320, 250 + 32 * shut] });
  const s = sheet({ see, seed: 211, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const ring = (r, y, a = 0, b = 1, x = 0, z = 0) => arc([x, y, z], X, Z, r, a, b);
  const drum = (y1, y0, r, o = {}) => s.round({ near: [0, y1, 0], far: [0, y0, 0], u: X, v: Z, r, wall: 1.3, rim: 1, even: true, ...o });

  // steam rushing out of the valve
  const ly = at(0.86, 2.1), vx = 0.48, vz = 0.05;
  if (vent > 0.05 && !s.alone) { s.part(null); for (let i = 0; i < 6; i++) { const k = part01(t * 11 + i / 6), y = ly + 0.62 + k * 0.85, d = 0.05 + k * 0.24, side = i % 2 ? 1 : -1; s.draw(sweep([vx + side * d * 0.4, y, vz], [vx + side * d, y + 0.12, vz], [vx + side * d * 0.5, y + 0.24, vz], [vx + side * d * 1.2, y + 0.38, vz]), { w: 1.3 * vent * (1 - k * 0.7), p: [0.3, 1, 0.2] }); } }

  // the valve: a loose weight that turns between seal and vent
  s.part(1);
  s.draw(arc([vx, ly + 0.5, vz], X, Z, 0.05), { w: 0.8, sway: 0 });
  s.box([vx - 0.06, ly + 0.4, vz - 0.05], [vx + 0.36, ly + 0.5, vz + 0.08], { w: 1, edge: 0.6 });
  s.round({ near: [vx, ly + 0.5, vz], far: [vx, ly + 0.3, vz], u: X, v: Z, r: 0.14, wall: 1.1, small: true });
  if (s.alone) { s.round({ near: [vx, ly + 0.3, vz], far: [vx, ly + 0.02, vz], u: X, v: Z, r: 0.07, wall: 1, small: true }); s.round({ near: [vx, ly + 0.02, vz], far: [vx, ly - 0.06, vz], u: X, v: Z, r: 0.13, wall: 0.9, small: true }); }
  // the lid: a domed top with a handle across it, and the pin that pops up under pressure
  s.part(0);
  { const py = ly + 0.24 + 0.12 * pin;
    s.round({ near: [0.1, py + 0.04, 0.42], far: [0.1, ly + 0.2, 0.42], u: X, v: Z, r: 0.06, wall: 1, small: true });
    s.draw(sweep([-0.62, ly + 0.26, 0.1], [-0.56, ly + 0.5, 0.1], [-0.3, ly + 0.56, 0.1], [-0.04, ly + 0.5, 0.1], [0.02, ly + 0.28, 0.1]), { w: 1.2 }); s.draw(sweep([-0.5, ly + 0.28, 0.1], [-0.46, ly + 0.42, 0.1], [-0.3, ly + 0.46, 0.1], [-0.14, ly + 0.42, 0.1], [-0.1, ly + 0.3, 0.1]), { w: 1 });
    drum(ly + 0.26, ly + 0.14, 0.78, { r2: R, wall: 1.2, rim: 0.8 });
    drum(ly + 0.14, ly - 0.08, R + 0.04, { marks: () => s.draw(ring(R + 0.04, ly - 0.01, 0.02, 0.48), { w: 0.6 }) }); }

  if (s.alone || apart > 0.06) {
    // the sealing ring under the lid
    s.part(2);
    const ry = at(0.8, 1.36);
    drum(ry, ry - 0.12, 0.9, { bore: 0.78, solid: false, wall: 1.3, inside: (m) => s.draw(ring(0.78, ry - 0.12), { w: 0.8, within: m }), marks: () => s.draw(ring(0.9, ry - 0.06, 0.02, 0.48), { w: 0.6 }) });

    // the steel pot, with lines inside for how full
    s.part(3);
    const py = at(0.74, 0.78);
    drum(py, py - 1.0, 0.86, { bore: 0.78, wall: 1.35, inside: (m) => { s.draw(ring(0.74, py - 0.34, 0.5, 1), { w: 0.9, within: m }); for (let i = 0; i < 5; i++) s.draw([[-0.16, py - 0.06 - i * 0.05, -0.72], [i % 2 ? -0.06 : 0.02, py - 0.06 - i * 0.05, -0.72]], { w: 0.7, within: m, sway: 0 }); }, marks: () => { s.draw(ring(0.86, py - 0.08, 0.02, 0.48), { w: 0.7 }); s.draw([[-0.5, py - 0.24, 0.7], [-0.5, py - 0.72, 0.7]], { w: 0.6 }); s.draw([[-0.4, py - 0.24, 0.76], [-0.4, py - 0.5, 0.76]], { w: 0.5 }); } });

    // the heating plate: a coil cast into metal, a sprung sensor in the middle that touches the pot
    s.part(4);
    const hy = at(-0.3, -0.72);
    s.round({ near: [0, hy + 0.1, 0], far: [0, hy, 0], u: X, v: Z, r: 0.12, wall: 1, small: true });
    for (const r of [0.3, 0.42, 0.54]) s.draw(ring(r, hy, 0.02 + r * 0.1, 0.96 + r * 0.1), { w: 1, open: 0 });
    drum(hy, hy - 0.12, 0.72, { wall: 1.2 });
    if (s.alone || apart > 0.6) for (const x of [-0.2, 0.2]) s.draw(sweep([x, hy - 0.14, 0.68], [x, hy - 0.26, 0.7], [x + 0.06, hy - 0.36, 0.7]), { w: 0.9 });
  }

  // the base: the wall that keeps the heat in, and the buttons
  s.part(5);
  const by = at(0.78, -1.42), low = at(-0.98, -2.55), face = (a, y) => [Math.sin(a) * (R + 0.02), y, Math.cos(a) * (R + 0.02)];
  s.round({ near: [0, by, 0], far: [0, low, 0], u: X, v: Z, r: R, wall: 1.4, rim: 1, even: true, ...(apart > 0.06 || s.alone ? { bore: 0.9, inside: (m) => { s.draw(ring(0.88, by - 0.2), { w: 0.6, within: m }); s.draw(ring(0.7, by - 0.62), { w: 0.6, within: m }); } } : {}),
    marks: () => {
      const m = (by + low) / 2, k = 0.42, panel = [...[-k, -k / 3, k / 3, k].map((a) => face(a + 0.28, m + 0.34)), ...[k, k / 3, -k / 3, -k].map((a) => face(a + 0.28, m - 0.36))];
      s.draw(bend(panel, 0.05, true), { w: 1 });
      s.draw(bend([face(0.08, m + 0.24), face(0.08, m + 0.06), face(0.48, m + 0.06), face(0.48, m + 0.24)], 0.03, true), { w: 0.9 });
      if (boil > 0.05) s.draw([0.14, 0.2, 0.26, 0.32, 0.38, 0.44].map((a, i) => face(a, m + 0.15 + (i % 2 ? 0.04 : -0.04))), { w: 1 * boil });
      else { s.dot(face(0.28, m + 0.19), 1.6); s.dot(face(0.28, m + 0.11), 1.6); }
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) s.draw([face(-0.02 + i * 0.22, m - 0.1 - j * 0.14), face(0.12 + i * 0.22, m - 0.1 - j * 0.14)], { w: 1.2, sway: 0 });
      s.draw(ring(R, low + 0.14, 0.02, 0.48), { w: 0.7 });
    } });
  s.part(null);
  if (!s.alone) for (const a of [0.12, 0.38]) s.box([Math.cos(a * TAU) * 0.86 - 0.08, low - 0.1, Math.sin(a * TAU) * 0.86 - 0.05], [Math.cos(a * TAU) * 0.86 + 0.08, low, Math.sin(a * TAU) * 0.86 + 0.05], { w: 1, edge: 0.4 });
  return s.pen;
}
