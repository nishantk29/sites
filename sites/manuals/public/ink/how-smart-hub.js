// A smart home hub with its layers lifted apart: lid with its light, radio board with its antennas, main board, and the tray with
// the sockets. Played, it closes, a lamp across the room hears it and lights, and it opens again.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[504, 74], [150, 190], [500, 262], [190, 432], [322, 456]];

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.8, 0.98), shut = 1 - apart;
  const call = span(t, 0.3, 0.36) - span(t, 0.7, 0.76), lit = span(t, 0.42, 0.46) - span(t, 0.7, 0.76);
  const see = eye({ yaw: -0.5, pitch: 0.48, far: 30, scale: 106 + 6 * shut, at: [320 - 70 * shut, 238 + 40 * shut] });
  const s = sheet({ see, seed: 353, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const W = 1.2;
  const ring = (y, w, r) => bend([[-w, y, w], [-w, y, -w], [w, y, -w], [w, y, w]], r, true);
  const slab = (y, thick, w, r, wt = 1.25) => {
    const f = ring(y, w, r), all = hull(s.flat([...f, ...f.map(([x, , z]) => [x, y - thick, z])]));
    s.draw(f, { w: wt * 0.8 }); s.behind(f, () => s.draw(all, { w: wt, round: 0.5, open: 0 })); s.cover(all, 1.5);
  };

  // the lamp it talks to, and the call going out
  s.part(null);
  if (!s.alone && call > 0.05) {
    const [bx, by] = [500, 150];
    s.draw(arc([bx, by], [1, 0], [0, 1], 34, 0.12, 0.88).map(([x, y]) => [bx + (y - by), by - (x - bx) * -1]), { w: 1.2 * call });
    s.draw([[bx - 14, by + 34], [bx - 14, by + 60], [bx + 14, by + 60], [bx + 14, by + 34]], { w: 1.1 * call });
    s.draw([[bx - 14, by + 47], [bx + 14, by + 45]], { w: 0.9 * call });
    if (lit > 0.05) for (let i = 0; i < 9; i++) { const g = Math.PI * (0.92 + i * 0.145), c = Math.cos(g), d = Math.sin(g); s.draw([[bx + c * 46, by + d * 46], [bx + c * 64, by + d * 64]], { w: 1.4 * lit, sway: 0 }); }
    for (let i = 0; i < 3; i++) s.draw(arc([372, 232], [1, 0], [0, -1], 34 + i * 22, 0.02, 0.17), { w: 1.7 * call * (1 - i * 0.18), p: [0.3, 1, 0.3] });
  }

  // the lid and its light
  s.part(0);
  { const y = at(0.3, 1.5); s.draw(arc([0, y, 0], X, Z, 0.36), { w: 1.1 }); s.draw(arc([0, y, 0], X, Z, 0.27), { w: 0.8 });
    if (call > 0.05) for (let i = 0; i < 12; i++) { const g = (i / 12) * Math.PI * 2; s.draw([0.29, 0.35].map((r) => [Math.cos(g) * r, y, Math.sin(g) * r]), { w: 1.3 * call, sway: 0 }); }
    slab(y, 0.2, W, 0.36, 1.35); }
  if (s.alone || apart > 0.06) {
    // the radios: three antennas, each a different length for its own kind of signal, and their chips
    s.part(1);
    { const y = at(0.1, 0.62), w = W - 0.14;
      s.draw([[-0.9, y, 0.86], [-0.9, y, 0.5], [-0.76, y, 0.5], [-0.76, y, 0.86], [-0.62, y, 0.86], [-0.62, y, 0.5], [-0.48, y, 0.5], [-0.48, y, 0.86]], { w: 1.4, sway: 0 });
      s.draw([[0.88, y, 0.84], [0.88, y, -0.5], [0.72, y, -0.5], [0.72, y, 0.6]], { w: 1.4, sway: 0 });
      s.draw([[-0.88, y, -0.84], [-0.1, y, -0.84], [-0.1, y, -0.68], [-0.7, y, -0.68]], { w: 1.4, sway: 0 });
      s.box([-0.2, y, 0.32], [0.16, y + 0.08, 0.68], { w: 1.05, edge: 0.6 }); s.box([0.22, y, -0.3], [0.52, y + 0.08, 0], { w: 1.05, edge: 0.6 }); s.box([-0.66, y, -0.36], [-0.32, y + 0.08, -0.02], { w: 1.05, edge: 0.6 });
      s.draw([[-0.48, y, 0.62], [-0.2, y, 0.5]], { w: 0.6 }); s.draw([[0.52, y, -0.12], [0.72, y, -0.2]], { w: 0.6 }); s.draw([[-0.5, y, -0.36], [-0.5, y, -0.68]], { w: 0.6 });
      slab(y, 0.06, w, 0.26, 1.2); }
    // the main board
    s.part(2);
    { const y = at(0.02, -0.28), w = W - 0.14;
      s.draw(bend([[-0.4, y + 0.12, 0.3], [-0.4, y + 0.12, -0.18], [0.08, y + 0.12, -0.18], [0.08, y + 0.12, 0.3]], 0.05, true), { w: 0.7 });
      s.box([-0.5, y, -0.28], [0.18, y + 0.12, 0.4], { w: 1.25 }); s.box([0.4, y, -0.1], [0.74, y + 0.09, 0.34], { w: 1.05, edge: 0.6 });
      for (const x of [-0.86, -0.7]) s.round({ near: [x, y + 0.16, 0.66], far: [x, y, 0.66], r: 0.07, u: X, v: Z, small: true, wall: 0.8, rim: 0.7 });
      for (const z of [0, 0.1, 0.2]) s.draw([[0.18, y, z], [0.4, y, z]], { w: 0.5 });
      for (const x of [-0.3, -0.15, 0]) s.draw([[x, y, 0.4], [x * 1.2, y, 0.9]], { w: 0.5 });
      slab(y, 0.06, w, 0.26, 1.2); }
  }
  // the sockets in the edge that faces us
  const ty = at(0.1, -1.0), low = ty - at(0.5, 0.42), m = (ty + low) / 2, face = s.alone ? 1.05 : W;
  s.part(3);
  { const x = -0.42, a = 0.2, h = 0.14;
    s.draw([[x - a, m + h, face], [x - a, m - h, face], [x + a, m - h, face], [x + a, m + h, face], [x - a, m + h, face]], { w: 1.15, sway: 0 });
    s.draw([[x - 0.1, m - h, face], [x - 0.1, m - 0.02, face], [x + 0.1, m - 0.02, face], [x + 0.1, m - h, face]], { w: 0.9, sway: 0 });
    for (let i = 0; i < 5; i++) s.draw([[x - 0.12 + i * 0.06, m + h, face], [x - 0.12 + i * 0.06, m + 0.07, face]], { w: 0.7, sway: 0 });
    if (s.alone) s.box([x - 0.28, m - 0.2, face - 0.5], [x + 0.28, m + 0.2, face], { w: 1.25 }); }
  s.part(4);
  { const x = 0.42, f = (a, h) => bend([[x - a, m + h, face], [x - a, m - h, face], [x + a, m - h, face], [x + a, m + h, face]], h * 0.9, true);
    s.draw(f(0.16, 0.06), { w: 1.1, sway: 0 }); s.draw([[x - 0.09, m, face], [x + 0.09, m, face]], { w: 1.1, sway: 0 });
    if (s.alone) { const g = f(0.24, 0.13); s.draw(g, { w: 1 }); s.draw(hull(s.flat([...g, ...g.map(([a, b, c]) => [a, b, c - 0.4])])), { w: 1.2, round: 0.5, open: 0 }); } }
  // the tray
  s.part(null);
  if (!s.alone) { if (apart > 0.06) s.draw(ring(ty, W - 0.08, 0.3), { w: 0.7 }); slab(ty, ty - low, W, 0.36, 1.35); }
  return s.pen;
}
