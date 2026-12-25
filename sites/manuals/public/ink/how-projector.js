// A projector with its lid lifted: lamp in its bowl, color wheel, the chip of tiny mirrors, the lens pulled forward and the fan
// pulled out of the side. Played, the light runs lamp, wheel, chip, lens and out; then it comes apart again.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, along, part01, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[160, 232], [290, 186], [478, 222], [290, 432], [572, 218]];
const TAU = Math.PI * 2;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.8, 0.98), shut = 1 - apart;
  const lit = span(t, 0.26, 0.34) - span(t, 0.72, 0.78), turn = 5 * span(t, 0.24, 0.8);
  const see = eye({ yaw: -0.42, pitch: 0.46, far: 30, scale: 100 + 8 * shut, at: [312, 252 + 6 * shut] });
  const s = sheet({ see, seed: 421, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const W = 1.55, D = 1.05, H = 0.4, dy = at(-0.1, -0.62), y = at(-0.02, 0.06), LX = 0.62;

  // the light
  s.part(null);
  if (!s.alone && lit > 0.05) {
    const path = [[-0.85, y, 0.1], [-0.1, y, 0.0], [LX, y, -0.7], [LX, y, 1.5]];
    for (let i = 0; i < 9; i++) { const k = part01(t * 5 + i / 9); s.draw([along(path, k), along(path, Math.min(1, k + 0.05))], { w: 1.6 * lit, sway: 0 }); }
    for (const [a, b] of [[-0.5, 0.36], [0.5, 0.36], [-0.5, -0.3], [0.5, -0.3]]) s.draw([[LX + a * 0.3, y + b * 0.3, 1.5], [LX + a * 1.1, y + b * 1.2, 3.0]], { w: 1.1 * lit, sway: 0 });
  }

  // the lens
  s.part(3);
  const lz = at(D + 0.32, 2.5);
  s.round({ near: [LX, y, lz], far: [LX, y, lz - 0.62], r: 0.36, bore: 0.29, even: true,
    inside: (m) => { s.draw(arc([LX, y, lz - 0.06], X, Y, 0.24, 0.3, 0.46), { w: 0.8, sway: 0 }); s.draw(arc([LX, y, lz - 0.06], X, Y, 0.16, 0.32, 0.43), { w: 0.6, sway: 0 }); s.cover(m, 1); },
    marks: () => { for (const d of [0.16, 0.42]) s.draw(arc([LX, y, lz - d], X, Y, 0.36, -0.3, 0.4), { w: 0.6 }); for (let i = 0; i < 12; i++) { const g = (-0.2 + i * 0.04) * TAU; s.draw([[LX + Math.cos(g) * 0.36, y + Math.sin(g) * 0.36, lz - 0.2], [LX + Math.cos(g) * 0.36, y + Math.sin(g) * 0.36, lz - 0.38]], { w: 0.7, sway: 0 }); } } });

  // the fan, in the side
  s.part(4);
  const fx = at(W - 0.02, 2.3), blade = (a) => Array.from({ length: 6 }, (_, k) => { const r = 0.09 + k * 0.044, g = (a + turn + k * 0.022) * TAU; return [fx, y + Math.sin(g) * r, Math.cos(g) * r]; });
  if (s.alone || shut < 0.94) {
    s.draw(arc([fx, y, 0], Z, Y, 0.08), { w: 1, sway: 0 }); s.draw(arc([fx, y, 0], Z, Y, 0.33), { w: 0.9, sway: 0 });
    for (let i = 0; i < 7; i++) s.draw(blade(i / 7), { w: 1.1, sway: 0 });
    s.box([fx - 0.16, y - 0.38, -0.38], [fx, y + 0.38, 0.38], { w: 1.25 });
  }

  // the lid, always up so the light can be seen
  s.part(null);
  if (!s.alone) {
    const ly = at(1.34, 1.76), f = bend([[-W, ly, D], [-W, ly, -D], [W, ly, -D], [W, ly, D]], 0.2, true), all = hull(s.flat([...f, ...f.map(([x, , z]) => [x, ly - 0.12, z])]));
    for (const x of [-1.1, -0.96, -0.82]) s.draw(arc([x, ly, 0.5], X, Z, 0.045), { w: 0.8, sway: 0 });
    for (let i = 0; i < 5; i++) s.draw([[0.7 + i * 0.13, ly, -0.7], [0.7 + i * 0.13, ly, -0.3]], { w: 0.9, sway: 0 });
    s.draw(f, { w: 1.05 }); s.behind(f, () => s.draw(all, { w: 1.3, round: 0.5, open: 0 })); s.cover(all, 1.5);
  }

  // the color wheel: a glass disc in slices, edge on to the light
  s.part(1);
  const wx = -0.12;
  for (let i = 0; i < 3; i++) { const g = (i / 3 + turn) * TAU; s.draw([[wx, y + Math.sin(g) * 0.1, Math.cos(g) * 0.1], [wx, y + Math.sin(g) * 0.4, Math.cos(g) * 0.4]], { w: 1.2, sway: 0 }); }
  for (let i = 0; i < 5; i++) { const g = (turn + 0.04 + i * 0.055) * TAU; s.draw([[wx, y + Math.sin(g) * 0.16, Math.cos(g) * 0.16], [wx, y + Math.sin(g) * 0.37, Math.cos(g) * 0.37]], { w: 0.6, sway: 0 }); }
  s.round({ near: [wx + 0.04, y, 0], far: [wx, y, 0], r: 0.1, u: Z, v: Y, small: true });
  s.round({ near: [wx, y, 0], far: [wx - 0.05, y, 0], r: 0.41, u: Z, v: Y, even: true });
  s.round({ near: [wx - 0.05, y, 0], far: [wx - 0.24, y, 0], r: 0.11, u: Z, v: Y, small: true });

  // the lamp in its mirror bowl
  s.part(0);
  s.round({ near: [-0.72, y, 0.1], far: [-1.24, y, 0.1], r: 0.42, r2: 0.14, bore: 0.36, u: Z, v: Y, even: true,
    inside: (m) => { s.draw(arc([-0.74, y, 0.1], Z, Y, 0.1), { w: 1.2, sway: 0 }); if (lit > 0.1 || s.alone) for (let i = 0; i < 8; i++) { const g = (i / 8) * TAU; s.draw([[-0.74, y + Math.sin(g) * 0.16, 0.1 + Math.cos(g) * 0.16], [-0.74, y + Math.sin(g) * 0.27, 0.1 + Math.cos(g) * 0.27]], { w: 1, sway: 0 }); } s.cover(m, 1); } });

  // the chip: a window of tiny mirrors on a small board, standing at the back
  s.part(2);
  { const z = -0.72, w = 0.24, h = 0.16;
    for (let i = 1; i < 6; i++) s.draw([[LX - w + i * 0.08, y - h, z], [LX - w + i * 0.08, y + h, z]], { w: 0.5, sway: 0 });
    for (let i = 1; i < 4; i++) s.draw([[LX - w, y - h + i * 0.08, z], [LX + w, y - h + i * 0.08, z]], { w: 0.5, sway: 0 });
    s.draw([[LX - w, y + h, z], [LX - w, y - h, z], [LX + w, y - h, z], [LX + w, y + h, z], [LX - w, y + h, z]], { w: 1.2, sway: 0 });
    s.box([LX - 0.36, y - 0.28, z - 0.08], [LX + 0.36, y + 0.28, z], { w: 1.2 }); }

  // the box
  s.part(null);
  if (!s.alone) {
    const top = dy + H * 0.35, rim = (k) => bend([[-W + k, top, D - k], [-W + k, top, -D + k], [W - k, top, -D + k], [W - k, top, D - k]], 0.18, true);
    for (let i = 0; i < 6; i++) s.draw([[-1.3 + i * 0.13, top - 0.14, D], [-1.3 + i * 0.13, top - 0.38, D]], { w: 1, sway: 0 });
    s.draw(rim(0.07), { w: 0.7 });
    const f = rim(0), all = hull(s.flat([...f, ...f.map(([x, , z]) => [x, dy - H, z])]));
    s.draw(f, { w: 1 }); s.behind(f, () => s.draw(all, { w: 1.35, round: 0.5, open: 0 })); s.cover(all, 1.5);
  }
  return s.pen;
}
