// A computer monitor pulled apart, front to back: the liquid crystal panel, the sheet that lights it, the control and power boards,
// and the back cover on its stand. Played, it closes, a window opens on the screen and the pointer moves, and it opens again.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[132, 100], [252, 98], [340, 92], [440, 100], [536, 366]];

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.8, 0.98), shut = 1 - apart;
  const see = eye({ yaw: -0.86 + 0.4 * shut, pitch: 0.17, far: 32, scale: 84 + 24 * shut, at: [346, 226] });
  const s = sheet({ see, seed: 367, take, only, weight: 2.9, loose: 0.7 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const W = 1.75, H = 1.05;
  const quad = (z, x0, y0, x1, y1) => [[x0, y1, z], [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
  const block = (z, thick, w, h, r, wt = 1.2) => {
    const f = bend([[-w, h, z], [-w, -h, z], [w, -h, z], [w, h, z]], r, true), all = hull(s.flat([...f, ...f.map(([x, y]) => [x, y, z - thick])]));
    s.draw(f, { w: wt * 0.85 }); s.behind(f, () => s.draw(all, { w: wt * 1.05, round: 0.5, open: 0 })); s.cover(all, 1.5);
  };
  const picture = (z) => {
    const go = shut > 0.94 ? span(t, 0.32, 0.44) : 1, grow = shut > 0.94 ? span(t, 0.46, 0.54) : 1;
    // the pointer, then the window it opens, then the bar along the bottom
    const px = -1.0 + go * 0.55, py = -0.55 + go * 0.3, tip = [[px, py, z], [px, py - 0.34, z], [px + 0.09, py - 0.26, z], [px + 0.24, py - 0.27, z], [px, py, z]];
    s.draw(tip, { w: 1.2, sway: 0 }); s.cover(tip, 1);
    if (grow > 0.05) { const a = -0.72, b = a + 1.9 * grow, c = 0.72, d = c - 1.05 * grow;
      s.draw(quad(z, a, d, b, c), { w: 1.1 }); s.draw([[a, c - 0.17 * grow, z], [b, c - 0.17 * grow, z]], { w: 0.8 });
      if (grow > 0.9) { for (let i = 0; i < 4; i++) s.draw([[a + 0.14, 0.34 - i * 0.15, z], [a + [0.9, 0.7, 0.95, 0.5][i], 0.34 - i * 0.15, z]], { w: 1, sway: 0.1 }); s.draw([[0.42, -0.16, z], [0.6, 0.2, z], [0.74, 0.02, z], [0.88, 0.3, z], [1.06, -0.16, z], [0.42, -0.16, z]], { w: 1, sway: 0.1 }); } }
    s.draw([[-W + 0.1, -0.82, z], [W - 0.1, -0.82, z]], { w: 0.8 });
    for (let i = 0; i < 4; i++) s.draw(quad(z, -1.55 + i * 0.22, -0.93, -1.43 + i * 0.22, -0.86), { w: 0.7, sway: 0 });
  };

  const open = s.alone || apart > 0.06, pz = at(0.16, 2.75);
  // the panel, with a magnified spot that shows the red, green and blue stripes
  s.part(0);
  if (open) {
    const c = [1.12, -0.36, pz];
    s.draw(arc(c, X, Y, 0.36), { w: 1.2 }); const lens = arc(c, X, Y, 0.36);
    for (let i = 0; i < 6; i++) { const x = 0.82 + i * 0.12, k = Math.sqrt(Math.max(0, 0.32 ** 2 - (x - 1.12) ** 2)); if (k > 0.08) s.draw([[x, -0.36 + k, pz], [x, -0.36 - k, pz]], { w: 0.7 + (i % 3) * 0.7, sway: 0 }); }
    s.cover(lens, 1);
  }
  picture(pz);
  s.draw(quad(pz, -W + 0.08, -H + 0.08, W - 0.08, H - 0.05), { w: 0.75 });
  block(pz, open ? 0.08 : 0.3, W, H, 0.07, 1.35);
  if (open) {
    // the light: small lamps along the bottom edge, a sheet that spreads it
    s.part(1);
    const lz = at(0.1, 1.55);
    for (let i = 0; i < 10; i++) { const x = -1.5 + i * 0.33; s.box([x - 0.05, -0.97, lz], [x + 0.05, -0.89, lz + 0.05], { w: 0.9, edge: 0.3 }); s.draw([[x, -0.8, lz], [x, -0.56, lz]], { w: 1, p: [1, 0.3], sway: 0 }); }
    for (let i = 0; i < 6; i++) for (let j = 0; j < 12; j++) s.dot([-1.55 + j * 0.28 + (i % 2) * 0.1, -0.36 + i * 0.23, lz], 1.4);
    block(lz, 0.06, W - 0.05, H - 0.04, 0.05, 1.2);
    // the control board, with its sockets along the bottom
    const bz = at(0.02, 0.5), pb = at(0.02, -0.4);
    s.part(2);
    s.draw(quad(bz + 0.12, 0.38, 0.18, 0.7, 0.48), { w: 0.7 }); s.box([0.3, 0.1, bz + 0.03], [0.78, 0.56, bz + 0.12], { w: 1.2 }); s.box([0.94, 0.2, bz + 0.03], [1.2, 0.48, bz + 0.09], { w: 1, edge: 0.5 });
    for (let i = 0; i < 3; i++) s.box([0.12 + i * 0.44, -0.62, bz + 0.03], [0.42 + i * 0.44, -0.44, bz + 0.17], { w: 1, edge: 0.6 });
    for (const x of [0.42, 0.56, 0.7]) s.draw([[x, 0.1, bz + 0.03], [x + 0.05, -0.44, bz + 0.03]], { w: 0.5 });
    s.box([-0.1, -0.6, bz - 0.03], [1.45, 0.72, bz + 0.03], { w: 1.2 });
    // the power board: a coil and two fat capacitors
    s.part(3);
    s.box([0.46, 0.1, pb + 0.03], [0.92, 0.5, pb + 0.3], { w: 1.15 });
    for (const x of [0.52, 0.88]) s.round({ near: [x, -0.24, pb + 0.32], far: [x, -0.24, pb + 0.03], r: 0.14, small: true });
    s.box([1.1, -0.34, pb + 0.03], [1.32, 0.44, pb + 0.14], { w: 1, edge: 0.6 });
    s.box([0.3, -0.6, pb - 0.03], [1.45, 0.72, pb + 0.03], { w: 1.2 });
  }
  // the back cover, then the stand
  const cz = at(0.1, -1.3);
  if (open) { s.part(null); if (!s.alone) { s.draw(quad(cz, -W + 0.1, -H + 0.1, W - 0.1, H - 0.1), { w: 0.75 }); block(cz, 0.2, W, H, 0.08, 1.35); } }
  s.part(4);
  const nz = cz - 0.34, top = s.alone ? 0.4 : -0.6;
  s.box([-0.2, -1.6, nz - 0.1], [0.2, top, nz + 0.08], { w: 1.25, cover: true });
  if (s.alone) s.box([-0.42, 0.05, nz - 0.2], [0.42, 0.7, nz - 0.1], { w: 1.1 });
  { const y = -1.6, f = bend([[-0.85, y, nz + 0.85], [-0.85, y, nz - 0.4], [0.85, y, nz - 0.4], [0.85, y, nz + 0.85]], 0.2, true), all = hull(s.flat([...f, ...f.map(([x, , z]) => [x, y - 0.09, z])]));
    s.draw(f, { w: 1 }); s.behind(f, () => s.draw(all, { w: 1.35, round: 0.5, open: 0 })); s.cover(all); }
  s.part(null);
  return s.pen;
}
