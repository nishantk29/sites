// A standing game console in layers: cover, fan and disc drive, circuit board, heat sink and power supply, back cover.
// Played, it goes together, a disc slides in at the side, the light comes on, and it comes apart again.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, X, Y } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[302, 88], [198, 100], [384, 84], [298, 410], [216, 426], [410, 384]];

const TAU = Math.PI * 2, W = 1.12, H = 1.72;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.8, 0.98), shut = 1 - apart;
  const slide = span(t, 0.26, 0.48), lit = span(t, 0.48, 0.54) - span(t, 0.74, 0.79), spin = t * TAU * 5;
  const see = eye({ yaw: -0.96 + 0.1 * shut, pitch: 0.17, far: 32, scale: 80 + 16 * shut, at: [320 - 14 * shut, 244] });
  const s = sheet({ see, seed: 163, take, only, weight: 2.9, loose: 0.7 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const slab = (z, w = W, h = H, r = 0.22) => bend([[-w, h, z], [-w, -h, z], [w, -h, z], [w, h, z]], r, true);
  const block = (z, thick, w, h, r, wt = 1.2) => {
    const f = slab(z, w, h, r), all = hull(s.flat([...f, ...slab(z - thick, w, h, r)]));
    s.draw(f, { w: wt * 0.85 }); s.behind(f, () => s.draw(all, { w: wt * 1.05, round: 0.5, open: 0 })); s.cover(all, 1.5);
  };

  // the cover, a slot along its edge for air
  s.part(null);
  const cz = at(0.62, 3.1);
  if (!s.alone) {
    for (let i = 0; i < 3; i++) s.draw([[-0.78, 1.36 - i * 0.12, cz], [0.78, 1.36 - i * 0.12, cz]], { w: 0.7 });
    s.draw(arc([0, -1.2, cz], X, Y, 0.1), { w: 0.9 });
    block(cz, at(0.18, 0.18), W + 0.06, H + 0.06, 0.26, 1.35);
  }

  if (s.alone || apart > 0.06) {
    const fz = at(0.3, 1.75);
    // the fan: it pulls air in at the middle and throws it out at the edge
    s.part(1);
    { const c = [0, 0.72], R = 0.72;
      s.round({ near: [c[0], c[1], fz + 0.06], far: [c[0], c[1], fz], r: 0.22, wall: 1, even: true });
      for (let i = 0; i < 15; i++) { const g = (i / 15) * TAU + (s.alone ? 0 : spin); s.draw([0, 0.5, 1].map((k) => { const r = 0.27 + 0.36 * k, a = g + 0.5 * k * k; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, fz]; }), { w: 1, sway: 0.1, land: 2, lift: 4 }); }
      s.round({ near: [c[0], c[1], fz], far: [c[0], c[1], fz - 0.24], r: R, wall: 1.25, rim: 1, even: true }); }
    // the disc drive, a disc half out of it
    s.part(4);
    { const y = -0.92;
      s.draw(arc([0, y, fz + 0.01], X, Y, 0.4), { w: 0.9 }); s.draw(arc([0, y, fz + 0.01], X, Y, 0.1), { w: 0.9 }); s.draw(arc([0, y, fz + 0.01], X, Y, 0.3, 0.05, 0.2), { w: 0.6, p: [0.3, 1, 0.3] }); s.draw(arc([0, y, fz + 0.01], X, Y, 0.24, 0.55, 0.7), { w: 0.6, p: [0.3, 1, 0.3] });
      s.draw([[0.46, y + 0.36, fz], [0.7, y + 0.36, fz]], { w: 0.7 });
      s.box([-0.86, y - 0.56, fz - 0.2], [0.86, y + 0.5, fz], { w: 1.25 }); }

    // the board: the big chip, its memory round it, and the storage
    const bz = at(0.08, 0.45);
    s.part(0);
    { s.draw(bend([[-0.2, 0.62, bz + 0.1], [-0.2, 0.22, bz + 0.1], [0.2, 0.22, bz + 0.1], [0.2, 0.62, bz + 0.1]], 0.03, true), { w: 0.8 });
      s.box([-0.34, 0.08, bz], [0.34, 0.76, bz + 0.09], { w: 1.25 });
      for (const [x, y] of [[-0.72, 0.52], [-0.72, 0.08], [0.48, 0.52], [0.48, 0.08], [-0.34, 0.9], [0.1, 0.9]]) s.box([x, y, bz], [x + 0.24, y + 0.28, bz + 0.05], { w: 0.85, edge: 0.4 }); }
    s.part(3);
    { for (let i = 0; i < 3; i++) s.box([-0.62 + i * 0.36, -0.86, bz + 0.04], [-0.34 + i * 0.36, -0.5, bz + 0.1], { w: 0.9, edge: 0.5 });
      s.box([0.5, -0.8, bz + 0.04], [0.66, -0.56, bz + 0.09], { w: 0.8, edge: 0.4 });
      s.box([-0.74, -0.96, bz], [0.78, -0.4, bz + 0.04], { w: 1.05, edge: 0.6 }); }
    s.part(null);
    if (!s.alone) {
      s.draw([[-0.2, 0.08, bz], [-0.2, -0.4, bz]], { w: 0.5 }); s.draw([[0, 0.08, bz], [0, -0.4, bz]], { w: 0.5 }); s.draw([[0.62, -1.1, bz], [0.62, -1.3, bz], [-0.4, -1.3, bz]], { w: 0.5 });
      block(bz, 0.06, W - 0.1, H - 0.1, 0.1, 1.15);
    }

    // the heat sink: thin fins on copper pipes, and the power supply under it
    const kz = at(-0.2, -1.0);
    s.part(2);
    { for (let i = 0; i < 15; i++) s.draw([[-0.82 + i * 0.117, 1.42, kz], [-0.82 + i * 0.117, 0.1, kz]], { w: 0.75, sway: 0.15 });
      s.box([-0.9, 0.06, kz - 0.36], [0.9, 1.46, kz], { w: 1.25 }); }
    s.part(5);
    { s.draw([[-0.2, -0.4, kz + 0.01], [-0.36, -0.76, kz + 0.01], [-0.12, -0.72, kz + 0.01], [-0.28, -1.1, kz + 0.01]], { w: 1.3, sway: 0.1 });
      for (let i = 0; i < 4; i++) s.draw([[0.2, -0.44 - i * 0.16, kz], [0.66, -0.44 - i * 0.16, kz]], { w: 0.8 });
      s.box([-0.86, -1.36, kz - 0.4], [0.86, -0.2, kz], { w: 1.25 }); }
  }
  if (s.alone) return s.pen;

  // the back cover with the slot and the light in its edge
  s.part(null);
  const vz = at(0.44, -2.25), deep = 1.0;
  if (shut > 0.94) {
    // the face at the side: a slot, and the light below it
    const x = W, m = vz - deep / 2 + 0.05;
    s.draw(bend([[x, 1.1, m + 0.05], [x, -0.3, m + 0.05], [x, -0.3, m - 0.05], [x, 1.1, m - 0.05]], 0.03, true), { w: 0.9, sway: 0.1 });
    s.draw(arc([x, -1.0, m], [0, 0, 1], Y, 0.09), { w: 1, sway: 0 });
    if (lit > 0.05) for (let i = 0; i < 8; i++) { const g = (i / 8) * TAU; s.draw([0.16, 0.3].map((r) => [x, -1.0 + Math.sin(g) * r, m + Math.cos(g) * r]), { w: 1.2 * lit, sway: 0 }); }
    block(vz, deep, W, H, 0.22, 1.35);
    if (slide > 0.01 && slide < 0.99) { const c = [W + 1.0 - 2.0 * slide, 0.4, m]; s.draw(arc(c, X, Y, 0.12), { w: 1 }); s.draw(arc(c, X, Y, 0.62), { w: 1.2 }); s.draw(arc(c, X, Y, 0.42, 0.02, 0.14), { w: 0.7, p: [0.3, 1, 0.3] }); }
  } else {
    s.draw(slab(vz, W - 0.1, H - 0.1, 0.16), { w: 0.8 });
    if (apart > 0.5) for (const [x, y] of [[-0.86, 1.46], [0.86, 1.46], [-0.86, -1.46], [0.86, -1.46]]) s.draw(arc([x, y, vz - 0.02], X, Y, 0.06), { w: 0.8 });
    block(vz, deep * 0.3 + deep * 0.7 * shut, W, H, 0.22, 1.35);
  }
  return s.pen;
}
