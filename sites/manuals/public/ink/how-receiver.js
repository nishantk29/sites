// A stereo receiver opened up: lid lifted, front with its knobs pulled forward, and inside the tuner, transformer, capacitors
// and the power transistors on their finned metal. Played, it closes, and a small wave goes in and comes out big.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[60, 360], [530, 250], [150, 206], [318, 308], [458, 204]];

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.8, 0.98), shut = 1 - apart;
  const sing = span(t, 0.28, 0.34) - span(t, 0.7, 0.76);
  const see = eye({ yaw: -0.42, pitch: 0.44, far: 30, scale: 96 + 6 * shut, at: [326, 244 + 16 * shut] });
  const s = sheet({ see, seed: 409, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart, open = s.alone || apart > 0.06;
  const W = 1.7, D = 1.0, H = 0.4, dy = at(0, -0.62);

  // the small wave in and the big one out
  s.part(null);
  if (!s.alone && sing > 0.05) {
    const wave = (x, wide, high) => s.draw(Array.from({ length: 41 }, (_, i) => [x + (i / 40) * wide, 84 + Math.sin(i / 40 * Math.PI * 6 + t * 50) * high]), { w: 1.7 * sing, sway: 0 });
    wave(96, 130, 7); wave(400, 150, 44);
    s.draw([[256, 84], [366, 84]], { w: sing }); s.draw([[354, 76], [368, 84], [354, 92]], { w: sing });
  }

  // the front: volume, source, buttons and the display
  const fz = at(D, 2.15);
  s.part(0);
  const knob = (x, r) => { s.draw([[x - r * 0.18, dy + r * 0.3, fz + 0.2], [x - r * 0.5, dy + r * 0.82, fz + 0.2]], { w: 1.3, sway: 0 }); s.round({ near: [x, dy, fz + 0.2], far: [x, dy, fz], r, even: true }); };
  knob(1.22, 0.27); knob(-1.3, 0.18);
  s.draw(bend([[-0.9, dy + 0.26, fz], [-0.9, dy - 0.02, fz], [0.72, dy - 0.02, fz], [0.72, dy + 0.26, fz]], 0.04, true), { w: 0.9 });
  for (let i = 0; i < 19; i++) s.draw([[-0.72 + i * 0.07, dy + 0.18, fz], [-0.72 + i * 0.07, dy + (i % 4 ? 0.11 : 0.05), fz]], { w: 0.7, sway: 0 });
  s.draw([[-0.02, dy + 0.23, fz], [-0.02, dy + 0.01, fz]], { w: 1.5, sway: 0 });
  for (let i = 0; i < 5; i++) s.draw(bend([[-0.84 + i * 0.32, dy - 0.15, fz], [-0.84 + i * 0.32, dy - 0.25, fz], [-0.62 + i * 0.32, dy - 0.25, fz], [-0.62 + i * 0.32, dy - 0.15, fz]], 0.03, true), { w: 0.8, sway: 0 });
  if (open) s.box([-W, dy - H, fz - 0.07], [W, dy + H, fz], { w: 1.35 });

  // the lid, with slots over the hot part
  s.part(null);
  if (!s.alone) {
    const y = at(H, 1.7), top = bend([[-W, y, D], [-W, y, -D], [W, y, -D], [W, y, D]], 0.05, true), all = hull(s.flat([...top, ...top.map(([x, , z]) => [x, y - 0.1, z])]));
    for (let i = 0; i < 9; i++) s.draw([[-0.1 + i * 0.13, y, -0.72], [-0.1 + i * 0.13, y, -0.12]], { w: 1.1, sway: 0 });
    if (shut < 0.94) { s.draw(top, { w: 1.05 }); s.behind(top, () => s.draw(all, { w: 1.3, round: 0.5, open: 0 })); s.cover(all, 1.5); }
  }

  if (open) {
    const y = at(-0.3, 0);
    // two tall capacitors
    s.part(3);
    for (const x of [-0.12, 0.34]) {
      s.draw([[x - 0.1, y + 0.5, 0.55], [x + 0.1, y + 0.5, 0.55]], { w: 0.8, sway: 0 });
      s.round({ near: [x, y + 0.5, 0.55], far: [x, y - 0.1, 0.55], r: 0.2, u: X, v: Z, even: true, marks: () => s.draw(Array.from({ length: 2 }, (_, k) => [x + 0.09, y + 0.42 - k * 0.42, 0.74]), { w: 2, sway: 0 }) });
    }
    // the transformer: iron frame with a fat coil through it
    s.part(2);
    for (let i = 0; i < 4; i++) s.draw(arc([-1.05, y + 0.02 + i * 0.12, 0.5], X, Z, 0.33, 0.02, 0.48), { w: 0.8, sway: 0 });
    s.round({ near: [-1.05, y + 0.46, 0.5], far: [-1.05, y - 0.06, 0.5], r: 0.34, u: X, v: Z, even: true });
    s.box([-1.5, y - 0.1, 0.02], [-0.6, y + 0.6, 0.42], { w: 1.25 });
    // the tuner: a small board with a metal can
    s.part(1);
    for (const x of [1.0, 1.22]) s.round({ near: [x, y + 0.14, 0.28], far: [x, y - 0.06, 0.28], r: 0.07, u: X, v: Z, small: true });
    s.box([0.92, y - 0.06, -0.5], [1.44, y + 0.2, 0.02], { w: 1.15 });
    s.box([0.8, y - 0.12, -0.62], [1.56, y - 0.06, 0.5], { w: 1.1 });
    // the power transistors, bolted to finned metal
    s.part(4);
    for (const x of [-0.14, 0.16, 0.46]) { s.draw(arc([x, y + 0.34, -0.3], X, Y, 0.03), { w: 0.8, sway: 0 }); for (const d of [-0.05, 0, 0.05]) s.draw([[x + d, y + 0.08, -0.3], [x + d, y - 0.08, -0.3]], { w: 0.7, sway: 0 }); s.box([x - 0.1, y + 0.08, -0.38], [x + 0.1, y + 0.42, -0.3], { w: 1.1, edge: 0.6 }); }
    for (let i = 0; i < 9; i++) s.draw([[-0.3 + i * 0.12, y + 0.62, -0.38], [-0.3 + i * 0.12, y + 0.62, -0.9]], { w: 1.1, sway: 0 });
    s.box([-0.4, y - 0.1, -0.9], [0.72, y + 0.62, -0.38], { w: 1.25 });
  }
  // the tray, or the whole box when shut
  s.part(null);
  if (!s.alone) {
    if (shut >= 0.94) s.box([-W, -H, -D], [W, H, D], { w: 1.4 });
    else { const y = dy + H * 0.1; s.draw(bend([[-W + 0.06, y, D - 0.06], [-W + 0.06, y, -D + 0.06], [W - 0.06, y, -D + 0.06], [W - 0.06, y, D - 0.06]], 0.04, true), { w: 0.7 }); s.box([-W, dy - H, -D], [W, y, D], { w: 1.35 }); }
  }
  return s.pen;
}
