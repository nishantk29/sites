// An audio interface pulled apart: lid, circuit board with its amplifiers and converter chip, the front with its sockets and knobs
// pulled forward, and the tray. Played, it closes, a cable goes in, sound arrives as a wave and leaves as steps.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, sweep, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[50, 336], [300, 446], [126, 170], [548, 172], [552, 250]];

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.8, 0.98), shut = 1 - apart;
  const plug = span(t, 0.26, 0.34) - span(t, 0.72, 0.78), sing = span(t, 0.36, 0.4) - span(t, 0.7, 0.74);
  const see = eye({ yaw: -0.42, pitch: 0.42, far: 30, scale: 104 - 6 * shut, at: [322, 232 - 6 * shut] });
  const s = sheet({ see, seed: 379, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const W = 1.62, D = 0.92, H = 0.34, dy = at(0, -0.5);
  const ring = (y, w, d, r) => bend([[-w, y, d], [-w, y, -d], [w, y, -d], [w, y, d]], r, true);
  const slab = (y, thick, w, d, r, wt = 1.25) => {
    const f = ring(y, w, d, r), all = hull(s.flat([...f, ...f.map(([x, , z]) => [x, y - thick, z])]));
    s.draw(f, { w: wt * 0.8 }); s.behind(f, () => s.draw(all, { w: wt, round: 0.5, open: 0 })); s.cover(all, 1.5);
  };

  // the cable going in, the wave on it, and the steps that come out
  s.part(null);
  if (!s.alone && plug > 0.03) {
    const z = D + 0.1 + (1 - plug) * 0.5;
    s.round({ near: [-1.16, dy, z + 0.42], far: [-1.16, dy, z], r: 0.15, even: true, from: 0.1 });
    s.hose(sweep([-1.16, dy, z + 0.42], [-1.18, dy - 0.1, z + 0.8], [-1.5, dy - 0.5, z + 1.2], [-2.3, dy - 0.6, z + 1.2]), 8, { w: 1 });
    if (sing > 0.05) {
      s.draw(Array.from({ length: 41 }, (_, i) => [60 + i * 4, 118 + Math.sin(i / 40 * Math.PI * 4 + t * 50) * 26]), { w: 1.7 * sing, sway: 0 });
      s.draw(Array.from({ length: 20 }, (_, i) => { const v = 118 + Math.round(Math.sin(i / 20 * Math.PI * 4 + t * 50) * 3.4) * 7.6; return [[430 + i * 8, v], [438 + i * 8, v]]; }).flat(), { w: 1.7 * sing, sway: 0 });
      s.draw([[258, 118], [392, 118]], { w: 1 * sing }); s.draw([[380, 110], [394, 118], [380, 126]], { w: 1 * sing });
    }
  }

  // the knobs, then the sockets, on the front, then the front itself
  const fz = at(D, 1.95), face = [[-W, dy + H, fz], [-W, dy - H, fz], [W, dy - H, fz], [W, dy + H, fz], [-W, dy + H, fz]];
  s.part(1);
  for (const [x, r] of [[0.02, 0.13], [0.4, 0.13], [0.92, 0.22]]) { s.draw([[x, dy + r * 0.3, fz + 0.2], [x, dy + r * 0.85, fz + 0.2]], { w: 1.2, sway: 0 }); s.round({ near: [x, dy, fz + 0.2], far: [x, dy, fz], r, even: true }); }
  s.part(0);
  for (const x of [-1.16, -0.56]) {
    s.round({ near: [x, dy, fz + 0.04], far: [x, dy, fz], r: 0.24, bore: 0.19, even: true, inside: (m) => { s.draw(arc([x, dy, fz], X, Y, 0.075), { w: 1.1, sway: 0 }); for (const a of [0.08, 0.42, 0.75]) s.dot([x + Math.cos(a * Math.PI * 2) * 0.13, dy + Math.sin(a * Math.PI * 2) * 0.13, fz], 2.6); s.cover(m, 1); } });
  }
  s.part(null);
  if (!s.alone) {
    s.draw(arc([1.38, dy, fz], X, Y, 0.09), { w: 1, sway: 0 });
    if (apart > 0.06) s.box([-W, dy - H, fz - 0.06], [W, dy + H, fz], { w: 1.35 });
  }
  // the lid
  const ly = at(H, 1.42);
  if (!s.alone) { if (shut < 0.94) slab(ly, 0.08, W, D, 0.05, 1.35); }
  if (s.alone || apart > 0.06) {
    const y = at(0, 0.38);
    // two small amplifiers, one behind each socket
    s.part(2);
    for (const x of [-1.16, -0.56]) { s.box([x - 0.17, y, 0.16], [x + 0.17, y + 0.12, 0.44], { w: 1.15 }); for (const d of [-0.1, 0.12]) s.round({ near: [x + d, y + 0.24, -0.08], far: [x + d, y, -0.08], r: 0.085, u: X, v: Z, small: true }); s.draw([[x, y, 0.44], [x, y, 0.8]], { w: 0.6 }); }
    // the converter
    s.part(3);
    s.draw(bend([[0.06, y + 0.1, 0.3], [0.06, y + 0.1, -0.06], [0.42, y + 0.1, -0.06], [0.42, y + 0.1, 0.3]], 0.04, true), { w: 0.7 });
    s.box([-0.02, y, -0.14], [0.5, y + 0.1, 0.38], { w: 1.25 });
    for (let i = 0; i < 4; i++) { s.draw([[0.06 + i * 0.12, y, 0.38], [0.06 + i * 0.12, y, 0.48]], { w: 0.7, sway: 0 }); s.draw([[0.5, y, -0.06 + i * 0.12], [0.6, y, -0.06 + i * 0.12]], { w: 0.7, sway: 0 }); }
    // the USB chip and its socket, at the back
    s.part(4);
    s.box([0.86, y, -0.22], [1.18, y + 0.09, 0.1], { w: 1.05, edge: 0.6 }); s.box([0.82, y, -0.84], [1.22, y + 0.17, -0.5], { w: 1.15 }); s.draw([[0.96, y, -0.22], [0.96, y, -0.5]], { w: 0.6 }); s.draw([[1.08, y, -0.22], [1.08, y, -0.5]], { w: 0.6 });
    s.part(null);
    if (!s.alone) { for (const z of [0, 0.1, 0.2]) s.draw([[0.6, y, z], [0.86, y, z - 0.12]], { w: 0.5 }); s.draw([[-0.36, y, 0.24], [-0.02, y, 0.16]], { w: 0.5 }); slab(y, 0.05, W - 0.14, D - 0.08, 0.05, 1.2); }
  }
  // the tray; closed, the whole box
  if (!s.alone) {
    if (shut >= 0.94) s.box([-W, -H, -D], [W, H, D], { w: 1.4 });
    else { const y = dy + H * 0.2; s.draw(ring(y, W - 0.07, D - 0.07, 0.04), { w: 0.7 }); s.box([-W, dy - H, -D], [W, y, D], { w: 1.35 }); }
  }
  return s.pen;
}
