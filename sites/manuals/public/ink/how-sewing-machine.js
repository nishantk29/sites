// A sewing machine with its working parts pulled off it: thread on top, needle and foot below the head, the toothed strips that move
// the cloth, the bobbin in its hook, and the wheel and motor at the side. Played, it closes and sews along a piece of cloth.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, sweep, part01, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[262, 44], [70, 250], [190, 432], [330, 440], [574, 180]];
const TAU = Math.PI * 2;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.82, 0.98), shut = 1 - apart;
  const sew = span(t, 0.3, 0.76), turn = 8 * sew, up = 0.5 + 0.5 * Math.cos(turn * TAU), cloth = span(t, 0.24, 0.3) - span(t, 0.78, 0.84);
  const see = eye({ yaw: -0.4, pitch: 0.24, far: 30, scale: 88 + 20 * shut, at: [322, 236 - 6 * shut] });
  const s = sheet({ see, seed: 443, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart, open = s.alone || apart > 0.06;
  const NX = -1.06, BED = -0.72;

  // the needle in its bar, and the foot that holds the cloth
  s.part(1);
  { const x = at(NX, -2.3), z = at(0, 0.5), y = at(0.02 + 0.26 * up, 0.5);
    s.draw([[x, y - 0.42, z], [x, y - 0.86, z]], { w: 1.7, sway: 0 });
    if (open) s.draw(arc([x + 0.01, y - 0.78, z], X, Y, 0.022), { w: 0.6, sway: 0 });
    s.round({ near: [x + 0.09, y - 0.33, z + 0.08], far: [x + 0.09, y - 0.33, z], r: 0.05, small: true });
    s.round({ near: [x, y - 0.26, z], far: [x, y - 0.42, z], r: 0.075, u: X, v: Z, small: true });
    s.round({ near: [x, y + at(0.1, 0.5), z], far: [x, y - 0.26, z], r: 0.05, u: X, v: Z, small: true });
    const fx = x + at(0, 0.42), fy = at(BED + 0.05, -0.32);
    s.draw([[fx - 0.13, fy, z + 0.22], [fx - 0.04, fy, z + 0.22], [fx - 0.04, fy, z + 0.02]], { w: 1.2, sway: 0 }); s.draw([[fx + 0.13, fy, z + 0.22], [fx + 0.04, fy, z + 0.22], [fx + 0.04, fy, z + 0.02]], { w: 1.2, sway: 0 });
    s.draw([[fx - 0.13, fy, z + 0.22], [fx - 0.13, fy, z - 0.18], [fx + 0.13, fy, z - 0.18], [fx + 0.13, fy, z + 0.22]], { w: 1.2, sway: 0 });
    s.round({ near: [fx + 0.03, fy + at(0.4, 0.8), z - 0.14], far: [fx + 0.03, fy + 0.02, z - 0.14], r: 0.045, u: X, v: Z, small: true }); }

  // the cloth, and the stitches left behind
  s.part(null);
  if (!s.alone && cloth > 0.05) {
    const y = BED + 0.03, zz = 0.0, x0 = NX - 0.9 - 0.1, edge = [[x0, y, 0.62], [x0 + 0.04, y, -0.3], [0.5, y, -0.3], [0.46, y, 0.62], [x0, y, 0.62]];
    for (let i = 0; i < 9; i++) { const x = NX - 0.06 - (i + part01(turn)) * 0.11; if (i < turn && x > x0 + 0.04) s.draw([[x, y, zz], [x - 0.07, y, zz]], { w: 1.6 * cloth, sway: 0 }); }
    s.draw(edge, { w: 1.1 * cloth }); if (cloth > 0.6) s.cover(edge, 1);
  }

  // the toothed strips
  s.part(2);
  if (open) {
    const y = at(BED, -1.72), z = at(0, 1.0), x = at(NX, -1.35);
    for (const o of [-0.13, 0.13]) { s.draw(Array.from({ length: 13 }, (_, i) => [x - 0.36 + i * 0.06, y + 0.1 + (i % 2) * 0.07, z + o + 0.06]), { w: 1.1, sway: 0 }); s.box([x - 0.36, y - 0.02, z + o - 0.05], [x + 0.36, y + 0.1, z + o + 0.06], { w: 1.05 }); }
  }
  // the bobbin in its hook
  s.part(3);
  if (open) {
    const c = [at(NX, 0.1), at(BED - 0.2, -1.62), at(0.1, 1.15)], P = (d) => [c[0], c[1], c[2] + d];
    s.draw(sweep([c[0] + 0.1, c[1] + 0.12, c[2] + 0.5], [c[0] + 0.3, c[1] + 0.28, c[2] + 0.5], [c[0] + 0.55, c[1] + 0.16, c[2] + 0.5], [c[0] + 0.78, c[1] + 0.26, c[2] + 0.5]), { w: 0.8, sway: 0 });
    s.round({ near: P(0.5), far: P(0.45), r: 0.17, bore: 0.05, small: true });
    s.round({ near: P(0.45), far: P(0.3), r: 0.12, small: true });
    s.round({ near: P(0.3), far: P(0.25), r: 0.17, small: true });
    s.draw(arc(P(0.05), X, Y, 0.3, 0.2, 0.96), { w: 1.4, sway: 0 }); s.draw([[c[0] + 0.29, c[1] - 0.07, c[2] + 0.05], [c[0] + 0.4, c[1] + 0.1, c[2] + 0.05], [c[0] + 0.24, c[1] + 0.08, c[2] + 0.05]], { w: 1.2, sway: 0 });
    s.round({ near: P(0.02), far: P(-0.14), r: 0.24, bore: 0.17, even: true });
  }

  // the wheel, with the motor behind it
  s.part(4);
  { const x = at(1.72, 2.5), y = 0.62, spoke = (g) => [[x, y + Math.sin(g) * 0.12, Math.cos(g) * 0.12], [x, y + Math.sin(g) * 0.26, Math.cos(g) * 0.26]];
    for (let i = 0; i < 4; i++) s.draw(spoke((i / 4 + turn) * TAU), { w: 1.1, sway: 0 });
    s.draw(arc([x, y, 0], Z, Y, 0.1), { w: 1, sway: 0 });
    s.round({ near: [x, y, 0], far: [x - 0.18, y, 0], r: 0.36, bore: 0.28, u: Z, v: Y, even: true });
    if (open) { const m = at(1.3, 2.4); s.hose([[x - 0.1, y - 0.3, 0.14], [m, -0.3, 0.12]], 5, { w: 0.9, sway: 0 }); s.round({ near: [m + 0.06, -0.36, 0], far: [m - 0.02, -0.36, 0], r: 0.09, u: Z, v: Y, small: true }); s.round({ near: [m - 0.02, -0.36, 0], far: [m - 0.46, -0.36, 0], r: 0.22, u: Z, v: Y, even: true, marks: () => { for (const d of [0.14, 0.24, 0.34]) s.draw(arc([m - d, -0.36, 0], Z, Y, 0.22, -0.1, 0.45), { w: 0.7, sway: 0 }); } }); } }

  // the thread: spool on top, and the thread down to the needle
  s.part(0);
  { const x = 0.62, y = at(1.06, 1.72);
    s.round({ near: [x, y + 0.5, 0], far: [x, y + 0.44, 0], r: 0.2, bore: 0.05, u: X, v: Z, even: true });
    s.round({ near: [x, y + 0.44, 0], far: [x, y + 0.06, 0], r: 0.15, u: X, v: Z, even: true, marks: () => { for (let i = 0; i < 6; i++) s.draw(arc([x, y + 0.11 + i * 0.06, 0], X, Z, 0.15, 0.02, 0.48), { w: 0.7, sway: 0 }); } });
    s.round({ near: [x, y + 0.06, 0], far: [x, y, 0], r: 0.2, u: X, v: Z, even: true });
    s.draw(sweep([x - 0.15, y + 0.26, 0.05], [x - 0.6, y + 0.12, 0.1], [NX + 0.3, at(1.04, 1.5), 0.2], [NX + 0.02, at(0.96, 1.32), 0.42]), { w: 0.8, sway: 0 }); }
  s.part(null);
  if (!s.alone && shut > 0.9) s.draw([[NX + 0.02, 0.96, 0.42], [NX, 0.3, 0.42]], { w: 0.8, sway: 0 });

  // the machine: arm and pillar in one piece, then the bed
  if (!s.alone) {
    const z = 0.4, b = -0.4, front = bend([[-1.42, 0.12, z], [-0.72, 0.12, z], [-0.66, 0.3, z], [0.56, 0.3, z], [0.72, 0.12, z], [0.76, BED, z], [1.54, BED, z], [1.54, 1.04, z], [-1.42, 1.04, z]], 0.1, true);
    s.draw(arc([1.14, 0.62, z], X, Y, 0.2), { w: 1 }); s.draw([[1.14, 0.68, z], [1.14, 0.8, z]], { w: 1.3, sway: 0 });
    for (const y of [0.2, -0.04]) s.draw(arc([1.14, y, z], X, Y, 0.08), { w: 0.9, sway: 0 });
    s.draw(arc([-1.06, 0.62, z], X, Y, 0.12), { w: 1, sway: 0 });
    for (let i = 0; i < 6; i++) s.draw([[-0.4 + i * 0.16, 0.76, z], [-0.32 + i * 0.16, 0.76, z]], { w: 1.2, sway: 0 });
    s.draw(front, { w: 1.3 }); s.cover(front, 1.5);
    const top = [[-1.36, 1.04, z], [-1.36, 1.04, b], [1.54, 1.04, b], [1.5, 1.04, z], [-1.36, 1.04, z]], side = [[1.54, 1.0, z], [1.54, 1.04, b], [1.54, BED, b], [1.54, BED, z], [1.54, 1.0, z]];
    s.draw(top.slice(0, 4), { w: 1.2 }); s.cover(top, 1.5); s.draw([[1.54, 1.04, b], [1.54, BED, b]], { w: 1.4 }); s.cover(side, 1.5);
    if (cloth < 0.05) { s.draw([[NX - 0.34, BED, 0.24], [NX - 0.34, BED, -0.24], [NX + 0.34, BED, -0.24], [NX + 0.34, BED, 0.24], [NX - 0.34, BED, 0.24]], { w: 0.8, sway: 0 }); }
    s.draw([[-0.5, BED - 0.04, 0.55], [-0.5, BED - 0.46, 0.55]], { w: 0.8 });
    s.box([-1.62, BED - 0.5, -0.5], [1.62, BED, 0.55], { w: 1.4 });
  }
  return s.pen;
}
